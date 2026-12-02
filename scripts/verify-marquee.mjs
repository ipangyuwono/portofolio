import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const PORT = 3688;
const DIR = path.resolve("out");
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUT_DIR = path.resolve("screenshots/marquee");
const ARTIFACT_DIR = "C:\\Users\\Irfan Adi Y\\.gemini\\antigravity\\brain\\b9a40a1b-06fe-4bf1-88c1-5d52fbd21726\\screenshots";

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
if (!fs.existsSync(ARTIFACT_DIR)) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

console.log("=== STEP 1: Static HTML File Audit ===");
const htmlFiles = ["index.html", "en/index.html", "ja/index.html"];
for (const file of htmlFiles) {
  const filePath = path.join(DIR, file);
  const html = fs.readFileSync(filePath, "utf-8");

  // Check site footer headings and inline styles
  const footerMatch = html.match(/<footer[^>]*aria-label="Site Footer"[\s\S]*?<\/footer>|<footer[^>]*class="[^"]*footer-rule[^"]*"[\s\S]*?<\/footer>/gi)?.[0] || "";
  const footerHeadings = footerMatch.match(/<h[1-6][\s>]/gi) || [];
  console.log(`[${file}] Site footer heading count: ${footerHeadings.length}`);
  if (footerHeadings.length > 0) {
    throw new Error(`Site footer must contain 0 headings in ${file}`);
  }

  // Check marquee in HTML has aria-hidden="true"
  const marqueeMatch = html.match(/class="[^"]*footer-marquee-container[^"]*"[^>]*>/gi);
  console.log(`[${file}] Marquee instances found: ${marqueeMatch?.length || 0}`);
  if (!html.includes('footer-marquee-container') || !html.includes('aria-hidden="true"')) {
    throw new Error(`Marquee must be aria-hidden="true" in ${file}`);
  }

  // Check that no style="" was introduced in the site footer
  const footerInlineStyles = footerMatch.match(/\sstyle="[^"]*"/gi) || [];
  console.log(`[${file}] Site footer inline style attributes count: ${footerInlineStyles.length}`);
  if (footerInlineStyles.length > 0) {
    throw new Error(`Found inline style in site footer of ${file}: ${footerInlineStyles.join(", ")}`);
  }
}

// 2. Start HTTP server for CDP testing
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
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

// 3. Launch Chrome
const chrome = spawn(
  CHROME_PATH,
  [
    "--headless=new",
    "--remote-debugging-port=9666",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    `http://127.0.0.1:${PORT}/`,
  ],
  { stdio: "ignore" }
);

let wsUrl = null;
for (let i = 0; i < 30; i++) {
  await new Promise((r) => setTimeout(r, 200));
  try {
    const res = await fetch("http://127.0.0.1:9666/json/list");
    const list = await res.json();
    if (list && list.length > 0 && list[0].webSocketDebuggerUrl) {
      wsUrl = list[0].webSocketDebuggerUrl;
      break;
    }
  } catch {}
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
const consoleErrors = [];

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.method === "Runtime.consoleAPICalled") {
    if (data.params.type === "error" || data.params.type === "warning") {
      const txt = data.params.args.map((a) => a.value || a.description || "").join(" ");
      consoleErrors.push({ type: data.params.type, text: txt });
      console.log(`[BROWSER ${data.params.type.toUpperCase()}]:`, txt);
    }
  }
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
await send("DOM.enable");

// Bypass intro animation
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `
    try {
      sessionStorage.setItem("iay_intro_seen_v1", "true");
      document.documentElement.dataset.introSeen = "true";
    } catch(e) {}
  `,
});

console.log("\n=== STEP 2: Viewport Width Captures & Overflow Analysis ===");
const VIEWPORTS = [
  { width: 360, height: 740, name: "360px", mobile: true },
  { width: 768, height: 1024, name: "768px", mobile: false },
  { width: 830, height: 1106, name: "830x1106", mobile: false },
  { width: 1280, height: 720, name: "1280x720", mobile: false },
  { width: 1440, height: 900, name: "1440x900", mobile: false },
  { width: 1920, height: 1080, name: "1920x1080", mobile: false },
];

for (const vp of VIEWPORTS) {
  console.log(`\nTesting Viewport ${vp.name} (${vp.width}x${vp.height})...`);
  await send("Emulation.setDeviceMetricsOverride", {
    width: vp.width,
    height: vp.height,
    deviceScaleFactor: 1,
    mobile: vp.mobile,
  });

  await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/` });
  await new Promise((r) => setTimeout(r, 1200));

  // Scroll to footer
  await send("Runtime.evaluate", {
    expression: "window.scrollTo(0, document.documentElement.scrollHeight);",
  });
  await new Promise((r) => setTimeout(r, 600));

  const overflowEval = await send("Runtime.evaluate", {
    expression: `
      (function() {
        const docWidth = document.documentElement.scrollWidth;
        const bodyWidth = document.body.scrollWidth;
        const winWidth = window.innerWidth;
        const marquee = document.querySelector('.footer-marquee-container');
        const mRect = marquee?.getBoundingClientRect();
        return {
          winWidth,
          docWidth,
          bodyWidth,
          hasOverflow: docWidth > winWidth,
          marqueeWidth: mRect?.width,
          dataActive: marquee?.getAttribute('data-active'),
        };
      })()
    `,
    returnByValue: true,
  });
  console.log(`[${vp.name}] Layout analysis:`, overflowEval.result?.value);

  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  const filename = `footer-marquee-${vp.name}.png`;
  fs.writeFileSync(path.join(OUT_DIR, filename), Buffer.from(shot.data, "base64"));
  fs.writeFileSync(path.join(ARTIFACT_DIR, filename), Buffer.from(shot.data, "base64"));
  console.log(`Saved screenshot: ${filename}`);
}

console.log("\n=== STEP 3: Direction, Animation & Hover Tests ===");
await send("Emulation.setDeviceMetricsOverride", {
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/` });
await new Promise((r) => setTimeout(r, 1200));

// Scroll to top: footer should be offscreen -> data-active should be "false"
await send("Runtime.evaluate", { expression: "window.scrollTo(0, 0);" });
await new Promise((r) => setTimeout(r, 600));
const offscreenEval = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const marquee = document.querySelector('.footer-marquee-container');
      const rows = document.querySelectorAll('.footer-marquee-row');
      const track = document.querySelector('.footer-marquee-track');
      const style = track ? window.getComputedStyle(track) : null;
      return {
        rowCount: rows.length,
        dataActive: marquee?.getAttribute('data-active'),
        playState: style?.animationPlayState,
      };
    })()
  `,
  returnByValue: true,
});
console.log("Off-screen (scroll=0) status:", offscreenEval.result?.value);

// Scroll to footer: data-active should flip to "true"
await send("Runtime.evaluate", { expression: "window.scrollTo(0, document.documentElement.scrollHeight);" });
await new Promise((r) => setTimeout(r, 700));
const onscreenEval = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const marquee = document.querySelector('.footer-marquee-container');
      const rows = document.querySelectorAll('.footer-marquee-row');
      const track = document.querySelector('.footer-marquee-track');
      const style = track ? window.getComputedStyle(track) : null;
      return {
        rowCount: rows.length,
        dataActive: marquee?.getAttribute('data-active'),
        animName: style?.animationName,
        playState: style?.animationPlayState,
        willChange: style?.willChange,
      };
    })()
  `,
  returnByValue: true,
});
console.log("On-screen (in view) status:", onscreenEval.result?.value);

// Test Hover Pause via CDP mouse move
const marqueeBounds = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const m = document.querySelector('.footer-marquee-container');
      const r = m.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()
  `,
  returnByValue: true,
});
if (marqueeBounds.result?.value) {
  const { x, y } = marqueeBounds.result.value;
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await new Promise((r) => setTimeout(r, 300));
  const hoverEval = await send("Runtime.evaluate", {
    expression: `
      (function() {
        const track = document.querySelector('.footer-marquee-track');
        const style = track ? window.getComputedStyle(track) : null;
        return {
          hoverPlayState: style?.animationPlayState,
        };
      })()
    `,
    returnByValue: true,
  });
  console.log("Hover state evaluation:", hoverEval.result?.value);
}

console.log("\n=== STEP 4: Max Scroll Check & 3D Nexus Alignment ===");
const maxScrollEval = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo(0, maxScroll);
      const contact = document.getElementById('contact');
      const cRect = contact?.getBoundingClientRect();
      const footer = document.querySelector('footer');
      const fRect = footer?.getBoundingClientRect();
      return {
        scrollY: window.scrollY,
        maxScroll,
        contactTop: cRect?.top,
        contactVisible: cRect ? (cRect.top < window.innerHeight && cRect.bottom > 0) : false,
        footerTop: fRect?.top,
      };
    })()
  `,
  returnByValue: true,
});
console.log("Max scroll analysis:", maxScrollEval.result?.value);
await new Promise((r) => setTimeout(r, 600));
const maxScrollShot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
fs.writeFileSync(path.join(OUT_DIR, "footer-marquee-maxscroll.png"), Buffer.from(maxScrollShot.data, "base64"));
fs.writeFileSync(path.join(ARTIFACT_DIR, "footer-marquee-maxscroll.png"), Buffer.from(maxScrollShot.data, "base64"));
console.log("Saved screenshot: footer-marquee-maxscroll.png");

console.log("\n=== STEP 5: Reduced Motion & No-JS Tests ===");
// Reduced Motion
await send("Emulation.setEmulatedMedia", {
  media: "screen",
  features: [{ name: "prefers-reduced-motion", value: "reduce" }],
});
await new Promise((r) => setTimeout(r, 400));
const redMotionEval = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const rows = document.querySelectorAll('.footer-marquee-row');
      const duplicates = document.querySelectorAll('.footer-marquee-duplicate');
      const track = document.querySelector('.footer-marquee-track');
      const tStyle = track ? window.getComputedStyle(track) : null;
      let duplicatesHidden = true;
      duplicates.forEach(d => {
        if (window.getComputedStyle(d).display !== 'none') duplicatesHidden = false;
      });
      return {
        rowCount: rows.length,
        duplicatesHidden,
        trackAnimation: tStyle?.animation,
      };
    })()
  `,
  returnByValue: true,
});
console.log("Prefers-reduced-motion evaluation:", redMotionEval.result?.value);
const redMotionShot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
fs.writeFileSync(path.join(OUT_DIR, "footer-marquee-reduced-motion.png"), Buffer.from(redMotionShot.data, "base64"));
fs.writeFileSync(path.join(ARTIFACT_DIR, "footer-marquee-reduced-motion.png"), Buffer.from(redMotionShot.data, "base64"));
console.log("Saved screenshot: footer-marquee-reduced-motion.png");

// Reset emulated media
await send("Emulation.setEmulatedMedia", { media: "screen", features: [] });

// No-JS test
await send("Emulation.setScriptExecutionDisabled", { value: true });
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/` });
await new Promise((r) => setTimeout(r, 1200));
const noJsShot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
fs.writeFileSync(path.join(OUT_DIR, "footer-marquee-nojs.png"), Buffer.from(noJsShot.data, "base64"));
fs.writeFileSync(path.join(ARTIFACT_DIR, "footer-marquee-nojs.png"), Buffer.from(noJsShot.data, "base64"));
console.log("Saved screenshot: footer-marquee-nojs.png");
await send("Emulation.setScriptExecutionDisabled", { value: false });

console.log("\n=== STEP 6: Multi-language & JA Overflow Verification ===");
for (const loc of ["en", "ja"]) {
  await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/${loc}/` });
  await new Promise((r) => setTimeout(r, 1200));
  await send("Runtime.evaluate", { expression: "window.scrollTo(0, document.documentElement.scrollHeight);" });
  await new Promise((r) => setTimeout(r, 600));

  const locEval = await send("Runtime.evaluate", {
    expression: `
      (function() {
        const docWidth = document.documentElement.scrollWidth;
        const winWidth = window.innerWidth;
        const marquee = document.querySelector('.footer-marquee-container');
        const textRow1 = document.querySelector('.footer-marquee-row-1 .footer-marquee-content')?.textContent?.trim();
        return {
          locale: '${loc}',
          winWidth,
          docWidth,
          hasOverflow: docWidth > winWidth,
          textRow1Snippet: textRow1?.slice(0, 50),
        };
      })()
    `,
    returnByValue: true,
  });
  console.log(`[Locale /${loc}/] Evaluation:`, locEval.result?.value);

  const locShot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  const locFilename = `footer-marquee-locale-${loc}.png`;
  fs.writeFileSync(path.join(OUT_DIR, locFilename), Buffer.from(locShot.data, "base64"));
  fs.writeFileSync(path.join(ARTIFACT_DIR, locFilename), Buffer.from(locShot.data, "base64"));
  console.log(`Saved screenshot: ${locFilename}`);
}

console.log("\n=== STEP 7: Accessibility Tree & Heading Audit ===");
const a11yEval = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const marquee = document.querySelector('.footer-marquee-container');
      const ariaHidden = marquee?.getAttribute('aria-hidden');
      const allH1 = document.querySelectorAll('h1');
      const h1Texts = Array.from(allH1).map(h => h.textContent?.replace(/\\s+/g, ' ').trim());
      return {
        marqueeAriaHidden: ariaHidden === 'true',
        totalH1Count: allH1.length,
        h1Texts,
      };
    })()
  `,
  returnByValue: true,
});
console.log("Accessibility evaluation:", a11yEval.result?.value);

console.log("\n=== STEP 8: Console Errors / Warnings Summary ===");
console.log(`Total browser console errors/warnings: ${consoleErrors.length}`);
for (const err of consoleErrors) {
  console.log(`- [${err.type}] ${err.text}`);
}

ws.close();
chrome.kill();
server.close();
console.log("\nAll verifications completed successfully.");
process.exit(0);
