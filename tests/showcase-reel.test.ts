import { describe, expect, it } from "vitest";

import { clampParam, createDefaultLabParams, SHOWCASE_CHAPTER } from "@/lib/events";
import {
  createInitialReelState,
  formatTime,
  nextReelIndex,
  prevReelIndex,
  REEL,
  reelReducer,
  SCAN,
  wrapReelIndex,
} from "@/lib/showcase-reel";
import { LAB_PARAMS, type WeaveParamKey } from "@/three/config";

describe("REEL & SCAN constants", () => {
  it("exposes expected configuration flags", () => {
    expect(REEL).toEqual({
      headlineOneLine: true,
      liveChapter: true,
      ioThreshold: 0.35,
      hoverPreviewPx: 160,
      calloutStaggerMs: 120,
    });
    expect(SCAN).toEqual({
      baseAlpha: 0.38,
      periodSec: 6.5,
      sweepSec: 1.3,
      tailPx: 140,
      barPeriodPx: 16,
      pointerRadiusPx: 90,
      lockMs: 400,
    });
    expect(SHOWCASE_CHAPTER).toBe("showcase:chapter");
  });
});

describe("showcase-reel pure helpers", () => {
  it("wraps chapter indexes cleanly across bounds", () => {
    expect(wrapReelIndex(0, 3)).toBe(0);
    expect(wrapReelIndex(3, 3)).toBe(0);
    expect(wrapReelIndex(-1, 3)).toBe(2);
    expect(wrapReelIndex(1, 0)).toBe(0);
    expect(nextReelIndex(2, 3)).toBe(0);
    expect(prevReelIndex(0, 3)).toBe(2);
  });

  it("reduces GOTO, NEXT, PREV, OPEN_THEATER, CLOSE_THEATER deterministically", () => {
    let state = createInitialReelState();
    expect(state.activeIndex).toBe(0);

    // No-op when targeting current chapter
    expect(reelReducer(state, { type: "GOTO", index: 0, count: 3 })).toBe(state);

    state = reelReducer(state, { type: "NEXT", count: 3 });
    expect(state.activeIndex).toBe(1);
    expect(state.previousIndex).toBe(0);
    expect(state.transitionId).toBe(1);

    state = reelReducer(state, { type: "NEXT", count: 3 });
    expect(state.activeIndex).toBe(2);

    state = reelReducer(state, { type: "NEXT", count: 3 });
    expect(state.activeIndex).toBe(0);
    expect(state.previousIndex).toBe(2);

    state = reelReducer(state, { type: "PREV", count: 3 });
    expect(state.activeIndex).toBe(2);

    state = reelReducer(state, { type: "GOTO", index: 1, count: 3 });
    expect(state.activeIndex).toBe(1);

    state = reelReducer(state, { type: "OPEN_THEATER" });
    expect(state.theaterOpen).toBe(true);
    expect(reelReducer(state, { type: "OPEN_THEATER" })).toBe(state);

    state = reelReducer(state, { type: "CLOSE_THEATER" });
    expect(state.theaterOpen).toBe(false);
    expect(reelReducer(state, { type: "CLOSE_THEATER" })).toBe(state);
  });

  it("formats mm:ss timestamps and handles invalid/negative inputs", () => {
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(12.8)).toBe("00:12");
    expect(formatTime(75)).toBe("01:15");
    expect(formatTime(3661)).toBe("61:01");
    expect(formatTime(-5)).toBe("00:00");
    expect(formatTime(Number.NaN)).toBe("00:00");
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe("00:00");
  });
});

describe("LAB_PARAMS and clampParam", () => {
  const keys = Object.keys(LAB_PARAMS) as WeaveParamKey[];

  it("clamps values strictly within [min, max] and rejects NaN/Infinity to def", () => {
    for (const k of keys) {
      const { min, max, def } = LAB_PARAMS[k];
      expect(clampParam(k, min - 50)).toBe(min);
      expect(clampParam(k, max + 50)).toBe(max);
      expect(clampParam(k, Number.NaN)).toBe(def);
      expect(clampParam(k, Number.POSITIVE_INFINITY)).toBe(def);
      expect(clampParam(k, Number.NEGATIVE_INFINITY)).toBe(def);
      expect(clampParam(k, (min + max) / 2)).toBeCloseTo((min + max) / 2, 6);
    }
  });

  it("creates fresh default parameter objects matching LAB_PARAMS", () => {
    const defs = createDefaultLabParams();
    expect(defs.timeScale).toBe(LAB_PARAMS.timeScale.def);
    expect(defs.pointerRadius).toBe(LAB_PARAMS.pointerRadius.def);
    expect(defs.colorMix).toBe(LAB_PARAMS.colorMix.def);
    expect(defs.lineOpacity).toBe(LAB_PARAMS.lineOpacity.def);
  });
});