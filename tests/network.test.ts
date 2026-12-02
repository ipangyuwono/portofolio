import { describe, expect, it } from "vitest";

import { mulberry32 } from "@/lib/math";
import { buildEdges, edgeCountForNodes, generateNodes, type PathFrame } from "@/three/network";

const randomCloud = (n: number, extent: number, seed: number) => {
  const rng = mulberry32(seed);
  const p = new Float32Array(n * 3);
  for (let i = 0; i < p.length; i++) p[i] = (rng() - 0.5) * extent;
  return p;
};

/** O(n²) reference: every pair within `dist`. */
const bruteForcePairs = (p: Float32Array, dist: number) => {
  const n = p.length / 3;
  const out = new Set<string>();
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(p[i * 3]! - p[j * 3]!, p[i * 3 + 1]! - p[j * 3 + 1]!, p[i * 3 + 2]! - p[j * 3 + 2]!);
      if (d <= dist) out.add(`${i}-${j}`);
    }
  }
  return out;
};

const toSet = (edges: Uint32Array) => {
  const s = new Set<string>();
  for (let e = 0; e < edges.length; e += 2) s.add(`${edges[e]}-${edges[e + 1]}`);
  return s;
};

describe("buildEdges (spatial hash)", () => {
  it("finds exactly the same pairs as brute force when the degree cap is not binding", () => {
    const pts = randomCloud(300, 30, 7);
    const edges = buildEdges(pts, 3, 255);
    expect(toSet(edges)).toEqual(bruteForcePairs(pts, 3));
  });

  it("respects the maximum degree", () => {
    const pts = randomCloud(400, 12, 3); // dense on purpose
    const edges = buildEdges(pts, 4, 3);
    const degree = new Map<number, number>();
    for (const v of edges) degree.set(v, (degree.get(v) ?? 0) + 1);
    for (const d of degree.values()) expect(d).toBeLessThanOrEqual(3);
  });

  it("never emits duplicates or self-loops, and is deterministic", () => {
    const pts = randomCloud(500, 20, 11);
    const a = buildEdges(pts, 3, 4);
    const b = buildEdges(pts, 3, 4);
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(toSet(a).size).toBe(a.length / 2);
    for (let e = 0; e < a.length; e += 2) expect(a[e]).toBeLessThan(a[e + 1]!);
  });

  it("scales near-linearly — 6000 nodes finish well under a second", () => {
    const pts = randomCloud(6000, 140, 5);
    const t0 = performance.now();
    const edges = buildEdges(pts, 3.4, 3);
    expect(performance.now() - t0).toBeLessThan(1000);
    expect(edges.length).toBeGreaterThan(0);
  });
});

describe("prefix property (quality tiers)", () => {
  const pts = randomCloud(2400, 60, 21);
  const edges = buildEdges(pts, 3.4, 3);

  it("sorts edges by their larger endpoint", () => {
    let prev = 0;
    for (let e = 0; e < edges.length; e += 2) {
      const hi = Math.max(edges[e]!, edges[e + 1]!);
      expect(hi).toBeGreaterThanOrEqual(prev);
      prev = hi;
    }
  });

  it.each([800, 1500, 2400])("the first edgeCountForNodes(%i) edges only touch nodes below that count", (k) => {
    const count = edgeCountForNodes(edges, k);
    for (let e = 0; e < count * 2; e++) expect(edges[e]).toBeLessThan(k);
    // …and the next edge (if any) really does reach beyond k.
    if (count < edges.length / 2) {
      expect(Math.max(edges[count * 2]!, edges[count * 2 + 1]!)).toBeGreaterThanOrEqual(k);
    }
  });

  it("is monotonic in the node count", () => {
    expect(edgeCountForNodes(edges, 0)).toBe(0);
    expect(edgeCountForNodes(edges, 800)).toBeLessThanOrEqual(edgeCountForNodes(edges, 1500));
    expect(edgeCountForNodes(edges, 1500)).toBeLessThanOrEqual(edgeCountForNodes(edges, 2400));
    expect(edgeCountForNodes(edges, 2400)).toBe(edges.length / 2);
  });
});

describe("generateNodes", () => {
  // A straight corridor along -Z with an orthonormal frame.
  const frameAt = (u: number, out: PathFrame): PathFrame =>
    Object.assign(out, { px: 0, py: 0, pz: -100 * u, nx: 1, ny: 0, nz: 0, bx: 0, by: 1, bz: 0 });
  const layout = { count: 1000, seed: 9, innerRadius: 2.5, outerRadius: 14 };

  it("emits positions inside the corridor radii with valid seeds and sizes", () => {
    const cloud = generateNodes(frameAt, layout);
    expect(cloud.positions.length).toBe(layout.count * 3);
    expect(cloud.seeds.length).toBe(layout.count);
    expect(cloud.sizes.length).toBe(layout.count);
    for (let i = 0; i < layout.count; i++) {
      const r = Math.hypot(cloud.positions[i * 3]!, cloud.positions[i * 3 + 1]!);
      expect(r).toBeGreaterThanOrEqual(layout.innerRadius - 1e-4);
      expect(r).toBeLessThanOrEqual(layout.outerRadius + 1e-4);
      expect(cloud.seeds[i]).toBeGreaterThanOrEqual(0);
      expect(cloud.seeds[i]).toBeLessThan(1);
      expect(cloud.sizes[i]).toBeGreaterThan(0);
    }
  });

  it("is deterministic per seed and supports a Gaussian focal cluster", () => {
    const a = generateNodes(frameAt, layout);
    const b = generateNodes(frameAt, layout);
    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));

    const clustered = generateNodes(frameAt, {
      ...layout,
      cluster: { center: [0, 0, -50], radius: 3, share: 0.25 },
    });
    let nearCenter = 0;
    for (let i = 0; i < layout.count; i++) {
      const dx = clustered.positions[i * 3]!;
      const dy = clustered.positions[i * 3 + 1]!;
      const dz = clustered.positions[i * 3 + 2]! + 50;
      if (Math.hypot(dx, dy, dz) < 5) nearCenter++;
    }
    expect(nearCenter).toBeGreaterThan(150);
  });
});