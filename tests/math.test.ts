import { describe, expect, it } from "vitest";

import { clamp, damp, dampedWave, hashSeed, mulberry32, smoothstep, Spring } from "@/lib/math";

describe("damp", () => {
  it("converges toward the target without overshooting", () => {
    let v = 0;
    for (let i = 0; i < 300; i++) {
      v = damp(v, 1, 5, 1 / 60);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(v).toBeCloseTo(1, 4);
  });

  it("is frame-rate independent (30 Hz and 144 Hz agree after one second)", () => {
    const run = (hz: number) => {
      let v = 0;
      for (let i = 0; i < hz; i++) v = damp(v, 1, 4, 1 / hz);
      return v;
    };
    expect(run(30)).toBeCloseTo(run(144), 6);
  });
});

describe("Spring", () => {
  it("overshoots slightly, then settles on the target", () => {
    const s = new Spring(0);
    let peak = 0;
    for (let i = 0; i < 600; i++) {
      peak = Math.max(peak, s.step(1, 1 / 60));
    }
    expect(peak).toBeGreaterThan(1); // inertia
    expect(peak).toBeLessThan(1.2); // …but only slightly
    expect(s.isSettled(1)).toBe(true);
  });

  it("stays finite after a very long frame", () => {
    const s = new Spring(0);
    expect(Number.isFinite(s.step(1, 5))).toBe(true);
  });
});

describe("helpers", () => {
  it("clamp / smoothstep behave at the edges", () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(smoothstep(0, 1, -1)).toBe(0);
    expect(smoothstep(0, 1, 2)).toBe(1);
    expect(smoothstep(0, 1, 0.5)).toBeCloseTo(0.5, 6);
  });

  it("mulberry32 is deterministic and within [0,1)", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("hashSeed gives identical seeds for identical points", () => {
    expect(hashSeed(1.5, -2, 9)).toBe(hashSeed(1.5, -2, 9));
    expect(hashSeed(1.5, -2, 9)).not.toBe(hashSeed(1.5, -2, 9.01));
    const v = hashSeed(3, 4, 5);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
  });
});

describe("dampedWave", () => {
  it("returns 0 for negative or zero time", () => {
    expect(dampedWave(0)).toBe(0);
    expect(dampedWave(-1)).toBe(0);
  });

  it("oscillates with positive and negative phases", () => {
    const p1 = dampedWave(0.08, 10, 3, 2);
    const p2 = dampedWave(0.24, 10, 3, 2);
    expect(p1).toBeGreaterThan(0);
    expect(p2).toBeLessThan(0);
  });

  it("decays smoothly towards 0 over time", () => {
    const early = Math.abs(dampedWave(0.08, 10, 3, 2));
    const late = Math.abs(dampedWave(1.5, 10, 3, 2));
    expect(early).toBeGreaterThan(late);
    expect(late).toBeLessThan(0.5);
    expect(Math.abs(dampedWave(3, 10, 3, 2))).toBeLessThan(0.01);
  });
});