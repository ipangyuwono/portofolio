import { describe, expect, it } from "vitest";

import { work } from "@/content/site";
import { computeDaysSince, DRIFT, driftLayout, type SafeRectPercent } from "@/lib/drift-layout";
import { SHOWCASE_VARIANT } from "@/lib/showcase-nav";

describe("DRIFT configuration & strategy default", () => {
  it("matches exact DRIFT constants", () => {
    expect(DRIFT).toEqual({
      maxCards: { desktop: 12, mobile: 6 },
      parallaxPx: 28,
      scrollPx: 60,
      hoverScale: 1.08,
      tiltDeg: 6,
      sparks: { desktop: 20, mobile: 10 },
    });
  });

  it("defaults SHOWCASE_VARIANT to drift while supporting coverflow", () => {
    expect(SHOWCASE_VARIANT).toBe("drift");
  });

  it("leaves optional careerStartYear and startDate undefined until owner supplies them", () => {
    expect(work.careerStartYear).toBeUndefined();
    expect(work.startDate).toBeUndefined();
  });

  it("computes days safely only when given valid ISO YYYY-MM-DD date", () => {
    expect(computeDaysSince(undefined)).toBeNull();
    expect(computeDaysSince("invalid")).toBeNull();
    expect(computeDaysSince("2026-11-21", new Date("2026-12-01T00:00:00Z"))).toBe(10);
  });
});

describe("driftLayout deterministic orbit solver", () => {
  const LANDSCAPE_SAFE: SafeRectPercent = { left: 28, top: 28, right: 72, bottom: 72 };
  const PORTRAIT_SAFE: SafeRectPercent = { left: 8, top: 34, right: 92, bottom: 66 };
  const ASPECTS = [1.78, 1.33, 0.46] as const;
  const COUNTS = [1, 3, 8, 14] as const;

  it("returns empty list when n <= 0", () => {
    expect(driftLayout(0, { aspect: 1.78, safeRect: LANDSCAPE_SAFE, seed: 42 })).toEqual([]);
  });

  it("is 100% deterministic for identical inputs and seed", () => {
    const first = driftLayout(8, { aspect: 1.78, safeRect: LANDSCAPE_SAFE, seed: 2077 });
    const second = driftLayout(8, { aspect: 1.78, safeRect: LANDSCAPE_SAFE, seed: 2077 });
    expect(first).toEqual(second);
  });

  for (const aspect of ASPECTS) {
    for (const n of COUNTS) {
      it(`keeps slot invariants for aspect=${aspect}, n=${n}`, () => {
        const safeRect = aspect < 0.8 ? PORTRAIT_SAFE : LANDSCAPE_SAFE;
        const slots = driftLayout(n, { aspect, safeRect, seed: 2077 });

        expect(slots).toHaveLength(n);

        const seenOrders = new Set<number>();
        for (const s of slots) {
          expect(s.depth).toBeGreaterThanOrEqual(1);
          expect(s.depth).toBeLessThanOrEqual(5);
          expect(Number.isInteger(s.depth)).toBe(true);
          expect(s.rot).toBeGreaterThanOrEqual(-6);
          expect(s.rot).toBeLessThanOrEqual(6);
          expect(s.x).toBeGreaterThan(0);
          expect(s.x).toBeLessThan(100);
          expect(s.y).toBeGreaterThan(0);
          expect(s.y).toBeLessThan(100);
          seenOrders.add(s.order);

          const insideSafe =
            s.x > safeRect.left &&
            s.x < safeRect.right &&
            s.y > safeRect.top &&
            s.y < safeRect.bottom;
          expect(insideSafe).toBe(false);
        }

        expect(seenOrders.size).toBe(n);

        for (let i = 0; i < slots.length; i++) {
          for (let j = i + 1; j < slots.length; j++) {
            const a = slots[i]!;
            const b = slots[j]!;
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            expect(dist).toBeGreaterThanOrEqual(5.5);
          }
        }
      });
    }
  }
});