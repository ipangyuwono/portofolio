# Irfan Adi Yuwono — Multiverse Cyber-Weave Portfolio

Interactive portfolio: one fixed Three.js canvas whose camera rides a CatmullRom route as the page scrolls, with all content in the DOM (readable and accessible even if WebGL never loads). Static export, deployed on Cloudflare Pages, with a same-origin contact endpoint on Pages Functions.

Languages: Indonesian (`/`), English (`/en/`), Japanese (`/ja/`).

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000   (use "localhost", not 127.0.0.1 — Next 16 blocks dev resources from other hosts)
npm run verify       # typecheck (app + functions) → 108 unit tests → production build → _headers
npm run preview      # serve out/ with the real Cloudflare Pages runtime incl. /api/contact (needs wrangler)
```

Node ≥ 20.9. Dependencies are pinned exactly and locked in `package-lock.json`.

## What to edit (everything is in one place)

| What | Where |
| --- | --- |
| All copy (ID/EN/JA), links, projects, WhatsApp number | `src/content/site.ts` |
| Colors, fonts, spacing, component styles | `src/app/globals.css` |
| Camera route, section↔route mapping, web gates, pointer feel | `src/three/config.ts` |
| Showcase video + poster | `public/media/showcase.mp4`, `showcase-poster.jpg` |

### Placeholders still to fill (nothing here is invented)

- **Projects #2 and #3** — `work.projects[1..2]` in `site.ts` (marked `placeholder: true`; set it to `false` once real).
- **Project #1 (this site)** — add the repository URL in `links.github`; the live link appears automatically once `NEXT_PUBLIC_SITE_URL` is set.
- **Japanese level / certificate** and **trading focus** — `about.expertise[*].placeholderNote`. Delete the note to hide it, or replace it with real text.
- **Showcase video** — the shipped clip is an abstract animation labelled `PLACEHOLDER FOOTAGE`. Replace both files in `public/media/` with a real screen recording (16:9, H.264, ideally < 3 MB, muted) and set `showcase.video.placeholder` to `false`.
- **Japanese copy** is a first draft; please have it reviewed.
- Phone/WhatsApp and social links are exactly the ones supplied (tracking parameters stripped from the Threads URL).

## Architecture

```
src/
  app/(id)|en|ja/     three root layouts → three static pages (each sets <html lang>)
  components/         server components for every section; small client islands only where needed
  content/site.ts     single content module (typed: every string must exist in all 3 languages)
  three/              the 3D world (pure Three.js, imperative, no React state per frame)
  lib/                math, contact contract (shared by browser + server), GSAP registration, SEO
  server/             framework-agnostic contact handler (unit-tested in plain Node)
functions/api/contact.ts   thin Cloudflare Pages Function adapter  →  POST /api/contact (same origin)
scripts/postbuild.mjs      writes out/_headers (per-page CSP hashes), sitemap/robots when a domain is set
tests/                     vitest: math, route, spatial hash, web gate, governor, content, contact, handler, headers
```

### Dependencies and why

| Package | Why |
| --- | --- |
| `next` 16 (App Router, `output: "export"`) | Static pages, per-locale routes, metadata API. No SSR/ISR/Server Actions. |
| `react` / `react-dom` 19 | Server components for all static content; client islands for header, form, video, backdrop. |
| `three` | Fixed full-page scene. Used directly (see decision below). |
| `gsap` (+ ScrollTrigger) | Owns scroll/refresh orchestration for the camera, and the section reveals. Loaded lazily. |
| `tailwindcss` 4 | Layout utilities; design tokens in `@theme`; component CSS stays in `globals.css`. |
| `@fontsource-variable/*` | Self-hosted fonts (no third-party requests, CSP stays `font-src 'self'`). Noto Sans JP ships only on `/ja`. |
| `vitest`, `typescript`, `@cloudflare/workers-types` | Tests and types for app and Functions. |

### Decisions you should know about

- **Three.js without React Three Fiber.** You chose "Next.js export + Three.js murni". The scene is built imperatively (`src/three/world.ts`) so nothing re-renders per frame, and R3F's reconciler (~50 kB) is not shipped.
- **The canvas is a full-page fixed layer** (`position: fixed; inset: 0; z-index: -1`) rather than hero-only, per the scroll-walkthrough brief. The hero-only rule "stop when the hero is hidden" therefore became: pause when the **tab** is hidden, throttle to ~30 fps when the visitor is **idle**, and (reduced motion) render **on demand** only.
- **No global `scroll-behavior: smooth`.** It makes GSAP ScrollTrigger's scroll restore animate and strands deep links such as `/en/#contact`. In-page links get smooth scrolling from `AnchorScroll` instead (found and fixed during browser testing).
- **Glassmorphism is limited** to the project cards, the form and the monitor — nowhere else.

## The 3D world

- **Route:** `CatmullRomCurve3` through 9 waypoints. Each `[data-station]` section owns a position on it; scroll offset → route position uses smoothstep per segment so the camera *dwells* while you read and travels between sections. First station is pinned to scroll 0 and the last to the bottom of the page.
- **Smoothness:** frame-rate-independent exponential damping on camera, look-at, pointer and FOV (identical at 30/60/144 Hz); slight banking into turns; FOV breathes with scroll speed and widens for the closing view.
- **Network:** up to 2 400 nodes; edges built with a uniform **spatial hash** (O(n·k), not O(n²)). Edges are ordered so that dropping to fewer nodes is a plain `drawRange`, no rebuild.
- **Pointer / touch:** one shared displacement function in the vertex shaders (GPU), so strands stay attached while the web sways and bends away from the pointer; a slightly under-damped spring gives inertia and settling. Touch devices have no hover, so a virtual pointer drifts through the web and scroll velocity adds stress.
- **Performance:** DPR capped by tier, adaptive **downgrade-only** governor (high → medium → low from measured frame time), one draw call for all web gates, no per-frame allocations or React state, listeners/geometries/materials/renderer disposed on unmount, WebGL context loss handled.
- **Failure behaviour:** no WebGL / reduced motion / slow device → the CSS web pattern remains, all content is unaffected.

## Contact backend

`POST /api/contact` (Cloudflare Pages Function, same origin) validates the payload (shared contract in `src/lib/contact.ts`), then sends a plain-text email through **Resend**.

Set in Cloudflare Pages → Settings → Variables and Secrets:

| Name | Type | Notes |
| --- | --- | --- |
| `RESEND_API_KEY` | secret | required |
| `CONTACT_TO_EMAIL` | variable | where messages go |
| `CONTACT_FROM_EMAIL` | variable | a sender on a domain verified in Resend |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` | build var + secret | optional bot challenge; the CSP opens Cloudflare only when the site key is set at build time |
| `NEXT_PUBLIC_SITE_URL` | build var | e.g. `https://irfan.example` → canonical, hreflang, `sitemap.xml`, `robots.txt`, JSON-LD url |
| `ALLOWED_ORIGINS` | variable | optional extra origins (e.g. a preview domain) |

Without the three mail settings the endpoint answers `503` and the UI tells the visitor to use WhatsApp — the site never pretends a message was sent.

**Protections in the handler:** POST only · `application/json` only (a cross-site `<form>` cannot send it) · Origin check · 8 KB body cap (declared and actual) · strict validation + CR/LF rejection in name/email · honeypot and minimum-fill-time (bots get a silent `200`) · optional Turnstile · plain-text mail (user input can never become markup) · generic error codes, no provider details leaked, no message content in logs · `Cache-Control: no-store`.

**Not in the handler — add in Cloudflare:** rate limiting. A stateless Function cannot do it reliably; create a WAF rate-limiting rule for `POST /api/contact` (e.g. 5 requests / 10 min per IP).

## Deploy (Cloudflare Pages)

1. Push the repo, then **Create project → Connect to Git**.
2. Build command `npm run build`, output directory `out`, Node 20+. (The `functions/` folder is detected automatically.)
3. Add the variables above, then redeploy. Add a custom domain and set `NEXT_PUBLIC_SITE_URL`.

CLI alternative: `npm run build && npx wrangler pages deploy out`.

## Security headers

`scripts/postbuild.mjs` writes `out/_headers`. The **CSP is per page** with `sha256` hashes of that page's inline bootstrap scripts, so there is no `'unsafe-inline'` or `'unsafe-eval'` for scripts or styles; plus `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`, nosniff, strict referrer policy, restrictive Permissions-Policy, COOP and HSTS. The build fails loudly if a CSP line would exceed Cloudflare's 2 000-character limit. **Rebuild after every content change** — the hashes are derived from the built HTML.

## Verified

- `npm run verify`: typecheck (app + Functions) clean; **108 unit tests** pass; static build OK; `npm audit` 0 vulnerabilities.
- Real browser (Chromium, against the Cloudflare Pages runtime via Wrangler) — **46 checks pass**: no console errors or CSP violations; no horizontal overflow (desktop/mobile); canvas never focusable or clickable; hero CTAs inside a 900 px fold; video fetches 0 bytes until intent, hover/keyboard/tap behaviour, pauses off-screen; nav anchors and current-section highlight; language switch + Japanese font loading; form validation, focus management, success/failure/503/422/network paths; mobile menu (open, Esc, focus return, link); reduced motion; JavaScript disabled; deep links; StrictMode mount→dispose→remount leaves exactly one canvas.
- Payload on first load: ~267 kB (brotli) before `load`; Three.js + GSAP ~152 kB lazy afterwards.

### Not verified (be aware)

- Real-device frame rate — tests ran on software WebGL (SwiftShader). The governor is built for this, but check on a mid-range phone.
- Actual email delivery — no outbound network in the build sandbox; the Resend call is covered by unit tests with a mocked `fetch`, and the live Function path was verified up to the provider call.
- Screen-reader walkthrough (NVDA/VoiceOver) — semantics, labels, live regions and focus order are implemented and checked programmatically, not by listening.
- No Open Graph image yet (needs the final domain and a screenshot of the finished site).
