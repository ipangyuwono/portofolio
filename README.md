# Irfan Adi Yuwono — Multiverse Cyber-Weave Portfolio

Interactive 3D portfolio built with Next.js 16 (App Router static export), TypeScript, Tailwind CSS v4, imperative Three.js, and GSAP ScrollTrigger. A fixed full-viewport WebGL scene travels along a 9-point `CatmullRomCurve3` corridor as you scroll, while all copy and interactive workflows remain semantic DOM content with graceful reduced-motion and non-WebGL fallbacks.

**Languages:** Indonesian (`/`), English (`/en/`), and Japanese (`/ja/`), including dedicated sub-routes (`/about`, `/work`, `/showcase`, `/others`, `/contact`).

---

## Quick start

```bash
pnpm install
pnpm dev             # http://localhost:3000 (use "localhost" — Next 16 restricts dev assets on 127.0.0.1)
pnpm typecheck       # next typegen + tsc (app & Cloudflare Functions)
pnpm test            # Vitest suite (23 files, 207 tests)
pnpm build           # Static export (next build --webpack) + out/_headers CSP generation
pnpm verify          # typecheck -> test -> build
pnpm preview         # Serve out/ via Wrangler Pages runtime incl. POST /api/contact
```

**Requirements:** Node `>= 20.9.0` and `pnpm` (locked in [`pnpm-lock.yaml`](pnpm-lock.yaml)).

---

## Architecture

```text
src/
  app/
    (id)/ | en/ | ja/       Locale layouts (<html lang>) + home, about, work, showcase, others, contact pages
    globals.css             Tailwind v4 @theme tokens, shaders/UI styling, reduced-motion rules
    not-found.tsx           Static 404 page
  components/
    hero.tsx                Section 01: above-the-fold entry, CTA, live telemetry
    about*.tsx              Section 02: engineering focus, bento cards, timeline & CV download
    work*.tsx               Section 03: Orbit Drift / Coverflow project stage + Case Study dialog
    showcase/               Section 04 (Screening Room + ScanNumeral + Live Shader Lab)
                            & Section 05 (Others NeonGhost + Coverflow + Discipline Dossier)
    archive/                Multi-frame archive viewer, filmstrip & HUD controls
    lab/                    2D Kinematics tension & G-load simulator canvas (WebLoadLab)
    contact*.tsx            Section 06: drawer conversation UI (Web3Forms or /api/contact) + Turnstile
    header*.tsx, footer.tsx Navigation shell, language switcher, command palette (Cmd/Ctrl+K)
  content/
    site.ts                 Single source of truth for ID/EN/JA copy, projects, chapters, archive slides, lab
  hooks/                    Reel player, coverflow, drift layout, governor tier, lab params, parallax, tilt
  lib/
    contact.ts              Shared validation schema & error codes (client + Functions)
    physics/webLoad.ts      Kinematic load & deceleration math
    showcase-nav.ts         Coverflow/drift state helpers & deep-link utilities
    showcase-reel.ts        Screening Room reducer & Barcode Scan config
    seo.ts                  Per-locale Metadata, canonical/hreflang alternates & JSON-LD
    events.ts, math.ts, sound.ts, gsap.ts
  server/
    contact-handler.ts      Framework-agnostic POST handler (unit-tested in Node)
  three/
    world.ts                Imperative WeaveWorld renderer, camera damping, ScrollTrigger & WebGL disposal
    network.ts              Corridor node generator & O(n*k) spatial-hash edge builder
    web-gate.ts             Procedural radial spider-web gates
    embers.ts               Ambient floating particle field
    governor.ts             Adaptive downgrade-only QualityGovernor (high -> medium -> low)
    palette.ts, path.ts, shaders.ts, scroll-sync.ts, config.ts
functions/api/contact.ts    Cloudflare Pages Function entry -> POST /api/contact
scripts/postbuild.mjs       Generates out/_headers (per-page CSP SHA-256 hashes), sitemap.xml & robots.txt
tests/                      23 Vitest test suites covering 3D math/geometry, UI state, CSP headers & contact API
```

---

## Sections & Key Systems

1. **`01 / TOP` — Hero & Navigation Shell:** Multiverse initialization preloader (`IntroPreloader`), keyboard command palette (`Cmd`/`Ctrl + K`), station radar, dimension-hop page transition, and custom reticle cursor.
2. **`02 / ABT` — About:** Positioning, 3 expertise cards, timeline cards, and downloadable PDF resume (`public/cv-irfan-adi-yuwono.pdf`).
3. **`03 / WRK` — Selected Work (`EARTH-01`..`EARTH-04`):** Interactive 3D Orbit Drift / Coverflow stage with deep linking (`#karya/<slug>`), native `<dialog>` case studies, and zoomable screenshot gallery.
4. **`04 / SHW` — Screening Room:** `ScanNumeral` Barcode Scan header, 3D-tilted monitor stage (`ReelStage`) with 3 chapters (Kayaba Barcode Workflow video, Multi-DB LMS & Midtrans QRIS diagram, and **Live Shader Lab** tuning `WeaveWorld` uniforms in real time), blueprint callouts, and fullscreen `TheaterDialog`.
5. **`05 / OTR` — Beyond The Code:** `OthersNeonGhost` numeral header, Coverflow + index scrubber + background marquee, `ArchiveViewer` multi-frame dossier (Trading CRT/ICT, JLPT N2 Japanese Bridge, HMMI 86-pax Industrial Visit Lead), and interactive **Web-Line Kinematics Load Lab** (`WebLoadLab`).
6. **`06 / CTC` — Contact & Footer:** Slide-in conversation drawer supporting Turnstile verification, direct Web3Forms mode (`NEXT_PUBLIC_FORM_ACCESS_KEY`) or Cloudflare Pages Function (`POST /api/contact`), plus WhatsApp fallback.

---

## What to edit (Everything is centralized)

| What | Where |
| --- | --- |
| All ID / EN / JA copy, projects, chapters, archive slides, links | [`src/content/site.ts`](src/content/site.ts) |
| Design tokens (`@theme`), animations, layout & reduced-motion styles | [`src/app/globals.css`](src/app/globals.css) |
| 3D spline waypoints, station anchors, web gates, Live Lab bounds | [`src/three/config.ts`](src/three/config.ts) |
| Showcase & archive visuals / footage | [`public/media/`](public/media), [`public/projects/`](public/projects), [`public/archive/`](public/archive) |

### Placeholders still to replace

- **Project media (`work.projects[*].cover` & `screenshots`):** Project copy is production copy (`placeholder: false`), while imagery under `public/projects/` currently uses duotone SVG placeholders (`placeholder: true`).
- **Showcase video & diagrams:** `public/media/showcase.mp4`, `poster-barcode.svg`, and `poster-lms.svg` are marked `placeholder: true` in `site.ts`.
- **Archive SVG frames:** `public/archive/trading/*`, `japanese/*`, and `physics-lab/*` use SVG placeholders (`placeholder: true`).
- **Japanese copy:** Recommended for final native review (`contact` / `footer` / UI strings in `src/content/site.ts`).

---

## The 3D World

- **Imperative Three.js (`src/three/world.ts`):** Built without React Three Fiber so per-frame updates never trigger React reconciler work or ship extra runtime weight.
- **Route & Scroll Sync:** `CatmullRomCurve3` through 9 waypoints mapped to DOM `[data-station]` sections via smoothstep interpolation (`scroll-sync.ts`, `path.ts`), with frame-rate-independent exponential damping on camera, look-at, pointer, and FOV.
- **Spatial Hash Network:** Up to 2,400 nodes connected via uniform spatial hashing (`buildEdges` in `network.ts`) sorted by largest vertex endpoint so quality tier downgrades only slice `drawRange` without rebuilding buffers.
- **Quality & Power Management:** `QualityGovernor` steps down automatically (`high` → `medium` → `low`) when frame times exceed budget, pauses rendering when the document tab is hidden, throttles when idle, and disables active motion cleanly under `prefers-reduced-motion: reduce`.

---

## Contact Backend & Environment Variables

See [`.env.example`](.env.example) for the base Cloudflare/Resend template (`contact-form.tsx` also supports optional `NEXT_PUBLIC_FORM_ACCESS_KEY` for Web3Forms):

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Build var | Public origin (enables canonical tags, `hreflang`, `sitemap.xml`, `robots.txt`, JSON-LD URL) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Build var | Optional Cloudflare Turnstile site key (also opens Turnstile origins in generated CSP) |
| `NEXT_PUBLIC_FORM_ACCESS_KEY` | Build var | Optional Web3Forms access key for purely static hosting without `/api/contact` |
| `RESEND_API_KEY` | Pages Secret | Required for `POST /api/contact` email delivery via Resend |
| `CONTACT_TO_EMAIL` | Pages Var | Destination inbox for contact submissions |
| `CONTACT_FROM_EMAIL` | Pages Var | Verified Resend sender address |
| `TURNSTILE_SECRET_KEY` | Pages Secret | Required only when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is enabled |
| `ALLOWED_ORIGINS` | Pages Var | Comma-separated extra origins allowed alongside same-origin (e.g., preview URLs) |

**Handler protections (`src/server/contact-handler.ts`):**
`POST`-only & `application/json`-only · `Origin` allowlist check · 8 KB declared and actual body limit · shared field validation + CR/LF control-char rejection · silent `200` on honeypot (`website`) or fast submissions (`< 2500ms`) · optional Turnstile `siteverify` · plain-text email dispatch via Resend · `Cache-Control: no-store` & `X-Content-Type-Options: nosniff`. Add a Cloudflare WAF rate-limiting rule on `POST /api/contact` in production.

---

## Deploy & Security Headers (Cloudflare Pages)

1. Connect the repository in Cloudflare Pages (or deploy via `pnpm build && npx wrangler pages deploy out`).
2. Set build command to `pnpm build`, output directory to `out`, Node `20+`. Cloudflare automatically detects [`functions/`](functions).
3. Configure environment variables/secrets in **Pages → Settings → Environment variables**, then rebuild/redeploy.

`scripts/postbuild.mjs` reads the built HTML in `out/` and generates `out/_headers` with **per-page Content Security Policy (`sha256` script/style hashes)** — avoiding `'unsafe-inline'` for scripts — alongside `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`, strict `Permissions-Policy`, HSTS, and long-lived immutable cache headers on `/_next/static/*`. **Always run `pnpm build` after content edits** so CSP hashes stay aligned.

---

## Verification

- `pnpm typecheck`: passes cleanly across Next.js App Router (`next typegen && tsc --noEmit`) and Cloudflare Workers Functions (`tsc --noEmit -p functions/tsconfig.json`).
- `pnpm test`: all **23 Vitest test files (207 tests)** pass cleanly.
- `pnpm build`: compiles via Webpack and prerenders all **20 static routes** (`/`, `/_not-found`, plus `/about`, `/work`, `/showcase`, `/others`, `/contact` in default/`/en`/`/ja`) and writes `out/_headers` for all 21 HTML documents.

### Notes / Not tested in sandbox

- **Live Resend / Turnstile HTTP calls:** covered in unit tests via mocked `fetch`; live end-to-end delivery requires production secrets in `.dev.vars` or Cloudflare Pages.
- **Physical mobile GPU frame pacing:** automated tests run in Node/Vitest without physical mobile WebGL benchmarks; test mid-range mobile devices with `QualityGovernor` before final release.
