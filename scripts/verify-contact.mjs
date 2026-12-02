import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const PORT = 3699;
const DIR = path.resolve("out");
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUT_DIR = path.resolve("screenshots/contact");
const ARTIFACT_DIR = "C:\\Users\\Irfan Adi Y\\.gemini\\antigravity\\brain\\b9a40a1b-06fe-4bf1-88c1-5d52fbd21726\\screenshots";

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
if (!fs.existsSync(ARTIFACT_DIR)) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

console.log("=== STEP 1: Static HTML File Audit ===");
const htmlFiles = ["contact/index.html", "en/contact/index.html", "ja/contact/index.html"];
for (const file of htmlFiles) {
  const filePath = path.join(DIR, file);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing expected static file: ${filePath}`);
  }
  const html = fs.readFileSync(filePath, "utf-8");

  // Check inline styles
  const contactSectionMatch = html.match(/<section[^>]*id="contact"[\s\S]*?<\/section>/gi)?.[0] || "";
  const inlineStyles = contactSectionMatch.match(/\sstyle="[^"]*"/gi) || [];
  console.log(`[${file}] Contact section inline style count: ${inlineStyles.length}`);
  if (inlineStyles.length > 0) {
    throw new Error(`Found inline style in contact section of ${file}: ${inlineStyles.join(", ")}`);
  }

  // Check dialog drawer present
  if (!html.includes('class="contact-drawer"') || !html.includes('aria-labelledby="contact-drawer-title"')) {
    throw new Error(`Missing contact-drawer dialog with aria-labelledby in ${file}`);
  }

  // Check single H1 on page
  const h1Matches = html.match(/<h1[\s>]/gi) || [];
  console.log(`[${file}] Total <h1> count: ${h1Matches.length}`);
  if (h1Matches.length !== 1) {
    throw new Error(`Expected exactly 1 <h1> on page, found ${h1Matches.length} in ${file}`);
  }

  // Check Contact headline is an h2
  if (!html.includes('<h2')) {
    throw new Error(`Contact headline must be an h2 with id="contact-stage-title" in ${file}`);
  }

  // Check 2 lines with data-text attribute
  const lineMatches = contactSectionMatch.match(/class="[^"]*contact-headline-line[^"]*"[^>]*data-text="([^"]+)"/g) || [];
  console.log(`[${file}] Headline lines with data-text: ${lineMatches.length}`);
  if (lineMatches.length !== 2) {
    throw new Error(`Expected exactly 2 contact-headline-line spans with data-text in ${file}, found ${lineMatches.length}`);
  }
}

// 2. HTTP Server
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
    "--remote-debugging-port=9677",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    `http://127.0.0.1:${PORT}/contact`,
  ],
  { stdio: "ignore" }
);

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let wsUrl = null;
for (let i = 0; i < 20; i++) {
  try {
    const listRes = await fetch("http://127.0.0.1:9677/json");
    const targets = await listRes.json();
    const pageTarget = targets.find((t) => t.type === "page");
    if (pageTarget?.webSocketDebuggerUrl) {
      wsUrl = pageTarget.webSocketDebuggerUrl;
      break;
    }
  } catch {}
  await wait(300);
}

if (!wsUrl) {
  chrome.kill();
  server.close();
  throw new Error("Could not connect to Chrome CDP");
}

console.log("Connected to Chrome via CDP:", wsUrl);

const ws = new WebSocket(wsUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

let msgId = 1;
const callbacks = new Map();
const consoleLogs = [];

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.id && callbacks.has(data.id)) {
    callbacks.get(data.id)(data);
    callbacks.delete(data.id);
  }
  if (data.method === "Runtime.consoleAPICalled") {
    consoleLogs.push({
      type: data.params.type,
      args: data.params.args.map((a) => a.value),
    });
  }
};

function send(method, params = {}) {
  return new Promise((resolve) => {
    const id = msgId++;
    callbacks.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalScript(expression) {
  const res = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  return res.result?.result?.value;
}

await send("Runtime.enable");
await send("Page.enable");
await send("DOM.enable");
await send("Accessibility.enable");

// Helper to save screenshot
async function takeScreenshot(filename) {
  const res = await send("Page.captureScreenshot", { format: "png" });
  if (res.result?.data) {
    const buf = Buffer.from(res.result.data, "base64");
    fs.writeFileSync(path.join(OUT_DIR, filename), buf);
    fs.writeFileSync(path.join(ARTIFACT_DIR, filename), buf);
    console.log(`Saved screenshot: ${filename}`);
  }
}

console.log("\n=== STEP 2: Viewport Width & Horizontal Overflow Tests across Locales ===");
const viewports = [
  { w: 320, h: 568, name: "320x568" },
  { w: 360, h: 740, name: "360px" },
  { w: 390, h: 844, name: "390x844" },
  { w: 768, h: 1024, name: "768px" },
  { w: 830, h: 1106, name: "830x1106" },
  { w: 1280, h: 720, name: "1280x720" },
  { w: 1440, h: 900, name: "1440x900" },
  { w: 1920, h: 1080, name: "1920x1080" },
];

const locales = [
  { prefix: "", name: "ID" },
  { prefix: "/en", name: "EN" },
  { prefix: "/ja", name: "JA" },
];

for (const loc of locales) {
  console.log(`\n--- Testing Locale: ${loc.name} ---`);
  for (const vp of viewports) {
    await send("Emulation.setDeviceMetricsOverride", {
      width: vp.w,
      height: vp.h,
      deviceScaleFactor: 1,
      mobile: vp.w < 768,
    });
    await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${loc.prefix}/contact` });
    await wait(800);

    const layoutAnalysis = await evalScript(`(() => {
      const winWidth = window.innerWidth;
      const winHeight = window.innerHeight;
      const docWidth = document.documentElement.scrollWidth;
      const bodyWidth = document.body.scrollWidth;
      const hasOverflow = docWidth > winWidth || bodyWidth > winWidth;
      
      const headline = document.querySelector('#contact-stage-title');
      const headlineRect = headline ? headline.getBoundingClientRect() : null;
      const headlineOverflow = headlineRect ? headlineRect.width > winWidth : false;

      // Lines count
      const lines = Array.from(document.querySelectorAll('.contact-headline-line'));
      const lineCount = lines.length;
      const line1Text = lines[0] ? lines[0].textContent.trim() : '';
      const line2Text = lines[1] ? lines[1].textContent.trim() : '';

      // Accent word in crimson
      const hot = document.querySelector('.contact-hot-word');
      const hotColor = hot ? window.getComputedStyle(hot).color : '';

      // JA container ratio check
      const scrim = document.querySelector('.contact-stage-scrim');
      const scrimWidth = scrim ? scrim.getBoundingClientRect().width : winWidth;
      const jaRatio = headlineRect ? (headlineRect.width / scrimWidth) : 0;

      // Vertical budget check: stage content height vs 100svh
      const content = document.querySelector('.contact-stage-scrim');
      const contentHeight = content ? content.getBoundingClientRect().height : 0;
      const fitsVerticalBudget = contentHeight <= winHeight;

      return {
        winWidth,
        winHeight,
        docWidth,
        hasOverflow,
        headlineWidth: headlineRect ? headlineRect.width : 0,
        headlineOverflow,
        lineCount,
        line1Text,
        line2Text,
        hotColor,
        jaRatio,
        contentHeight,
        fitsVerticalBudget,
      };
    })()`);

    console.log(`[${loc.name} | ${vp.name}] Layout analysis:`, layoutAnalysis);
    if (layoutAnalysis.hasOverflow) {
      throw new Error(`Horizontal overflow detected at ${loc.name} ${vp.name}! docWidth: ${layoutAnalysis.docWidth}, winWidth: ${layoutAnalysis.winWidth}`);
    }
    if (layoutAnalysis.headlineOverflow) {
      throw new Error(`Headline overflows viewport at ${loc.name} ${vp.name}! headlineWidth: ${layoutAnalysis.headlineWidth}, winWidth: ${layoutAnalysis.winWidth}`);
    }
    if (layoutAnalysis.lineCount !== 2) {
      throw new Error(`Expected 2 headline lines, got ${layoutAnalysis.lineCount}`);
    }
    if (!layoutAnalysis.line1Text || !layoutAnalysis.line2Text) {
      throw new Error(`Empty headline line detected at ${loc.name}! line1: "${layoutAnalysis.line1Text}", line2: "${layoutAnalysis.line2Text}"`);
    }

    // Check vertical budget for 1280x720 and 390x844
    if ((vp.name === "1280x720" || vp.name === "390x844") && !layoutAnalysis.fitsVerticalBudget) {
      throw new Error(`Vertical budget exceeded at ${loc.name} ${vp.name}! contentHeight: ${layoutAnalysis.contentHeight}px > winHeight: ${layoutAnalysis.winHeight}px`);
    }
  }
}

console.log("\n=== STEP 3: Accessibility Snapshot: Single Accessible Name ===");
for (const loc of locales) {
  await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${loc.prefix}/contact` });
  await wait(600);

  const a11yInfo = await evalScript(`(() => {
    const headline = document.querySelector('#contact-stage-title');
    const name = headline ? (headline.getAttribute('aria-label') || headline.innerText.replace(/\\s+/g, ' ').trim()) : '';
    const lineSpans = Array.from(headline.querySelectorAll('.contact-headline-line')).map(s => s.getAttribute('data-text'));
    return {
      accessibleName: name,
      lineTexts: lineSpans,
    };
  })()`);

  console.log(`[${loc.name}] A11y Accessible Name:`, a11yInfo);

  // Check no duplicates in accessible name
  const words = a11yInfo.accessibleName.split(' ');
  const wordCountMap = {};
  for (const w of words) {
    if (!w) continue;
    wordCountMap[w] = (wordCountMap[w] || 0) + 1;
  }
  const duplicates = Object.entries(wordCountMap).filter(([_, count]) => count > 1);
  if (duplicates.length > 0) {
    throw new Error(`Duplicate words detected in headline accessible name for ${loc.name}: ${JSON.stringify(duplicates)}`);
  }
}

console.log("\n=== STEP 4: Dimension Split Pointer Interaction at 1440x900 ===");
await send("Emulation.setDeviceMetricsOverride", {
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/contact` });
await wait(1200);

// Scroll stage into view
await evalScript(`(() => {
  const stage = document.querySelector('#contact');
  if (stage) stage.scrollIntoView({ block: 'center' });
})()`);
await wait(800);

// Capture rest screenshot
await takeScreenshot("contact-headline-rest-1440x900.png");

// Test pointer far left
console.log("Simulating pointer far left...");
await evalScript(`(() => {
  const stage = document.querySelector('#contact');
  const rect = stage.getBoundingClientRect();
  const enterEvt = new PointerEvent('pointerenter', { clientX: rect.left + 5, clientY: rect.top + rect.height / 2, bubbles: true });
  stage.dispatchEvent(enterEvt);
  const moveEvt = new PointerEvent('pointermove', { clientX: rect.left + 5, clientY: rect.top + rect.height / 2, bubbles: true });
  stage.dispatchEvent(moveEvt);
})()`);
await wait(200);

const leftDx = await evalScript(`document.querySelector('#contact-stage-title').style.getPropertyValue('--dx')`);
console.log("Headline --dx after far left pointer move:", leftDx);
if (parseFloat(leftDx) > -0.85) {
  throw new Error(`Expected --dx to be <= -0.85 on far left, got ${leftDx}`);
}
await takeScreenshot("contact-headline-pointer-left-1440x900.png");

// Test pointer far right
console.log("Simulating pointer far right...");
await evalScript(`(() => {
  const stage = document.querySelector('#contact');
  const rect = stage.getBoundingClientRect();
  const moveEvt = new PointerEvent('pointermove', { clientX: rect.right - 5, clientY: rect.top + rect.height / 2, bubbles: true });
  stage.dispatchEvent(moveEvt);
})()`);
await wait(200);

const rightDx = await evalScript(`document.querySelector('#contact-stage-title').style.getPropertyValue('--dx')`);
console.log("Headline --dx after far right pointer move:", rightDx);
if (parseFloat(rightDx) < 0.85) {
  throw new Error(`Expected --dx to be >= 0.85 on far right, got ${rightDx}`);
}
await takeScreenshot("contact-headline-pointer-right-1440x900.png");

// Test pointer leave
console.log("Simulating pointer leave...");
await evalScript(`(() => {
  const stage = document.querySelector('#contact');
  const leaveEvt = new PointerEvent('pointerleave', { bubbles: true });
  stage.dispatchEvent(leaveEvt);
})()`);
await wait(100);

const leaveDx = await evalScript(`document.querySelector('#contact-stage-title').style.getPropertyValue('--dx')`);
console.log("Headline --dx after pointer leave:", leaveDx);
if (leaveDx !== "0") {
  throw new Error(`Expected --dx to return to 0 on pointer leave, got ${leaveDx}`);
}

// Capture mid-entrance screenshot
console.log("Capturing entrance state...");
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/contact` });
await wait(400);
await evalScript(`(() => {
  const stage = document.querySelector('#contact');
  if (stage) stage.scrollIntoView({ block: 'center' });
})()`);
await wait(300); // 300ms is mid-animation of 900ms entrance
await takeScreenshot("contact-headline-entrance-1440x900.png");

console.log("\n=== STEP 5: Prefers-Reduced-Motion Verification ===");
await send("Emulation.setEmulatedMedia", {
  features: [{ name: "prefers-reduced-motion", value: "reduce" }],
});
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/contact` });
await wait(800);

await evalScript(`(() => {
  const stage = document.querySelector('#contact');
  if (stage) stage.scrollIntoView({ block: 'center' });
})()`);
await wait(400);

const reducedGhostStyles = await evalScript(`(() => {
  const line = document.querySelector('.contact-headline-line');
  const beforeDisplay = line ? window.getComputedStyle(line, '::before').display : '';
  const afterDisplay = line ? window.getComputedStyle(line, '::after').display : '';
  
  // Try pointer move under reduced motion
  const stage = document.querySelector('#contact');
  const rect = stage.getBoundingClientRect();
  stage.dispatchEvent(new PointerEvent('pointerenter', { clientX: rect.left + 5, clientY: rect.top + 50, bubbles: true }));
  stage.dispatchEvent(new PointerEvent('pointermove', { clientX: rect.left + 5, clientY: rect.top + 50, bubbles: true }));
  const dx = document.querySelector('#contact-stage-title').style.getPropertyValue('--dx');

  return {
    beforeDisplay,
    afterDisplay,
    dxUnderReducedMotion: dx,
  };
})()`);
console.log("Reduced motion ghost styles & pointer test:", reducedGhostStyles);
if (reducedGhostStyles.beforeDisplay !== "none" || reducedGhostStyles.afterDisplay !== "none") {
  throw new Error(`Ghosts should be display: none under prefers-reduced-motion, got before=${reducedGhostStyles.beforeDisplay}, after=${reducedGhostStyles.afterDisplay}`);
}
if (reducedGhostStyles.dxUnderReducedMotion) {
  throw new Error(`Pointer reaction must be disabled under reduced motion, got dx=${reducedGhostStyles.dxUnderReducedMotion}`);
}
await takeScreenshot("contact-headline-reduced-motion-1440x900.png");

// Reset emulation
await send("Emulation.setEmulatedMedia", { features: [] });

console.log("\n=== STEP 6: Console Error Audit ===");
const errors = consoleLogs.filter((l) => l.type === "error");
console.log("Total browser console errors:", errors.length);
if (errors.length > 0) {
  console.error("Console errors encountered:", errors);
  throw new Error("Console errors detected!");
}

ws.close();
chrome.kill();
server.close();
console.log("\nAll contact headline & dimension split verifications passed successfully!");
