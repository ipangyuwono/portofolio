import type { Localized } from "@/content/site";

export type ShowcaseVariant = "drift" | "coverflow";

/** Default showcase stage strategy for Section 02 ('drift' | 'coverflow'). */
export const SHOWCASE_VARIANT: ShowcaseVariant = "drift";

export const SHOWCASE = {
  floatPx: 6,
  tiltDeg: 8,
  dragPx: 48,
  perspective: 1400,
  deepLink: true,
} as const;

/** Toggle decorative cropped outline section numeral ("05") in Section 05. */
export const GHOST_NUMERAL = true;

/** Toggle Japanese secondary kicker ("· その他") after Section 05 HUD label. */
export const JP_KICKER = true;

/** Tunable parameters for the Section 05 Neon Ghost Numeral ("05"). */
export const GHOST = {
  strokePx: 2,
  strokeAlpha: 0.5,
  glowPx: 24,
  bloomAlpha: 0.35,
  breathSeconds: 6,
  lightRadius: "220px",
  dimSplit: true,
} as const;

export const SHOWCASE_SECTIONS = {
  karya: { codePrefix: "EARTH", deepLinkKey: "karya" },
  lainnya: { codePrefix: "CASE", deepLinkKey: "lainnya" },
} as const;

export type ShowcaseSectionKey = keyof typeof SHOWCASE_SECTIONS;

export type ShowcaseAccent = "crimson" | "volt" | "bone";

export interface ShowcaseMedia {
  id: string;
  src: string;
  width: number;
  height: number;
  placeholder: boolean;
  focal?: string;
  alt: Localized;
}

export interface ShowcaseItem {
  slug: string;
  code: string;
  accent: ShowcaseAccent;
  cover: ShowcaseMedia;
  eyebrow: string;
  title: Localized;
  tagline: Localized;
  meta: string;
  placeholder?: boolean;
}

export type CoverflowPos = "-2" | "-1" | "0" | "1" | "2" | "out-left" | "out-right";

const KARYA_HASH_PREFIX = "#karya/";

/** Wraps an integer index cleanly into [0, count - 1]. */
export function wrapShowcaseIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

/** Advances forward by 1 with circular wrap. */
export function nextShowcaseIndex(active: number, count: number): number {
  if (count <= 1) return 0;
  return wrapShowcaseIndex(active + 1, count);
}

/** Steps backward by 1 with circular wrap. */
export function prevShowcaseIndex(active: number, count: number): number {
  if (count <= 1) return 0;
  return wrapShowcaseIndex(active - 1, count);
}

/**
 * Computes relative Coverflow slot attribute (`data-pos`) for card `index`
 * given `active` card index and collection length `n`:
 *  - `n <= 1`: `"0"`
 *  - `n === 2`: `"0"` for active, `"-1"` or `"1"` for neighbor
 *  - `n === 3 | 4`: omits `±2` (maps opposite/farther items to `out-left` / `out-right`)
 *  - `n >= 5`: full circular 5-card arc `-2 | -1 | 0 | 1 | 2` + `out-*`
 */
export function circularOffset(index: number, active: number, n: number): CoverflowPos {
  if (n <= 1) return "0";

  const idx = wrapShowcaseIndex(index, n);
  const act = wrapShowcaseIndex(active, n);

  if (n === 2) {
    if (idx === act) return "0";
    return idx > act ? "1" : "-1";
  }

  let diff = idx - act;
  if (diff > n / 2) diff -= n;
  if (diff <= -n / 2) diff += n;

  if (diff === 0) return "0";
  if (diff === 1) return "1";
  if (diff === -1) return "-1";

  if (n < 5) {
    return diff > 0 ? "out-right" : "out-left";
  }

  if (diff === 2) return "2";
  if (diff === -2) return "-2";
  return diff > 0 ? "out-right" : "out-left";
}

/** Extracts `<slug>` from `#<deepLinkKey>/<slug>` hash, or `null` when unmatched. */
export function parseShowcaseHash(hash: string, deepLinkKey = "karya"): string | null {
  const prefix = `#${deepLinkKey}/`;
  if (!hash.startsWith(prefix)) return null;
  const slug = hash.slice(prefix.length).trim();
  return slug.length > 0 ? decodeURIComponent(slug) : null;
}

/** Formats canonical `#<deepLinkKey>/<slug>` deep-link hash. */
export function formatShowcaseHash(slug: string, deepLinkKey = "karya"): string {
  return `#${deepLinkKey}/${encodeURIComponent(slug)}`;
}

/** Canonical Section 02 helper preserved for compatibility. */
export function parseKaryaHash(hash: string): string | null {
  return parseShowcaseHash(hash, "karya");
}

/** Canonical Section 02 helper preserved for compatibility. */
export function formatKaryaHash(slug: string): string {
  return formatShowcaseHash(slug, "karya");
}

export { KARYA_HASH_PREFIX };