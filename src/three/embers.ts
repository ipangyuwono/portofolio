import { mulberry32 } from "@/lib/math";

import type { PathFrame } from "./network";

export interface EmbersData {
  positions: Float32Array;
  seeds: Float32Array;
  sizes: Float32Array;
  colors: Float32Array;
}

/**
 * Generates floating digital ember motes distributed in a toroidal cloud around the CatmullRom route.
 * Emits buffer arrays ready for Direct BufferAttribute uploads.
 */
export function generateEmbers(
  count: number,
  sampleFrame: (u: number, out: PathFrame) => PathFrame,
  seed = 7733
): EmbersData {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count);
  const rng = mulberry32(seed);
  const tmpF: PathFrame = { px: 0, py: 0, pz: 0, nx: 0, ny: 0, nz: 0, bx: 0, by: 0, bz: 0 };

  for (let i = 0; i < count; i++) {
    const u = rng() * 1.14;
    sampleFrame(Math.min(u, 1.0), tmpF);
    const angle = rng() * Math.PI * 2;
    const radius = 1.6 + rng() * 9.2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    positions[i * 3] = tmpF.px + (tmpF.nx * cosA + tmpF.bx * sinA) * radius;
    positions[i * 3 + 1] = tmpF.py + (tmpF.ny * cosA + tmpF.by * sinA) * radius;
    positions[i * 3 + 2] = tmpF.pz + (tmpF.nz * cosA + tmpF.bz * sinA) * radius;
    seeds[i] = rng();
    sizes[i] = 1.8 + rng() * 2.2;
    const roll = rng();
    // 60% crimson (0), 25% volt (1), 15% bone-white (2)
    colors[i] = roll < 0.6 ? 0 : roll < 0.85 ? 1 : 2;
  }

  return { positions, seeds, sizes, colors };
}
