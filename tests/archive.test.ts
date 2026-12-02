import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { LOCALES, others } from "@/content/site";
import {
  ARCHIVE,
  archivePlayerReducer,
  createInitialArchiveState,
  wrapArchiveIndex,
} from "@/lib/archive-player";

describe("ARCHIVE constants", () => {
  it("matches exact baseline knobs", () => {
    expect(ARCHIVE).toEqual({
      autoplayMs: 5000,
      cell: 16,
      spotRadius: 180,
      dim: 0.78,
      swipePx: 40,
    });
  });
});

describe("archivePlayerReducer", () => {
  it("wraps wrapArchiveIndex properly across bounds", () => {
    expect(wrapArchiveIndex(0, 3)).toBe(0);
    expect(wrapArchiveIndex(3, 3)).toBe(0);
    expect(wrapArchiveIndex(-1, 3)).toBe(2);
    expect(wrapArchiveIndex(-4, 3)).toBe(2);
    expect(wrapArchiveIndex(2, 0)).toBe(0);
  });

  it("advances NEXT and wraps smoothly back to 0", () => {
    let s = createInitialArchiveState("trading", 3);
    expect(s.index).toBe(0);
    expect(s.previousRef).toBeNull();

    s = archivePlayerReducer(s, { type: "NEXT" });
    expect(s.index).toBe(1);
    expect(s.previousRef).toEqual({ collectionKey: "trading", index: 0 });
    expect(s.direction).toBe("next");
    expect(s.transitionId).toBe(1);

    s = archivePlayerReducer(s, { type: "NEXT" });
    expect(s.index).toBe(2);

    s = archivePlayerReducer(s, { type: "NEXT" });
    expect(s.index).toBe(0);
    expect(s.previousRef).toEqual({ collectionKey: "trading", index: 2 });
    expect(s.transitionId).toBe(3);
  });

  it("moves PREV and wraps from 0 to count - 1", () => {
    let s = createInitialArchiveState("japanese", 4);
    s = archivePlayerReducer(s, { type: "PREV" });
    expect(s.index).toBe(3);
    expect(s.previousRef).toEqual({ collectionKey: "japanese", index: 0 });
    expect(s.direction).toBe("prev");

    s = archivePlayerReducer(s, { type: "PREV" });
    expect(s.index).toBe(2);
  });

  it("ignores NEXT/PREV when collection has <= 1 frame", () => {
    const one = createInitialArchiveState("solo", 1);
    expect(archivePlayerReducer(one, { type: "NEXT" })).toBe(one);
    expect(archivePlayerReducer(one, { type: "PREV" })).toBe(one);

    const empty = createInitialArchiveState("empty", 0);
    expect(archivePlayerReducer(empty, { type: "NEXT" })).toBe(empty);
  });

  it("supports GOTO and skips redundant no-op GOTO on current frame", () => {
    let s = createInitialArchiveState("physics_lab", 3);
    expect(archivePlayerReducer(s, { type: "GOTO", index: 0 })).toBe(s);

    s = archivePlayerReducer(s, { type: "GOTO", index: 2 });
    expect(s.index).toBe(2);
    expect(s.direction).toBe("next");
    expect(s.previousRef).toEqual({ collectionKey: "physics_lab", index: 0 });

    s = archivePlayerReducer(s, { type: "GOTO", index: 1 });
    expect(s.index).toBe(1);
    expect(s.direction).toBe("prev");
  });

  it("toggles and sets explicit pause state without resetting frame position", () => {
    let s = createInitialArchiveState("trading", 3);
    s = archivePlayerReducer(s, { type: "NEXT" });
    s = archivePlayerReducer(s, { type: "TOGGLE_PAUSE" });
    expect(s.paused).toBe(true);
    expect(s.index).toBe(1);

    s = archivePlayerReducer(s, { type: "TOGGLE_PAUSE", paused: false });
    expect(s.paused).toBe(false);
  });

  it("resets to frame 1 on collection switch while keeping outgoing ref for transition", () => {
    let s = createInitialArchiveState("trading", 3);
    s = archivePlayerReducer(s, { type: "GOTO", index: 2 });
    const prevTransition = s.transitionId;

    s = archivePlayerReducer(s, { type: "RESET", collectionKey: "japanese", count: 3 });
    expect(s.collectionKey).toBe("japanese");
    expect(s.index).toBe(0);
    expect(s.previousRef).toEqual({ collectionKey: "trading", index: 2 });
    expect(s.transitionId).toBe(prevTransition + 1);
  });
});

describe("archive media dataset validation", () => {
  const publicDir = path.resolve(process.cwd(), "public");

  it("ensures every media item has localized alt, caption, and place across all 3 locales plus existing files on disk", () => {
    for (const disc of others.slides) {
      for (const m of disc.media) {
        expect(m.width).toBeLessThanOrEqual(1600);
        expect(m.thumbWidth).toBeLessThanOrEqual(320);
        expect(["center", "top", "bottom", "left", "right"]).toContain(m.focal);
        expect(m.year.trim().length).toBeGreaterThan(0);

        for (const loc of LOCALES) {
          expect(m.alt[loc].trim().length).toBeGreaterThan(0);
          expect(m.caption[loc].trim().length).toBeGreaterThan(0);
          expect(m.place[loc].trim().length).toBeGreaterThan(0);
        }

        const relSrc = m.src.replace(/^\//, "");
        const relThumb = m.thumb.replace(/^\//, "");
        const fullSrc = path.join(publicDir, relSrc);
        const fullThumb = path.join(publicDir, relThumb);
        expect(fs.existsSync(fullSrc), `Missing src: ${m.src}`).toBe(true);
        expect(fs.existsSync(fullThumb), `Missing thumb: ${m.thumb}`).toBe(true);
        if (m.src.endsWith(".svg")) {
          const svgBody = fs.readFileSync(fullSrc, "utf8");
          expect(svgBody).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;)/);
          expect(svgBody).not.toMatch(/\sstyle\s*=/i);
        }
      }
    }
  });

  it("keeps trading viewer captions strictly process-focused without PnL/profit claims", () => {
    const trading = others.slides.find((d) => d.id === "trading")!;
    for (const m of trading.media) {
      for (const loc of LOCALES) {
        expect(m.caption[loc]).not.toMatch(/\$|\bUSD\b|\bRp\b|profit|pnl|saldo|win\s*rate|\d+%/i);
      }
    }
  });
});