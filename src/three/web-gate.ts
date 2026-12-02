import { mulberry32 } from "@/lib/math";

export interface GateOptions {
  spokes: number;
  rings: number;
  radius: number;
  /** Radius of the empty hub in the middle. */
  hub: number;
  /** 0..~0.15 — how far ring strands bow inward between spokes (catenary feel). */
  sag: number;
  seed: number;
  /** Sub-segments per ring span; more = smoother sag. */
  spanSegments?: number;
}

/**
 * Builds a hand-spun spider-web disc in the XY plane (z = 0) as a flat list of
 * segment endpoints: [x0,y0,z0, x1,y1,z1, …]. Spokes and rings share their vertices
 * exactly, so the strands stay attached when the shader sways them.
 */
export function buildWebGate(opts: GateOptions): Float32Array {
  const { spokes, rings, radius, hub, sag, seed } = opts;
  const span = opts.spanSegments ?? 3;
  const rng = mulberry32(seed);

  // Slightly irregular spoke angles and ring radii so it reads as organic, not a chart.
  const angles = Array.from({ length: spokes }, (_, j) => ((j + (rng() - 0.5) * 0.24) / spokes) * Math.PI * 2);
  const ringRadius = (k: number) => hub + (radius - hub) * Math.pow(k / rings, 1.3);

  // pts[k][j]: vertex of ring k on spoke j (k = 0 is the hub).
  const pts: Array<Array<[number, number]>> = [];
  for (let k = 0; k <= rings; k++) {
    const row: Array<[number, number]> = [];
    for (let j = 0; j < spokes; j++) {
      const r = ringRadius(k) * (k === 0 ? 1 : 1 + (rng() - 0.5) * 0.08);
      row.push([Math.cos(angles[j]!) * r, Math.sin(angles[j]!) * r]);
    }
    pts.push(row);
  }

  const out: number[] = [];
  const push = (a: [number, number], b: [number, number]) => out.push(a[0], a[1], 0, b[0], b[1], 0);

  // Radial strands: hub → ring 1 → … → ring N.
  for (let j = 0; j < spokes; j++) {
    for (let k = 0; k < rings; k++) push(pts[k]![j]!, pts[k + 1]![j]!);
  }

  // Ring strands: each span between neighbouring spokes sags toward the centre.
  for (let k = 1; k <= rings; k++) {
    for (let j = 0; j < spokes; j++) {
      const a = pts[k]![j]!;
      const b = pts[k]![(j + 1) % spokes]!;
      let prev: [number, number] = a;
      for (let s = 1; s <= span; s++) {
        const u = s / span;
        const pull = 1 - sag * Math.sin(Math.PI * u);
        const next: [number, number] = s === span ? b : [(a[0] + (b[0] - a[0]) * u) * pull, (a[1] + (b[1] - a[1]) * u) * pull];
        push(prev, next);
        prev = next;
      }
    }
  }

  return new Float32Array(out);
}

/** Expected number of segments for a set of options (used by tests and buffer sizing). */
export function gateSegmentCount(o: Pick<GateOptions, "spokes" | "rings" | "spanSegments">): number {
  const span = o.spanSegments ?? 3;
  return o.spokes * o.rings * (1 + span);
}