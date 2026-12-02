import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const PORT = 3456;
const DIR = path.resolve("out");
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUT_DIR = path.resolve("screenshots");

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".pdf": "application/pdf",
  ".woff2": "font/woff2",
};

const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/" || urlPath.endsWith("/")) urlPath += "index.html";
  let filePath = path.join(DIR, urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  } else if (!fs.existsSync(filePath) && fs.existsSync(filePath + ".html")) {
    filePath += ".html";
  }
  if (!fs.existsSync(filePath)) {
    filePath = path.join(DIR, "index.html");
  }

  const ext = path.extname(filePath);
  const mime = MIME[ext] || "application/octet-stream";
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    res.writeHead(200, { "Content-Type": mime });
    res.end(data);
  });
});

await new Promise((resolve) => server.listen(PORT, "127.0.0.1", resolve));
console.log(`Static server running at http://127.0.0.1:${PORT}/`);

const chrome = spawn(
  CHROME_PATH,
  [
    "--headless=new",
    "--remote-debugging-port=9222",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    `http://127.0.0.1:${PORT}/`,
  ],
  { stdio: "ignore" }
);

// Wait for Chrome remote debugging to come up
let wsUrl = null;
for (let i = 0; i < 30; i++) {
  await new Promise((r) => setTimeout(r, 200));
  try {
    const res = await fetch("http://127.0.0.1:9222/json/list");
    const list = await res.json();
    if (list && list.length > 0 && list[0].webSocketDebuggerUrl) {
      wsUrl = list[0].webSocketDebuggerUrl;
      break;
    }
  } catch {
    // waiting
  }
}

if (!wsUrl) {
  console.error("Could not obtain Chrome CDP WebSocket URL");
  chrome.kill();
  server.close();
  process.exit(1);
}

console.log("Connected to Chrome via CDP:", wsUrl);

const ws = new WebSocket(wsUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

let msgId = 1;
const pending = new Map();

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.id && pending.has(data.id)) {
    const { resolve, reject } = pending.get(data.id);
    pending.delete(data.id);
    if (data.error) reject(data.error);
    else resolve(data.result);
  }
};

function send(method, params = {}) {
  const id = msgId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

await send("Page.enable");
await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `
    try {
      sessionStorage.setItem("iay_intro_seen_v1", "true");
      document.documentElement.dataset.introSeen = "true";
    } catch(e) {}
  `,
});

const LOCALES = [
  { code: "id", route: "" },
  { code: "en", route: "en/" },
  { code: "ja", route: "ja/" },
];

const TARGETS = [
  { name: "desktop", width: 1440, height: 900, mobile: false, dpr: 1 },
  { name: "mobile", width: 390, height: 844, mobile: true, dpr: 2 },
];

const SCROLLS = [
  { label: "000", pct: 0 },
  { label: "025", pct: 0.25 },
  { label: "050", pct: 0.5 },
  { label: "075", pct: 0.75 },
  { label: "100", pct: 1 },
];

for (const loc of LOCALES) {
  const targetUrl = `http://127.0.0.1:${PORT}/${loc.route}`;
  console.log(`\n==================================================`);
  console.log(`=== Testing Locale [${loc.code.toUpperCase()}] at ${targetUrl} ===`);
  console.log(`==================================================`);

  for (const target of TARGETS) {
    await send("Emulation.setDeviceMetricsOverride", {
      width: target.width,
      height: target.height,
      deviceScaleFactor: target.dpr,
      mobile: target.mobile,
    });

    // Navigate to page
    await send("Page.navigate", { url: targetUrl });
    await new Promise((r) => setTimeout(r, 1200));

    // Check horizontal overflow on mobile 390px
    if (target.width === 390) {
      const overflowEval = await send("Runtime.evaluate", {
        expression: `
          (function() {
            const docWidth = document.documentElement.scrollWidth;
            const winWidth = window.innerWidth;
            const overflows = [];
            document.querySelectorAll('*').forEach(el => {
              const r = el.getBoundingClientRect();
              if (r.right > winWidth + 1) {
                overflows.push({ tag: el.tagName, class: el.className, right: r.right });
              }
            });
            return { docWidth, winWidth, hasOverflow: docWidth > winWidth, count: overflows.length };
          })()
        `,
        returnByValue: true,
      });
      console.log(`[${loc.code.toUpperCase()} mobile 390px] Overflow check:`, overflowEval.result?.value);
    }

    // Capture standard scroll intervals
    for (const scroll of SCROLLS) {
      await send("Runtime.evaluate", {
        expression: `
          (function() {
            const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            window.scrollTo({ top: maxScroll * ${scroll.pct}, behavior: 'instant' });
          })()
        `,
      });

      // Wait for GSAP ScrollTrigger scrub & Three.js frame
      await new Promise((r) => setTimeout(r, 500));

      const shot = await send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: false,
      });

      const filename = `${loc.code}-${target.name}-${target.width}x${target.height}-scroll-${scroll.label}.png`;
      const filePath = path.join(OUT_DIR, filename);
      fs.writeFileSync(filePath, Buffer.from(shot.data, "base64"));
      console.log(`Saved screenshot: ${filename} (${fs.statSync(filePath).size} bytes)`);
    }

    // Desktop Specific: Test Page Transition & Esc Skip & Focus
    if (!target.mobile) {
      // 1. Trigger Page Transition from hero to About
      console.log(`[${loc.code.toUpperCase()} Desktop] Testing Page Transition (Nav to #about)...`);
      await send("Runtime.evaluate", { expression: "window.scrollTo(0, 0);" });
      await new Promise((r) => setTimeout(r, 300));
      await send("Runtime.evaluate", {
        expression: `
          const aboutLink = document.querySelector('a[href="#about"]');
          if (aboutLink) aboutLink.click();
          else if (window.__startSectionTransition) window.__startSectionTransition("about");
        `,
      });

      // Capture overlay during Phase a (t = 480ms: after LOADING letters entered and sublabel is visible)
      await new Promise((r) => setTimeout(r, 480));
      const overlayEval = await send("Runtime.evaluate", {
        expression: `
          (function() {
            const overlay = document.querySelector('.section-transition-overlay');
            const status = document.querySelector('[role="status"]');
            const loadingText = document.querySelector('.loading-letters')?.textContent?.trim();
            const sublabel = document.querySelector('.loading-sublabel')?.textContent?.trim();
            const charsCount = document.querySelectorAll('.loading-char-mask').length;
            return {
              overlayActive: overlay?.getAttribute('data-active') === 'true',
              statusText: status?.textContent?.trim(),
              loadingText,
              sublabel,
              charsCount
            };
          })()
        `,
        returnByValue: true,
      });
      console.log(`[${loc.code.toUpperCase()} Desktop] Overlay active:`, overlayEval.result?.value);

      const overlayShot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      const overlayFile = `${loc.code}-desktop-page-transition-overlay.png`;
      fs.writeFileSync(path.join(OUT_DIR, overlayFile), Buffer.from(overlayShot.data, "base64"));
      console.log(`Saved screenshot: ${overlayFile}`);

      // Wait for transition to complete (total 1200ms + buffer)
      await new Promise((r) => setTimeout(r, 800));

      const focusEval = await send("Runtime.evaluate", {
        expression: `
          (function() {
            const activeId = document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null;
            const hash = window.location.hash;
            const scrollY = window.scrollY;
            return { activeId, hash, scrollY };
          })()
        `,
        returnByValue: true,
      });
      console.log(`[${loc.code.toUpperCase()} Desktop] Post-transition Focus & Hash:`, focusEval.result?.value);

      // 2. Test Esc Skip
      console.log(`[${loc.code.toUpperCase()} Desktop] Testing Esc Skip on Transition (Nav to #work)...`);
      await send("Runtime.evaluate", {
        expression: `
          const workLink = document.querySelector('a[href="#work"]');
          if (workLink) workLink.click();
          else if (window.__startSectionTransition) window.__startSectionTransition("work");
        `,
      });
      await new Promise((r) => setTimeout(r, 100));
      // Dispatch Escape key
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape" });
      await new Promise((r) => setTimeout(r, 100));

      const escEval = await send("Runtime.evaluate", {
        expression: `
          (function() {
            const overlay = document.querySelector('.section-transition-overlay');
            const hash = window.location.hash;
            return { overlayActive: overlay?.getAttribute('data-active') === 'true', hash };
          })()
        `,
        returnByValue: true,
      });
      console.log(`[${loc.code.toUpperCase()} Desktop] Esc Skip result:`, escEval.result?.value);

      // 3. Test Reduced Motion
      console.log(`[${loc.code.toUpperCase()} Desktop] Testing Reduced Motion Transition Bypass...`);
      await send("Emulation.setEmulatedMedia", {
        media: "screen",
        features: [{ name: "prefers-reduced-motion", value: "reduce" }],
      });
      await send("Runtime.evaluate", {
        expression: `
          const ctcLink = document.querySelector('a[href="#contact"]');
          if (ctcLink) ctcLink.click();
          else if (window.__startSectionTransition) window.__startSectionTransition("contact");
        `,
      });
      await new Promise((r) => setTimeout(r, 100));

      const redMotionEval = await send("Runtime.evaluate", {
        expression: `
          (function() {
            const overlay = document.querySelector('.section-transition-overlay');
            const hash = window.location.hash;
            return { overlayActive: overlay?.getAttribute('data-active') === 'true', hash };
          })()
        `,
        returnByValue: true,
      });
      console.log(`[${loc.code.toUpperCase()} Desktop] Reduced Motion bypass:`, redMotionEval.result?.value);

      // Reset emulated media
      await send("Emulation.setEmulatedMedia", { media: "screen", features: [] });
    }

    // Mobile Specific: Hamburger Icon Only + Panel Open
    if (target.mobile) {
      await send("Runtime.evaluate", { expression: "window.scrollTo(0, 0);" });
      await new Promise((r) => setTimeout(r, 300));

      // Check hamburger button has NO visible text label (icon only)
      const btnCheck = await send("Runtime.evaluate", {
        expression: `
          (function() {
            const btn = document.querySelector(".menu-btn");
            const labelEl = btn?.querySelector(".menu-btn-label");
            const ariaLabel = btn?.getAttribute("aria-label");
            const hasIcon = !!btn?.querySelector(".menu-btn-icon");
            return { hasVisibleLabelSpan: !!labelEl, ariaLabel, hasIcon };
          })()
        `,
        returnByValue: true,
      });
      console.log(`[${loc.code.toUpperCase()} Mobile 390px] Hamburger button check:`, btnCheck.result?.value);

      // Click menu button
      await send("Runtime.evaluate", {
        expression: `
          const btn = document.querySelector(".menu-btn") || document.querySelector("button[aria-expanded]");
          if (btn) btn.click();
        `,
      });
      await new Promise((r) => setTimeout(r, 600));

      const menuShot = await send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: false,
      });
      const menuFilename = `${loc.code}-mobile-${target.width}x${target.height}-menu-open.png`;
      const menuPath = path.join(OUT_DIR, menuFilename);
      fs.writeFileSync(menuPath, Buffer.from(menuShot.data, "base64"));
      console.log(`Saved screenshot: ${menuFilename} (${fs.statSync(menuPath).size} bytes)`);

      // Close menu
      await send("Runtime.evaluate", {
        expression: `
          const btn = document.querySelector(".menu-btn") || document.querySelector("button[aria-expanded]");
          if (btn && btn.getAttribute("aria-expanded") === "true") btn.click();
        `,
      });
      await new Promise((r) => setTimeout(r, 300));
    }
  }
}

ws.close();
chrome.kill();
server.close();
console.log("\nAll viewports, locales, and transition tests completed successfully.");
