import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { LOCALES, others, work } from "@/content/site";
import { toProjectShowcaseItem, toShowcaseItem } from "@/lib/showcase-adapters";
import {
  circularOffset,
  formatKaryaHash,
  formatShowcaseHash,
  GHOST_NUMERAL,
  nextShowcaseIndex,
  parseKaryaHash,
  parseShowcaseHash,
  prevShowcaseIndex,
  SHOWCASE,
  SHOWCASE_SECTIONS,
  wrapShowcaseIndex,
} from "@/lib/showcase-nav";

describe("SHOWCASE configuration constants", () => {
  it("matches baseline specification values", () => {
    expect(SHOWCASE).toEqual({
      floatPx: 6,
      tiltDeg: 8,
      dragPx: 48,
      perspective: 1400,
      deepLink: true,
    });
  });
});

describe("circularOffset and coverflow navigation math", () => {
  it("handles n = 1 (single static item)", () => {
    expect(circularOffset(0, 0, 1)).toBe("0");
    expect(nextShowcaseIndex(0, 1)).toBe(0);
    expect(prevShowcaseIndex(0, 1)).toBe(0);
  });

  it("handles n = 2 (static pair without ±2 or wrap jumps)", () => {
    expect(circularOffset(0, 0, 2)).toBe("0");
    expect(circularOffset(1, 0, 2)).toBe("1");
    expect(circularOffset(0, 1, 2)).toBe("-1");
    expect(circularOffset(1, 1, 2)).toBe("0");
  });

  it("handles n = 3 without ±2", () => {
    const positions = [0, 1, 2].map((i) => circularOffset(i, 0, 3));
    expect(positions).toEqual(["0", "1", "-1"]);

    const wrapped = [0, 1, 2].map((i) => circularOffset(i, 2, 3));
    expect(wrapped).toEqual(["1", "-1", "0"]);
  });

  it("handles n = 4 without ±2 (hidden out-right for opposite card)", () => {
    const positions = [0, 1, 2, 3].map((i) => circularOffset(i, 0, 4));
    expect(positions).toEqual(["0", "1", "out-right", "-1"]);
    expect(positions).not.toContain("2");
    expect(positions).not.toContain("-2");
  });

  it("handles n = 5 full infinite 5-card coverflow", () => {
    const atZero = [0, 1, 2, 3, 4].map((i) => circularOffset(i, 0, 5));
    expect(atZero).toEqual(["0", "1", "2", "-2", "-1"]);

    const atLast = [0, 1, 2, 3, 4].map((i) => circularOffset(i, 4, 5));
    expect(atLast).toEqual(["1", "2", "-2", "-1", "0"]);
  });

  it("handles n = 8 large collection with out-left / out-right hiding", () => {
    const atZero = Array.from({ length: 8 }, (_, i) => circularOffset(i, 0, 8));
    expect(atZero).toEqual(["0", "1", "2", "out-right", "out-right", "out-left", "-2", "-1"]);

    const atSeven = Array.from({ length: 8 }, (_, i) => circularOffset(i, 7, 8));
    expect(atSeven).toEqual(["1", "2", "out-right", "out-right", "out-left", "-2", "-1", "0"]);
  });

  it("wraps next/prev and arbitrary indices cleanly", () => {
    expect(wrapShowcaseIndex(-1, 4)).toBe(3);
    expect(wrapShowcaseIndex(4, 4)).toBe(0);
    expect(nextShowcaseIndex(3, 4)).toBe(0);
    expect(prevShowcaseIndex(0, 4)).toBe(3);
  });

  it("parses and formats #karya/<slug> deep links", () => {
    const h = formatKaryaHash("delivery-note-kayaba");
    expect(h).toBe("#karya/delivery-note-kayaba");
    expect(parseKaryaHash(h)).toBe("delivery-note-kayaba");
    expect(parseKaryaHash("#other/123")).toBeNull();
    expect(parseKaryaHash("#karya/")).toBeNull();
  });
});

describe("work project dataset & assets integrity", () => {
  const publicDir = path.resolve(process.cwd(), "public");

  it("keeps volt accent rare (<= 1 out of 4 projects)", () => {
    const voltCount = work.projects.filter((p) => p.accent === "volt").length;
    expect(voltCount).toBeLessThanOrEqual(1);
    for (const p of work.projects) {
      expect(["crimson", "volt", "bone"]).toContain(p.accent);
      expect(p.code).toMatch(/^EARTH-\d{2}$/);
    }
  });

  it("has valid cover and 2-4 screenshots on disk with valid SVGs and 3-locale copy", () => {
    for (const p of work.projects) {
      expect(p.screenshots.length).toBeGreaterThanOrEqual(2);
      expect(p.screenshots.length).toBeLessThanOrEqual(4);

      const mediaItems = [p.cover, ...p.screenshots];
      for (const m of mediaItems) {
        for (const loc of LOCALES) {
          expect(m.alt[loc].trim().length).toBeGreaterThan(0);
        }
        const rel = m.src.replace(/^\//, "");
        const full = path.join(publicDir, rel);
        expect(fs.existsSync(full), `Missing file: ${m.src}`).toBe(true);
        if (m.src.endsWith(".svg")) {
          const xml = fs.readFileSync(full, "utf8");
          expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;)/);
          expect(xml).not.toMatch(/\sstyle\s*=/i);
        }
      }
    }
  });
});

describe("discipline ShowcaseItem adapter & SHOWCASE_SECTIONS", () => {
  const publicDir = path.resolve(process.cwd(), "public");

  it("defines canonical section deep-link and prefix map", () => {
    expect(SHOWCASE_SECTIONS).toEqual({
      karya: { codePrefix: "EARTH", deepLinkKey: "karya" },
      lainnya: { codePrefix: "CASE", deepLinkKey: "lainnya" },
    });
    const hash = formatShowcaseHash("trading", SHOWCASE_SECTIONS.lainnya.deepLinkKey);
    expect(hash).toBe("#lainnya/trading");
    expect(parseShowcaseHash(hash, "lainnya")).toBe("trading");
  });

  it("adapts all 4 disciplines to CASE-01..04 with frame counts, rare volt, and 3-locale copy", () => {
    const items = others.slides.map((d, i) => toShowcaseItem(d, i));
    expect(items).toHaveLength(4);

    const voltCount = items.filter((item) => item.accent === "volt").length;
    expect(voltCount).toBeLessThanOrEqual(1);

    items.forEach((item, idx) => {
      const disc = others.slides[idx]!;
      expect(item.code).toBe(`CASE-0${idx + 1}`);
      expect(item.eyebrow).toBe(disc.category);
      expect(item.meta).toBe(`${disc.media.length} FRAMES`);
      for (const loc of LOCALES) {
        expect(item.title[loc].trim().length).toBeGreaterThan(0);
        expect(item.tagline[loc].trim().length).toBeGreaterThan(0);
        expect(item.cover.alt[loc].trim().length).toBeGreaterThan(0);
      }
    });

    // Empty-media discipline fallback uses valid static SVG placeholder
    const emptyDisc = { ...others.slides[0]!, media: [] };
    const fallbackItem = toShowcaseItem(emptyDisc, 0);
    expect(fallbackItem.cover.src).toBe("/archive/placeholder.svg");
    expect(fallbackItem.meta).toBe("0 FRAMES");
    expect(fs.existsSync(path.join(publicDir, "archive/placeholder.svg"))).toBe(true);

    // Project adapter keeps EARTH prefix cleanly
    const pItem = toProjectShowcaseItem(work.projects[0]!, 0);
    expect(pItem.code).toBe("EARTH-01");
  });

  it("exposes GHOST_NUMERAL flag and valid shortLabel across all locales for scrubber/marquee", () => {
    expect(GHOST_NUMERAL).toBe(true);
    const archiveCount = others.slides.length;
    const frameCount = others.slides.reduce((acc, s) => acc + s.media.length, 0);
    expect(archiveCount).toBe(4);
    expect(frameCount).toBe(12);

    for (const disc of others.slides) {
      for (const loc of LOCALES) {
        expect(disc.shortLabel[loc].trim().length).toBeGreaterThan(0);
        expect(disc.shortLabel[loc].length).toBeLessThanOrEqual(16);
      }
    }
  });
});