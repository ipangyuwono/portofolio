import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { buildCsp, buildHeadersFile, buildRobots, buildSitemap, collectInline, urlPathForFile } from "../scripts/lib/headers.mjs";

const hash = (s: string) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`;

describe("collectInline", () => {
  it("hashes inline scripts byte-for-byte and ignores external + data scripts", () => {
    const body = 'self.__next_f.push([1,"a<b"])';
    const html = `<script src="/a.js"></script><script>${body}</script><script type="application/ld+json">{"a":1}</script><script id="x">  </script>`;
    expect(collectInline(html).scripts).toEqual([hash(body)]);
  });

  it("de-duplicates identical scripts", () => {
    const html = "<script>x()</script><script>x()</script>";
    expect(collectInline(html).scripts).toHaveLength(1);
  });

  it("hashes inline <style> and flags style attributes", () => {
    const html = '<style>a{color:red}</style><div style="color:red"></div>';
    const r = collectInline(html);
    expect(r.styles).toEqual([hash("a{color:red}")]);
    expect(r.styleAttr).toBe(true);
  });

  it("does not mistake text inside scripts or style blocks for style attributes", () => {
    const html = `<script>var s = ' style="x" ';</script><style>.a{}</style><p>hi</p>`;
    expect(collectInline(html).styleAttr).toBe(false);
  });
});

describe("buildCsp", () => {
  const base = buildCsp({ scripts: ["'sha256-AAA='"] });

  it("is strict by default: no unsafe-inline / unsafe-eval anywhere", () => {
    expect(base).not.toMatch(/unsafe-eval/);
    expect(base).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(base).not.toMatch(/style-src 'self'[^;]*unsafe-inline/);
    expect(base).toContain("script-src 'self' 'sha256-AAA='");
    expect(base).toContain("style-src-attr 'none'");
    expect(base).toContain("frame-ancestors 'none'");
    expect(base).toContain("object-src 'none'");
    expect(base).toContain("base-uri 'none'");
    expect(base).toContain("frame-src 'none'");
  });

  it("only opens Cloudflare when Turnstile is enabled", () => {
    expect(base).not.toContain("challenges.cloudflare.com");
    const t = buildCsp({ scripts: [], turnstile: true });
    expect(t).toContain("script-src 'self' https://challenges.cloudflare.com");
    expect(t).toContain("frame-src https://challenges.cloudflare.com");
    expect(t).toContain("connect-src 'self' https://challenges.cloudflare.com");
  });

  it("relaxes style-src-attr only when a page truly needs it", () => {
    expect(buildCsp({ styleAttr: true })).toContain("style-src-attr 'unsafe-inline'");
  });
});

describe("urlPathForFile", () => {
  it.each([
    ["index.html", "/"],
    ["en/index.html", "/en/"],
    ["ja/index.html", "/ja/"],
    ["404.html", "/404.html"],
    ["_not-found/index.html", "/_not-found/"],
    ["en\\index.html", "/en/"],
  ])("%s → %s", (file, url) => expect(urlPathForFile(file)).toBe(url));
});

describe("buildHeadersFile", () => {
  const pages = [
    { path: "/en/", html: "<script>a()</script>" },
    { path: "/", html: "<script>b()</script>" },
  ];
  const file = buildHeadersFile(pages);

  it("keeps CSP out of the catch-all rule (two CSPs would intersect and break pages)", () => {
    const catchAll = file.split("\n\n").find((b) => b.startsWith("/*"))!;
    expect(catchAll).not.toContain("Content-Security-Policy");
    expect(catchAll).toContain("X-Content-Type-Options: nosniff");
  });

  it("emits one CSP rule per page with that page's own hash", () => {
    expect(file).toContain(`/\n  Content-Security-Policy: default-src 'self'; script-src 'self' ${hash("b()")}`);
    expect(file).toContain(`/en/\n  Content-Security-Policy: default-src 'self'; script-src 'self' ${hash("a()")}`);
  });

  it("marks hashed assets immutable", () => {
    expect(file).toContain("/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable");
  });

  it("refuses to emit a header line over Cloudflare's 2000-character limit", () => {
    const many = Array.from({ length: 40 }, (_, i) => `<script>script_number_${i}_${"x".repeat(20)}()</script>`).join("");
    expect(() => buildHeadersFile([{ path: "/", html: many }])).toThrow(/2000/);
  });
});

describe("sitemap + robots", () => {
  const locales = [
    { lang: "id", path: "/" },
    { lang: "en", path: "/en/" },
  ];
  it("lists every locale with reciprocal hreflang and an x-default", () => {
    const xml = buildSitemap("https://irfan.example", locales);
    expect(xml).toContain("<loc>https://irfan.example/en/</loc>");
    expect(xml).toContain('hreflang="x-default" href="https://irfan.example/"');
    expect(xml.match(/hreflang="en"/g)).toHaveLength(2);
  });
  it("points robots.txt at the sitemap", () => {
    expect(buildRobots("https://irfan.example")).toContain("Sitemap: https://irfan.example/sitemap.xml");
  });
});