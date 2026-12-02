/**
 * Pure physics calculations for tensile web-line load analysis:
 * Static tension vs. sudden-stop dynamic deceleration.
 *
 * All formulas are pure, side-effect free, and fully typed.
 * No UI or React dependencies.
 */

export const G = 9.8; // Gravitational acceleration (m/s^2)

export const G_THRESHOLDS = {
  safeMax: 5.0, // < 5g: humanly survivable with minimal injury risk
  riskMax: 15.0, // 5g - 15g: severe trauma risk, blackout, internal injury
  // > 15g: critical / fatal deceleration
} as const;

export type GStatus = "SAFE" | "RISK" | "CRITICAL";

export interface WebLoadInputs {
  heroMass: number; // kg (default 70)
  payloadMass: number; // kg (default 50)
  dropHeight: number; // m (default 20)
  stopDistance: number; // m (default 0.5, clamped to >= 0.05)
}

export interface WebLoadOutputs {
  velocity: number; // m/s (v = sqrt(2 * G * h))
  velocityKmh: number; // km/h
  deceleration: number; // m/s^2 (a = v^2 / (2 * d))
  gLoad: number; // a / G
  status: GStatus;
  staticT2: number; // N (payloadMass * G)
  staticT1: number; // N (heroMass * G + staticT2)
  dynT2: number; // N (payloadMass * (G + a))
  dynT1: number; // N (heroMass * G + dynT2)
  minStopDistance4g: number; // m needed for <= 4g
}

export const DEFAULT_INPUTS: Readonly<WebLoadInputs> = {
  heroMass: 70,
  payloadMass: 50,
  dropHeight: 20,
  stopDistance: 0.5,
};

export const PRESETS: Record<"static" | "sudden" | "elastic", WebLoadInputs> = {
  static: {
    heroMass: 70,
    payloadMass: 50,
    dropHeight: 0,
    stopDistance: 0.5,
  },
  sudden: {
    heroMass: 70,
    payloadMass: 50,
    dropHeight: 20,
    stopDistance: 0.5,
  },
  elastic: {
    heroMass: 70,
    payloadMass: 50,
    dropHeight: 20,
    stopDistance: 5.0,
  },
};

/** Clamps stop distance to physical minimum to prevent division by zero */
export function clampStopDistance(d: number): number {
  return Math.max(0.05, Number.isFinite(d) ? d : 0.05);
}

/** Computes minimum stop distance d required to limit deceleration to target G */
export function minStopDistance(dropHeight: number, targetG: number): number {
  if (targetG <= 0 || dropHeight <= 0) return 0.05;
  const vSq = 2 * G * dropHeight;
  return vSq / (2 * targetG * G);
}

/** Classifies G-load into severity category ("illustrative, not medical") */
export function classifyGLoad(g: number): GStatus {
  if (g < G_THRESHOLDS.safeMax) return "SAFE";
  if (g <= G_THRESHOLDS.riskMax) return "RISK";
  return "CRITICAL";
}

/**
 * Solves the complete web load equations for given inputs.
 */
export function calculateWebLoad(rawInputs: Partial<WebLoadInputs>): WebLoadOutputs {
  const heroMass = Math.max(0, rawInputs.heroMass ?? DEFAULT_INPUTS.heroMass);
  const payloadMass = Math.max(0, rawInputs.payloadMass ?? DEFAULT_INPUTS.payloadMass);
  const dropHeight = Math.max(0, rawInputs.dropHeight ?? DEFAULT_INPUTS.dropHeight);
  const stopDistance = clampStopDistance(rawInputs.stopDistance ?? DEFAULT_INPUTS.stopDistance);

  // v = sqrt(2 * G * h)
  const velocity = Math.sqrt(2 * G * dropHeight);
  const velocityKmh = velocity * 3.6;

  // a = v^2 / (2 * d)
  const deceleration = (velocity * velocity) / (2 * stopDistance);

  // gLoad = a / G
  const gLoad = deceleration / G;
  const status = classifyGLoad(gLoad);

  // Static tension: T2 = payloadMass * G, T1 = heroMass * G + T2
  const staticT2 = payloadMass * G;
  const staticT1 = heroMass * G + staticT2;

  // Dynamic tension during sudden stop: T2 = payloadMass * (G + a), T1 = heroMass * G + dynT2
  const dynT2 = payloadMass * (G + deceleration);
  const dynT1 = heroMass * G + dynT2;

  // Stop distance needed for <= 4g
  const minStopDistance4g = minStopDistance(dropHeight, 4.0);

  return {
    velocity,
    velocityKmh,
    deceleration,
    gLoad,
    status,
    staticT2,
    staticT1,
    dynT2,
    dynT1,
    minStopDistance4g,
  };
}
