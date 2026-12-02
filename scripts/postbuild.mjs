#!/usr/bin/env node
// Runs after `next build`: writes out/_headers (per-page CSP hashes + security headers),
// and out/sitemap.xml + out/robots.txt when a public origin is configured.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { buildHeadersFile, buildRobots, buildSitemap, urlPathForFile } from "./lib/headers.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");

if (!existsSync(out)) {
  console.error("postbuild: out/ not found — run `next build` first.");
  process.exit(1);
}

/** Minimal .env reader so the origin/Turnstile key match what Next inlined at build time. */
function envValue(name) {
  if (process.env[name] !== undefined) return process.env[name];
  for (const file of [".env.production.local", ".env.local", ".env.production", ".env"]) {
    const p = join(root, file);
    if (!existsSync(p)) continue;
    const m = new RegExp(`^${name}=(.*)$`, "m").exec(readFileSync(p, "utf8"));
    if (m) return m[1].trim().replace(/^["']|["']$/g, "");
  }
  return "";
}

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === "_next") continue; // hashed assets, no HTML
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (p.endsWith(".html")) yield p;
  }
}

const pages = [...walk(out)].map((file) => ({
  path: urlPathForFile(relative(out, file)),
  html: readFileSync(file, "utf8"),
}));

const turnstile = Boolean(envValue("NEXT_PUBLIC_TURNSTILE_SITE_KEY"));
writeFileSync(join(out, "_headers"), buildHeadersFile(pages, { turnstile }));
console.log(`postbuild: _headers written for ${pages.length} pages (turnstile ${turnstile ? "on" : "off"})`);

const origin = envValue("NEXT_PUBLIC_SITE_URL").replace(/\/+$/, "");
if (origin) {
  const locales = [
    { lang: "id", path: "/" },
    { lang: "en", path: "/en/" },
    { lang: "ja", path: "/ja/" },
  ];
  writeFileSync(join(out, "sitemap.xml"), buildSitemap(origin, locales));
  writeFileSync(join(out, "robots.txt"), buildRobots(origin));
  console.log(`postbuild: sitemap.xml + robots.txt written for ${origin}`);
} else {
  console.log("postbuild: NEXT_PUBLIC_SITE_URL not set — skipped sitemap.xml (canonical/hreflang need a domain).");
}
