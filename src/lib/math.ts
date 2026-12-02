export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Frame-rate independent exponential damping.
 * `lambda` is the responsiveness (≈3 floaty … ≈12 snappy); the result is identical
 * whether it is stepped at 30, 60 or 144 Hz.
 */
export const damp = (current: number, target: number, lambda: number, dt: number): number =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

/** Small, fast, seedable PRNG — gives the same node layout on every visit. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic 0..1 hash of a 3D point — equal coordinates always yield an equal seed. */
export function hashSeed(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Slightly under-damped spring (ζ ≈ 0.63): overshoots a few percent then settles.
 * Used for the pointer "stress" so the web has inertia and returns to stability.
 */
export class Spring {
  value: number;
  velocity = 0;

  constructor(
    initial = 0,
    private readonly stiffness = 40,
    private readonly damping = 8,
  ) {
    this.value = initial;
  }

  step(target: number, dt: number): number {
    // Sub-step so a long frame (tab refocus, GC pause) cannot blow the integrator up.
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const accel = this.stiffness * (target - this.value) - this.damping * this.velocity;
      this.velocity += accel * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }

  isSettled(target: number, eps = 1e-3): boolean {
    return Math.abs(target - this.value) < eps && Math.abs(this.velocity) < eps;
  }
}

/**
 * Harmonic damped sine wave for tensile web-strand vibrations and recoil oscillations.
 * Returns displacement value that decays exponentially over time.
 */
export function dampedWave(
  tSec: number,
  amplitude = 12,
  freqHz = 3,
  decay = 3.2,
): number {
  if (tSec <= 0) return 0;
  return amplitude * Math.sin(2 * Math.PI * freqHz * tSec) * Math.exp(-decay * tSec);
}