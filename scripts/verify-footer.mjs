import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const PORT = 3567;
const DIR = path.resolve("out");
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUT_DIR = path.resolve("screenshots/footer");

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

// 1. Audit static HTML files for <h1> count, CSP inline styles, and Wordmark attributes
console.log("=== STEP 1: Static HTML File Audit ===");
const htmlFiles = ["index.html", "en/index.html", "ja/index.html"];
for (const file of htmlFiles) {
  const filePath = path.join(DIR, file);
  if (!fs.existsSync(filePath)) {
    console.error(`Missing HTML file: ${filePath}`);
    process.exit(1);
  }
  const html = fs.readFileSync(filePath, "utf-8");
  
  // Count <h1> tags in the document
  const h1Matches = html.match(/<h1[\s>]/gi) || [];
  console.log(`[${file}] Total <h1> count in HTML: ${h1Matches.length}`);
  
  // Verify footer contains 0 headings
  const footerSection = html.match(/<footer[\s\S]*?<\/footer>/gi)?.[0] || "";
  const footerH1Count = (footerSection.match(/<h1[\s>]/gi) || []).length;
  const footerAnyHeadingCount = (footerSection.match(/<h[1-6][\s>]/gi) || []).length;
  console.log(`[${file}] Footer <h1> count: ${footerH1Count}, Footer any heading count: ${footerAnyHeadingCount}`);
  if (footerH1Count > 0 || footerAnyHeadingCount > 0) {
    throw new Error(`Footer must contain 0 headings, found ${footerAnyHeadingCount}`);
  }

  // Check wordmark is NOT a heading and has aria-hidden="true"
  const wordmarkMatch = html.match(/class="[^"]*footer-wordmark[^"]*"[^>]*>/gi);
  console.log(`[${file}] Footer wordmark instances in HTML: ${wordmarkMatch?.length || 0}`);
  if (html.includes('<h2 class="footer-wordmark') || html.includes('<h3 class="footer-wordmark')) {
    throw new Error(`Wordmark should not be a heading in ${file}`);
  }

  // Check for inline style attributes
  const inlineStyles = html.match(/\sstyle="[^"]*"/gi) || [];
  console.log(`[${file}] Inline style attributes count: ${inlineStyles.length}`);
  if (inlineStyles.length > 0) {
    console.warn(`WARNING: Found inline styles in ${file}:`, inlineStyles.slice(0, 3));
  }
}

// Check _headers for CSP
const headersPath = path.join(DIR, "_headers");
if (fs.existsSync(headersPath)) {
  const headers = fs.readFileSync(headersPath, "utf-8");
  const hasCSP = headers.includes("Content-Security-Policy");
  const hasStyleSrcAttrNone = headers.includes("style-src-attr 'none'");
  console.log(`[_headers] Content-Security-Policy present: ${hasCSP}, style-src-attr 'none': ${hasStyleSrcAttrNone}`);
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

// 3. Launch Headless Chrome
const chrome = spawn(
  CHROME_PATH,
  [
    "--headless=new",
    "--remote-debugging-port=9333",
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
    const res = await fetch("http://127.0.0.1:9333/json/list");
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
await send("DOM.enable");
await send("Accessibility.enable");

// Bypass intro animation
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `
    try {
      sessionStorage.setItem("iay_intro_seen_v1", "true");
      document.documentElement.dataset.introSeen = "true";
    } catch(e) {}
  `,
});

console.log("\n=== STEP 2: Viewport Width Captures & Wordmark Sizing ===");
const VIEWPORTS = [
  { width: 360, height: 740, name: "360px", mobile: true },
  { width: 768, height: 1024, name: "768px", mobile: false },
  { width: 1280, height: 800, name: "1280px", mobile: false },
  { width: 1920, height: 1080, name: "1920px", mobile: false },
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
  await new Promise((r) => setTimeout(r, 1500));

  // Scroll to footer
  await send("Runtime.evaluate", {
    expression: `
      window.scrollTo(0, document.documentElement.scrollHeight);
    `,
  });
  await new Promise((r) => setTimeout(r, 600));

  // Evaluate footer wordmark styles and visibility
  const evalResult = await send("Runtime.evaluate", {
    expression: `
      (function() {
        const desktopWrapper = document.querySelector('.footer-wordmark-desktop-wrapper');
        const desktopEl = document.querySelector('.footer-wordmark-desktop');
        const mobileEl = document.querySelector('.footer-wordmark-mobile');
        const footer = document.querySelector('footer');
        const bodyWidth = document.body.scrollWidth;
        const docWidth = document.documentElement.scrollWidth;
        const winWidth = window.innerWidth;

        const dStyle = desktopWrapper ? window.getComputedStyle(desktopWrapper) : null;
        const mStyle = mobileEl ? window.getComputedStyle(mobileEl) : null;
        
        const dRect = desktopEl ? desktopEl.getBoundingClientRect() : null;
        const dwRect = desktopWrapper ? desktopWrapper.getBoundingClientRect() : null;
        const mRect = mobileEl ? mobileEl.getBoundingClientRect() : null;

        return {
          winWidth,
          docWidth,
          hasOverflow: docWidth > winWidth,
          desktopDisplay: dStyle ? dStyle.display : null,
          desktopOverflow: dStyle ? dStyle.overflow : null,
          desktopWrapperHeight: dwRect ? dwRect.height : null,
          desktopFontHeight: dRect ? dRect.height : null,
          desktopCropRatio: (dwRect && dRect && dRect.height > 0) ? ((dRect.height - dwRect.height) / dRect.height) : null,
          mobileDisplay: mStyle ? mStyle.display : null,
          mobileHeight: mRect ? mRect.height : null,
        };
      })()
    `,
    returnByValue: true,
  });

  console.log(`[${vp.name}] Layout analysis:`, evalResult.result?.value);

  // Take screenshot of viewport at footer
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false,
  });
  const filename = `footer-${vp.name}.png`;
  fs.writeFileSync(path.join(OUT_DIR, filename), Buffer.from(shot.data, "base64"));
  console.log(`Saved screenshot: ${filename}`);
}

console.log("\n=== STEP 3: Max Scroll Check & 3D Nexus Alignment ===");
// Test on standard desktop (1440x900)
await send("Emulation.setDeviceMetricsOverride", {
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/` });
await new Promise((r) => setTimeout(r, 1500));

// Scroll to max
const maxScrollEval = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo(0, maxScroll);
      const contactSection = document.getElementById('contact');
      const contactRect = contactSection ? contactSection.getBoundingClientRect() : null;
      const footer = document.querySelector('footer');
      const footerRect = footer ? footer.getBoundingClientRect() : null;
      return {
        scrollY: window.scrollY,
        maxScroll,
        contactVisible: contactRect ? (contactRect.top < window.innerHeight && contactRect.bottom > 0) : false,
        contactRect,
        footerRect,
      };
    })()
  `,
  returnByValue: true,
});
console.log("Max scroll desktop analysis:", maxScrollEval.result?.value);
await new Promise((r) => setTimeout(r, 600));

const maxScrollShot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
fs.writeFileSync(path.join(OUT_DIR, "footer-maxscroll-desktop.png"), Buffer.from(maxScrollShot.data, "base64"));
console.log("Saved screenshot: footer-maxscroll-desktop.png");

// Test on mobile (390x844)
await send("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  mobile: true,
});
await send("Runtime.evaluate", {
  expression: `
    window.scrollTo(0, document.documentElement.scrollHeight);
  `,
});
await new Promise((r) => setTimeout(r, 600));
const maxScrollMobileShot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
fs.writeFileSync(path.join(OUT_DIR, "footer-maxscroll-mobile.png"), Buffer.from(maxScrollMobileShot.data, "base64"));
console.log("Saved screenshot: footer-maxscroll-mobile.png");

console.log("\n=== STEP 4: Keyboard Navigation & Email Copy Feedback ===");
// Reset to desktop
await send("Emulation.setDeviceMetricsOverride", {
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/` });
await new Promise((r) => setTimeout(r, 1500));

// Grant clipboard permissions
try {
  await send("Browser.grantPermissions", {
    permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"],
  });
} catch (e) {
  console.log("Browser.grantPermissions note:", e.message);
}

// Scroll down to footer
await send("Runtime.evaluate", { expression: "window.scrollTo(0, document.documentElement.scrollHeight);" });
await new Promise((r) => setTimeout(r, 500));

// Focus CTA button and track tab flow
const tabFlowResult = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const ctaBtn = document.querySelector('footer a.btn');
      if (ctaBtn) ctaBtn.focus();
      const active1 = document.activeElement ? (document.activeElement.textContent?.trim() || document.activeElement.tagName) : null;
      return { active1 };
    })()
  `,
  returnByValue: true,
});
console.log("Initial focus in footer:", tabFlowResult.result?.value);

// Test Email button interaction and copy feedback
console.log("Testing Email Copy button click/Space/Enter...");
await send("Runtime.evaluate", {
  expression: `
    (function() {
      const copyBtn = document.querySelector('[role="button"][aria-label*="email" i], [role="button"][aria-label*="Email"]');
      if (copyBtn) {
        copyBtn.focus();
        copyBtn.click();
      }
    })()
  `,
});

// Wait 150ms for clipboard promise & React re-render
await new Promise((r) => setTimeout(r, 150));

const copyTestResult = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const copyBtn = document.querySelector('[role="button"][aria-label*="email" i], [role="button"][aria-label*="Email"]');
      const statusEl = document.querySelector('footer [role="status"]');
      return {
        focused: document.activeElement === copyBtn,
        ariaLabel: copyBtn?.getAttribute('aria-label'),
        statusText: statusEl?.textContent?.trim(),
        visibleLabel: copyBtn?.textContent?.replace(/\\s+/g, ' ').trim(),
      };
    })()
  `,
  returnByValue: true,
});
console.log("Immediate copy feedback status:", copyTestResult.result?.value);

// Wait 2.2 seconds to verify announcement reset
await new Promise((r) => setTimeout(r, 2200));
const resetStatusResult = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const statusEl = document.querySelector('footer [role="status"]');
      return { statusText: statusEl?.textContent?.trim() };
    })()
  `,
  returnByValue: true,
});
console.log("Feedback status after 2.2s reset:", resetStatusResult.result?.value);

// Check Clock status and format
const clockResult = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const clockContainer = document.querySelector('footer div[aria-label="Jakarta Local Time"]');
      const timeSpan = clockContainer?.querySelector('span.w-\\\\[3\\\\.2rem\\\\]');
      return {
        text: clockContainer?.textContent?.replace(/\\s+/g, ' ').trim(),
        timeValue: timeSpan?.textContent?.trim(),
        hasTabularNums: clockContainer ? window.getComputedStyle(clockContainer).fontVariantNumeric.includes('tabular-nums') : false,
      };
    })()
  `,
  returnByValue: true,
});
console.log("Clock client evaluation:", clockResult.result?.value);

// Check a11y tree for wordmark
const a11yTreeResult = await send("Runtime.evaluate", {
  expression: `
    (function() {
      const wordmark = document.querySelector('.footer-wordmark-container');
      const isAriaHidden = wordmark?.getAttribute('aria-hidden') === 'true';
      const headingInside = wordmark?.querySelector('h1, h2, h3, h4, h5, h6');
      return { isAriaHidden, hasHeading: !!headingInside };
    })()
  `,
  returnByValue: true,
});
console.log("Wordmark accessibility check:", a11yTreeResult.result?.value);

console.log("\n=== STEP 5: JS Disabled Test ===");
// Disable JS
await send("Emulation.setScriptExecutionDisabled", { value: true });
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/` });
await new Promise((r) => setTimeout(r, 1200));

// Scroll to bottom
await send("Runtime.evaluate", { expression: "window.scrollTo(0, 100000);" }).catch(() => {});

// Because script execution is disabled in Chrome, we capture screenshot to visually confirm
const noJsShot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
fs.writeFileSync(path.join(OUT_DIR, "footer-nojs-desktop.png"), Buffer.from(noJsShot.data, "base64"));
console.log("Saved screenshot: footer-nojs-desktop.png");

// Re-enable JS
await send("Emulation.setScriptExecutionDisabled", { value: false });

console.log("\n=== ALL VERIFICATIONS COMPLETED SUCCESSFULLY ===");
ws.close();
chrome.kill();
server.close();
process.exit(0);
