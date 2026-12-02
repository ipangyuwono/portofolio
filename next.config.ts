import type { NextConfig } from "next";

/**
 * Static export only — no SSR / ISR / Server Actions.
 * The contact backend lives in /functions (Cloudflare Pages Functions) and is
 * bundled separately by Wrangler, never by the Next.js runtime.
 */
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  // Fixed at build time so server render and hydration always agree.
  env: { NEXT_PUBLIC_BUILD_YEAR: String(new Date().getFullYear()) },
};

export default config;