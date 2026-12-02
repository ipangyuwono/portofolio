import { mulberry32 } from "@/lib/math";

export interface PathFrame {
  px: number;
  py: number;
  pz: number;
  nx: number;
  ny: number;
  nz: number;
  bx: number;
  by: number;
  bz: number;
}

export interface NodeLayout {
  count: number;
  seed: number;
  innerRadius: number;
  outerRadius: number;
  cluster?: {
    center: [number, number, number];
    radius: number;
    share: number;
  };
}

export interface NodeCloud {
  positions: Float32Array;
  seeds: Float32Array;
  sizes: Float32Array;
}

/**
 * Generates points along a sampled path frame corridor, with an optional
 * Gaussian cluster near a focal node.
 */
export function generateNodes(
  sampleFrame: (u: number, out: PathFrame) => PathFrame,
  layout: NodeLayout,
): NodeCloud {
  const { count, seed, innerRadius, outerRadius, cluster } = layout;
  const rng = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const frame: PathFrame = { px: 0, py: 0, pz: 0, nx: 0, ny: 0, nz: 0, bx: 0, by: 0, bz: 0 };
  const gaussian = () => Math.sqrt(-2 * Math.log(Math.max(rng(), 1e-9))) * Math.cos(2 * Math.PI * rng());

  for (let i = 0; i < count; i++) {
    let x: number;
    let y: number;
    let z: number;

    if (cluster && rng() < cluster.share) {
      const sigma = cluster.radius * 0.45;
      x = cluster.center[0] + gaussian() * sigma;
      y = cluster.center[1] + gaussian() * sigma;
      z = cluster.center[2] + gaussian() * sigma;
    } else {
      sampleFrame(rng(), frame);
      const angle = rng() * Math.PI * 2;
      const radius = innerRadius + (outerRadius - innerRadius) * Math.pow(rng(), 0.65);
      const nx = Math.cos(angle) * radius;
      const bx = Math.sin(angle) * radius;
      x = frame.px + frame.nx * nx + frame.bx * bx;
      y = frame.py + frame.ny * nx + frame.by * bx;
      z = frame.pz + frame.nz * nx + frame.bz * bx;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    seeds[i] = rng();
    sizes[i] = 1.1 + 2.6 * Math.pow(rng(), 3);
  }

  return { positions, seeds, sizes };
}

/**
 * Connects nearby nodes within `linkDist` using a spatial hash grid,
 * capping per-node degree at `maxDegree` and sorting edges by larger endpoint
 * so lower quality tiers can slice a prefix cleanly via drawRange.
 */
export function buildEdges(positions: Float32Array, linkDist: number, maxDegree: number): Uint32Array {
  const n = positions.length / 3;
  const invCell = 1 / linkDist;
  const distSqMax = linkDist * linkDist;
  const cellKey = (cx: number, cy: number, cz: number) => cx + 512 + (cy + 512) * 1024 + (cz + 512) * 1048576;
  const grid = new Map<number, number[]>();

  for (let i = 0; i < n; i++) {
    const key = cellKey(
      Math.floor(positions[i * 3]! * invCell),
      Math.floor(positions[i * 3 + 1]! * invCell),
      Math.floor(positions[i * 3 + 2]! * invCell),
    );
    const cell = grid.get(key);
    if (cell) cell.push(i);
    else grid.set(key, [i]);
  }

  const degree = new Uint8Array(n);
  const seen = new Set<number>();
  const pairs: Array<[number, number]> = [];
  const candidates: Array<{ j: number; d: number }> = [];

  for (let i = 0; i < n; i++) {
    if (degree[i]! >= maxDegree) continue;
    const x = positions[i * 3]!;
    const y = positions[i * 3 + 1]!;
    const z = positions[i * 3 + 2]!;
    const cx = Math.floor(x * invCell);
    const cy = Math.floor(y * invCell);
    const cz = Math.floor(z * invCell);

    candidates.length = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const cell = grid.get(cellKey(cx + dx, cy + dy, cz + dz));
          if (!cell) continue;
          for (const j of cell) {
            if (j === i) continue;
            const px = positions[j * 3]! - x;
            const py = positions[j * 3 + 1]! - y;
            const pz = positions[j * 3 + 2]! - z;
            const d = px * px + py * py + pz * pz;
            if (d <= distSqMax) candidates.push({ j, d });
          }
        }
      }
    }

    candidates.sort((a, b) => a.d - b.d);
    for (const { j } of candidates) {
      if (degree[i]! >= maxDegree) break;
      if (degree[j]! >= maxDegree) continue;
      const a = Math.min(i, j);
      const b = Math.max(i, j);
      const edgeId = a * n + b;
      if (!seen.has(edgeId)) {
        seen.add(edgeId);
        degree[i]!++;
        degree[j]!++;
        pairs.push([a, b]);
      }
    }
  }

  pairs.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const out = new Uint32Array(pairs.length * 2);
  pairs.forEach(([a, b], idx) => {
    out[idx * 2] = a;
    out[idx * 2 + 1] = b;
  });
  return out;
}

/**
 * Returns the number of edges whose endpoints are strictly below `nodeCount`.
 */
export function edgeCountForNodes(edges: Uint32Array, nodeCount: number): number {
  let lo = 0;
  let hi = edges.length / 2;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (Math.max(edges[mid * 2]!, edges[mid * 2 + 1]!) < nodeCount) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
