import { describe, expect, it } from "vitest";

import { generateEmbers } from "@/three/embers";
import type { PathFrame } from "@/three/network";

describe("generateEmbers", () => {
  const dummySample = (u: number, out: PathFrame): PathFrame => {
    out.px = u * 100;
    out.py = 20;
    out.pz = 10;
    out.nx = 0;
    out.ny = 1;
    out.nz = 0;
    out.bx = 1;
    out.by = 0;
    out.bz = 0;
    return out;
  };

  it("allocates Float32Arrays of exact matching lengths", () => {
    const count = 120;
    const { positions, seeds, sizes, colors } = generateEmbers(count, dummySample);
    expect(positions.length).toBe(count * 3);
    expect(seeds.length).toBe(count);
    expect(sizes.length).toBe(count);
    expect(colors.length).toBe(count);
  });

  it("produces finite coordinates within the expected spatial tube radius", () => {
    const count = 80;
    const { positions } = generateEmbers(count, dummySample);
    for (let i = 0; i < count; i++) {
      const x = positions[i * 3]!;
      const y = positions[i * 3 + 1]!;
      const z = positions[i * 3 + 2]!;
      expect(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)).toBe(true);
      // Since dummySample has ny=1 and bx=1, displacement in (nx, ny, nz) and (bx, by, bz)
      // should be bounded by the outer radius ~ (1.6 + 9.2 = 10.8)
      const dy = y - 20;
      const dxOffset = x % 100; // rough check
      expect(Math.abs(dy)).toBeLessThanOrEqual(12);
    }
  });

  it("seeds and sizes stay within intended aesthetic ranges", () => {
    const count = 50;
    const { seeds, sizes, colors } = generateEmbers(count, dummySample);
    for (let i = 0; i < count; i++) {
      expect(seeds[i]).toBeGreaterThanOrEqual(0);
      expect(seeds[i]).toBeLessThanOrEqual(1);

      expect(sizes[i]).toBeGreaterThanOrEqual(1.8);
      expect(sizes[i]).toBeLessThanOrEqual(4.1);

      expect([0, 1, 2]).toContain(colors[i]);
    }
  });

  it("is deterministic when provided the same seed", () => {
    const a = generateEmbers(40, dummySample, 1234);
    const b = generateEmbers(40, dummySample, 1234);
    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));
    expect(Array.from(a.seeds)).toEqual(Array.from(b.seeds));
    expect(Array.from(a.colors)).toEqual(Array.from(b.colors));
  });

  it("varies across different seeds", () => {
    const a = generateEmbers(40, dummySample, 1111);
    const b = generateEmbers(40, dummySample, 2222);
    expect(Array.from(a.positions)).not.toEqual(Array.from(b.positions));
  });
});
