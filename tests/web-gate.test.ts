import { describe, expect, it } from "vitest";

import { buildWebGate, gateSegmentCount } from "@/three/web-gate";

const opts = { spokes: 14, rings: 7, radius: 9, hub: 0.6, sag: 0.09, seed: 11 };

describe("buildWebGate", () => {
  const data = buildWebGate(opts);

  it("emits the expected number of segments (2 vertices × 3 floats each)", () => {
    expect(data.length).toBe(gateSegmentCount(opts) * 2 * 3);
  });

  it("stays inside the gate radius and in the z = 0 plane", () => {
    for (let i = 0; i < data.length; i += 3) {
      expect(Number.isFinite(data[i]! + data[i + 1]! + data[i + 2]!)).toBe(true);
      expect(data[i + 2]).toBe(0);
      expect(Math.hypot(data[i]!, data[i + 1]!)).toBeLessThanOrEqual(opts.radius * 1.05);
    }
  });

  it("is deterministic per seed and differs between seeds", () => {
    expect(Array.from(buildWebGate(opts))).toEqual(Array.from(data));
    expect(Array.from(buildWebGate({ ...opts, seed: 12 }))).not.toEqual(Array.from(data));
  });

  it("keeps strands attached: every vertex outside the hub is shared by at least two segments", () => {
    const count = new Map<string, { n: number; r: number }>();
    for (let i = 0; i < data.length; i += 3) {
      const key = `${data[i]},${data[i + 1]}`;
      const entry = count.get(key) ?? { n: 0, r: Math.hypot(data[i]!, data[i + 1]!) };
      entry.n++;
      count.set(key, entry);
    }
    // Spokes deliberately end at the empty hub (radius = hub), so those tips are the only free ends.
    for (const { n, r } of count.values()) {
      if (Math.abs(r - opts.hub) < 1e-4) expect(n).toBe(1);
      else expect(n).toBeGreaterThanOrEqual(2);
    }
  });
});