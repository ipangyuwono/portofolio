import { COLORS } from "./config";

export interface SectionPalette {
  id: string;
  t: number;
  crimson: readonly [number, number, number];
  volt: readonly [number, number, number];
  bone: readonly [number, number, number];
}

const rgb = (hex: number): [number, number, number] => [
  ((hex >> 16) & 255) / 255,
  ((hex >> 8) & 255) / 255,
  (hex & 255) / 255,
];

export const SECTION_PALETTES: readonly SectionPalette[] = [
  {
    id: "hero",
    t: 0,
    crimson: COLORS.crimson,
    volt: COLORS.volt,
    bone: COLORS.bone,
  },
  {
    id: "about",
    t: 0.26,
    crimson: rgb(0xeb1e4b),
    volt: rgb(0x2f6bf0),
    bone: rgb(0xe8eaf0),
  },
  {
    id: "work",
    t: 0.5,
    crimson: rgb(0xff1a40),
    volt: rgb(0x1da1f2),
    bone: rgb(0xf5eee6),
  },
  {
    id: "showcase",
    t: 0.74,
    crimson: rgb(0xd61537),
    volt: rgb(0x4f75ff),
    bone: rgb(0xedf2f7),
  },
  {
    id: "lab",
    t: 0.87,
    crimson: rgb(0xe11d3f),
    volt: rgb(0x4a82ff),
    bone: rgb(0xf0ede6),
  },
  {
    id: "contact",
    t: 1.0,
    crimson: rgb(0xf41947),
    volt: rgb(0x3b82f6),
    bone: rgb(0xf2efea),
  },
];

/**
 * Interpolates section color palettes along the CatmullRom path parameter t.
 * Uses smoothstep Hermite interpolation for seamless dimensional transitions.
 */
export function interpolatePalette(
  t: number,
  palettes: readonly SectionPalette[] = SECTION_PALETTES,
): {
  crimson: [number, number, number];
  volt: [number, number, number];
  bone: [number, number, number];
} {
  if (palettes.length === 0) {
    return {
      crimson: [...COLORS.crimson],
      volt: [...COLORS.volt],
      bone: [...COLORS.bone],
    };
  }
  if (palettes.length === 1 || t <= palettes[0]!.t) {
    const p = palettes[0]!;
    return {
      crimson: [p.crimson[0], p.crimson[1], p.crimson[2]],
      volt: [p.volt[0], p.volt[1], p.volt[2]],
      bone: [p.bone[0], p.bone[1], p.bone[2]],
    };
  }
  const last = palettes[palettes.length - 1]!;
  if (t >= last.t) {
    return {
      crimson: [last.crimson[0], last.crimson[1], last.crimson[2]],
      volt: [last.volt[0], last.volt[1], last.volt[2]],
      bone: [last.bone[0], last.bone[1], last.bone[2]],
    };
  }

  let i = 0;
  while (i < palettes.length - 1 && palettes[i + 1]!.t < t) {
    i++;
  }
  const p0 = palettes[i]!;
  const p1 = palettes[i + 1]!;
  const span = p1.t - p0.t;
  const factor = span > 0 ? (t - p0.t) / span : 0;
  const k = factor * factor * (3 - 2 * factor);

  const lerp3 = (
    a: readonly [number, number, number],
    b: readonly [number, number, number],
  ): [number, number, number] => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];

  return {
    crimson: lerp3(p0.crimson, p1.crimson),
    volt: lerp3(p0.volt, p1.volt),
    bone: lerp3(p0.bone, p1.bone),
  };
}

/**
 * Computes elastic gate hop impulse for FOV surge and chromatic offset.
 * Strictly guarantees return to 0 within maxDurationMs (<400ms requirement).
 */
export function computeDimensionHopImpulse(elapsedMs: number, maxDurationMs = 360): number {
  if (elapsedMs < 0 || elapsedMs >= maxDurationMs) return 0;
  const tau = elapsedMs / maxDurationMs;
  return Math.sin(tau * Math.PI) * Math.pow(1 - tau, 0.85);
}