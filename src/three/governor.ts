export interface Tier {
  name: "high" | "medium" | "low";
  /** Upper bound for devicePixelRatio. */
  dpr: number;
  /** Nodes drawn (edges follow via the prefix property). */
  nodes: number;
  /** Digital embers floating in 3D data space. */
  embers: number;
}

export const TIERS: readonly Tier[] = [
  { name: "high", dpr: 2, nodes: 2400, embers: 360 },
  { name: "medium", dpr: 1.5, nodes: 1500, embers: 180 },
  { name: "low", dpr: 1, nodes: 800, embers: 60 },
];

export interface DeviceSignals {
  cores?: number;
  memoryGb?: number;
  saveData?: boolean;
  coarsePointer: boolean;
  width: number;
  reducedMotion: boolean;
}
  
/** Cheap up-front guess; the governor corrects it from real frame times afterwards. */
export function pickInitialTier(s: DeviceSignals): number {
  if (s.saveData || s.reducedMotion) return TIERS.length - 1;
  if ((s.memoryGb !== undefined && s.memoryGb <= 2) || (s.cores !== undefined && s.cores <= 2)) return TIERS.length - 1;
  if (
    (s.memoryGb !== undefined && s.memoryGb <= 4) ||
    (s.cores !== undefined && s.cores <= 4) ||
    (s.coarsePointer && s.width < 820)
  ) {
    return 1;
  }
  return 0;
}

export interface GovernorOptions {
  /** Frame budget in ms (50 fps ≈ 20 ms leaves headroom on 60 Hz panels). */
  budgetMs?: number;
  /** Frames averaged before a decision. */
  windowFrames?: number;
  /** Average must exceed budget × tolerance to trigger a downgrade. */
  tolerance?: number;
  /** Frames ignored after start / after a change while shaders compile and buffers settle. */
  warmupFrames?: number;
}

/**
 * Downgrade-only quality governor. It never upgrades — flip-flopping between tiers is
 * worse for the viewer than a stable, slightly lower quality.
 *
 * Feed it only *unthrottled* frames: deliberately throttled idle frames (30 fps) would
 * otherwise look like a slow device.
 */
export class QualityGovernor {
  private level: number;
  private sum = 0;
  private frames = 0;
  private warmup: number;
  private readonly budget: number;
  private readonly window: number;
  private readonly tolerance: number;
  private readonly warmupFrames: number;

  constructor(
    private readonly tiers: readonly Tier[],
    startLevel = 0,
    opts: GovernorOptions = {},
  ) {
    this.level = startLevel;
    this.budget = opts.budgetMs ?? 20;
    this.window = opts.windowFrames ?? 90;
    this.tolerance = opts.tolerance ?? 1.35;
    this.warmupFrames = opts.warmupFrames ?? 30;
    this.warmup = this.warmupFrames;
  }

  get tier(): Tier {
    return this.tiers[this.level]!;
  }

  /** Returns the new tier when a downgrade happens, otherwise `null`. */
  push(frameMs: number): Tier | null {
    // Ignore hitches (tab refocus, GC, devtools) — they say nothing about sustained load.
    if (frameMs > 250 || frameMs <= 0) return null;
    if (this.warmup > 0) {
      this.warmup--;
      return null;
    }
    this.sum += frameMs;
    this.frames++;
    if (this.frames < this.window) return null;

    const avg = this.sum / this.frames;
    this.sum = 0;
    this.frames = 0;
    if (avg > this.budget * this.tolerance && this.level < this.tiers.length - 1) {
      this.level++;
      this.warmup = this.warmupFrames;
      return this.tier;
    }
    return null;
  }
}