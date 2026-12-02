/**
 * Tunable constants for the scroll-driven world. Everything visual that a designer
 * might want to nudge lives here, not scattered through the renderer.
 */

/** Waypoints of the camera route (a banking S-curve through the "multiverse"). */
export const PATH_POINTS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0.5, 30],
  [3, 1.5, 14],
  [-6, 3, -4],
  [-9, 0, -24],
  [0, -2, -44],
  [10, 1, -62],
  [8, 5, -84],
  [0, 4, -104],
  [-2, 3, -120],
];

/**
 * Which page section owns which position on the path. `id` must match a
 * `data-station` attribute in the DOM; sections that don't exist are simply skipped.
 */
export const STATIONS: ReadonlyArray<{ id: string; t: number }> = [
  { id: "hero", t: 0 },
  { id: "about", t: 0.26 },
  { id: "work", t: 0.5 },
  { id: "showcase", t: 0.74 },
  { id: "others", t: 0.87 },
  { id: "contact", t: 1 },
];

/**
 * Spider-web gates the camera flies past (or through the edge of) between stations.
 * `t` may exceed 1 — the path is extrapolated along its final tangent, which is how the
 * closing "nexus" sits ahead of the last station. `offset` shifts the hub off-axis in the
 * gate's own plane so strands cross the view without a hub sitting behind body text.
 */
export interface GateSpec {
  t: number;
  offset: readonly [number, number];
  radius: number;
  spokes: number;
  rings: number;
  roll: number;
  seed: number;
}

export const GATES: readonly GateSpec[] = [
  { t: 0.12, offset: [-3.8, 0.6], radius: 8.5, spokes: 14, rings: 7, roll: 0.35, seed: 11 },
  { t: 0.32, offset: [4.2, -0.8], radius: 9, spokes: 14, rings: 7, roll: -0.2, seed: 23 },
  { t: 0.56, offset: [-4.5, 0.6], radius: 9.5, spokes: 16, rings: 8, roll: 0.5, seed: 37 },
  { t: 0.81, offset: [0, 0], radius: 11, spokes: 16, rings: 8, roll: 0.1, seed: 53 },
  { t: 1.14, offset: [0, 0.0], radius: 16, spokes: 20, rings: 9, roll: 0, seed: 71 },
];

export const WORLD = {
  fov: 55,
  near: 0.1,
  far: 240,
  /** How far ahead (path fraction) the camera looks. */
  lookAhead: 0.04,
  /** Distance at which the pointer "touches" the web, also the depth-of-field focus. */
  focus: 14,
  focusRange: 22,
  pointerRadius: 6.5,
  cameraLambda: 4.2,
  lookLambda: 6,
  /** Dense blob around the hero core so the first screen reads as a neural network. */
  heroCore: { t: 0.07, right: 3.6, up: 0.2, radius: 2.7 },
  nexusCore: { t: 1.12, up: 0.0, radius: 3.6 },
  network: { seed: 2077, innerRadius: 2.6, outerRadius: 15, linkDist: 3.4, maxDegree: 3, clusterShare: 0.18 },
  /** Frame-rate cap while the viewer is idle (battery). */
  idleFrameMs: 1000 / 30,
  idleAfterMs: 2200,
} as const;

/** sRGB hex → 0..1 triplet. Shaders write straight to the sRGB canvas, so no linearisation. */
const rgb = (hex: number): [number, number, number] => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

export const COLORS = {
  void: 0x050507,
  crimson: rgb(0xe11d3f),
  volt: rgb(0x3d7bff),
  bone: rgb(0xf0ede6),
} as const;

export type WeaveParamKey = "timeScale" | "pointerRadius" | "colorMix" | "lineOpacity";

export interface LabParamSpec {
  readonly min: number;
  readonly max: number;
  readonly def: number;
  readonly step: number;
}

/** Real-time shader parameters adjustable in Showcase Live Lab without rebuilding geometry. */
export const LAB_PARAMS: Record<WeaveParamKey, LabParamSpec> = {
  timeScale: { min: 0.2, max: 3.0, def: 1.0, step: 0.1 },
  pointerRadius: { min: 2.0, max: 14.0, def: WORLD.pointerRadius, step: 0.5 },
  colorMix: { min: 0.0, max: 1.0, def: 0.0, step: 0.05 },
  lineOpacity: { min: 0.15, max: 2.2, def: 1.0, step: 0.05 },
} as const;