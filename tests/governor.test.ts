import { describe, expect, it } from "vitest";

import { pickInitialTier, QualityGovernor, TIERS } from "@/three/governor";

const feed = (g: QualityGovernor, ms: number, frames: number) => {
  let changed = null as ReturnType<QualityGovernor["push"]>;
  for (let i = 0; i < frames; i++) changed = g.push(ms) ?? changed;
  return changed;
};

describe("QualityGovernor", () => {
  it("stays put on a healthy device", () => {
    const g = new QualityGovernor(TIERS, 0);
    expect(feed(g, 14, 600)).toBeNull();
    expect(g.tier.name).toBe("high");
  });

  it("steps down when frames are consistently slow, one tier at a time", () => {
    const g = new QualityGovernor(TIERS, 0, { warmupFrames: 5, windowFrames: 30 });
    expect(feed(g, 40, 40)?.name).toBe("medium");
    expect(feed(g, 40, 40)?.name).toBe("low");
  });

  it("never goes below the lowest tier and never upgrades", () => {
    const g = new QualityGovernor(TIERS, 0, { warmupFrames: 2, windowFrames: 10 });
    feed(g, 60, 200);
    expect(g.tier.name).toBe("low");
    feed(g, 4, 500);
    expect(g.tier.name).toBe("low");
  });

  it("ignores one-off hitches (tab refocus, GC pause)", () => {
    const g = new QualityGovernor(TIERS, 0, { warmupFrames: 0, windowFrames: 30 });
    for (let i = 0; i < 29; i++) g.push(16);
    expect(g.push(900)).toBeNull();
    expect(g.push(16)).toBeNull();
    expect(g.tier.name).toBe("high");
  });

  it("ignores non-positive frame times", () => {
    const g = new QualityGovernor(TIERS, 0, { warmupFrames: 0, windowFrames: 5 });
    for (let i = 0; i < 50; i++) expect(g.push(0)).toBeNull();
  });

  it("scales digital embers count proportionally across quality tiers", () => {
    const [high, medium, low] = TIERS;
    expect(high!.embers).toBe(360);
    expect(medium!.embers).toBe(180);
    expect(low!.embers).toBe(60);
    expect(high!.embers).toBeGreaterThan(medium!.embers);
    expect(medium!.embers).toBeGreaterThan(low!.embers);
  });
});

describe("pickInitialTier", () => {
  const base = { coarsePointer: false, width: 1600, reducedMotion: false };

  it("uses the high tier on a capable desktop", () => {
    expect(pickInitialTier({ ...base, cores: 12, memoryGb: 8 })).toBe(0);
  });
  it("uses medium for mid-range hardware and small touch screens", () => {
    expect(pickInitialTier({ ...base, cores: 4, memoryGb: 8 })).toBe(1);
    expect(pickInitialTier({ ...base, coarsePointer: true, width: 390, cores: 8 })).toBe(1);
  });
  it("uses low for data-saver, reduced motion and very weak devices", () => {
    expect(pickInitialTier({ ...base, saveData: true })).toBe(2);
    expect(pickInitialTier({ ...base, reducedMotion: true })).toBe(2);
    expect(pickInitialTier({ ...base, memoryGb: 2 })).toBe(2);
  });
});