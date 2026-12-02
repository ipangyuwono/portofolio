import { describe, expect, it } from "vitest";

import { COLORS } from "@/three/config";
import { computeDimensionHopImpulse, interpolatePalette, SECTION_PALETTES } from "@/three/palette";

describe("interpolatePalette", () => {
  it("returns base hero palette at t=0", () => {
    const pal = interpolatePalette(0);
    expect(pal.crimson).toEqual(COLORS.crimson);
    expect(pal.volt).toEqual(COLORS.volt);
    expect(pal.bone).toEqual(COLORS.bone);
  });

  it("clamps below t=0 to hero palette", () => {
    const pal = interpolatePalette(-0.5);
    expect(pal.crimson).toEqual(COLORS.crimson);
    expect(pal.volt).toEqual(COLORS.volt);
    expect(pal.bone).toEqual(COLORS.bone);
  });

  it("returns contact palette at t=1", () => {
    const pal = interpolatePalette(1);
    const contactPal = SECTION_PALETTES.find((s) => s.id === "contact")!;
    expect(pal.crimson[0]).toBeCloseTo(contactPal.crimson[0], 5);
    expect(pal.crimson[1]).toBeCloseTo(contactPal.crimson[1], 5);
    expect(pal.crimson[2]).toBeCloseTo(contactPal.crimson[2], 5);
  });

  it("clamps above t=1 to contact palette", () => {
    const pal = interpolatePalette(1.5);
    const contactPal = SECTION_PALETTES.find((s) => s.id === "contact")!;
    expect(pal.crimson[0]).toBeCloseTo(contactPal.crimson[0], 5);
  });

  it("returns exact about palette at t=0.26", () => {
    const pal = interpolatePalette(0.26);
    const aboutPal = SECTION_PALETTES.find((s) => s.id === "about")!;
    expect(pal.crimson[0]).toBeCloseTo(aboutPal.crimson[0], 5);
    expect(pal.volt[0]).toBeCloseTo(aboutPal.volt[0], 5);
    expect(pal.bone[0]).toBeCloseTo(aboutPal.bone[0], 5);
  });

  it("interpolates continuously without NaN", () => {
    for (let t = 0; t <= 1; t += 0.05) {
      const pal = interpolatePalette(t);
      expect(Number.isFinite(pal.crimson[0])).toBe(true);
      expect(Number.isFinite(pal.crimson[1])).toBe(true);
      expect(Number.isFinite(pal.crimson[2])).toBe(true);
      expect(pal.crimson[0]).toBeGreaterThanOrEqual(0);
      expect(pal.crimson[0]).toBeLessThanOrEqual(1);
    }
  });

  it("computes dimension hop impulse strictly returning to 0 at or after 360ms (<400ms constraint)", () => {
    // Before start: 0
    expect(computeDimensionHopImpulse(-10)).toBe(0);
    expect(computeDimensionHopImpulse(0)).toBeCloseTo(0, 5);

    // During impulse: positive surge
    const mid = computeDimensionHopImpulse(90);
    expect(mid).toBeGreaterThan(0.5);

    // Strictly returns 0 at 360ms and beyond (<400ms)
    expect(computeDimensionHopImpulse(360)).toBe(0);
    expect(computeDimensionHopImpulse(380)).toBe(0);
    expect(computeDimensionHopImpulse(400)).toBe(0);
    expect(computeDimensionHopImpulse(1000)).toBe(0);
  });
});