import { describe, expect, it } from "vitest";

import { buildAnchors, dwell, scrollToPathT, type StationRect } from "@/three/path";

const VH = 800;
const DOC = 4000;
const stations: StationRect[] = [
  { t: 0, top: 0, height: 800 },
  { t: 0.26, top: 900, height: 900 },
  { t: 0.5, top: 1900, height: 1000 },
  { t: 0.74, top: 3000, height: 600 },
  { t: 1, top: 3600, height: 400 },
];

describe("buildAnchors", () => {
  const anchors = buildAnchors(stations, VH, DOC);

  it("pins the first station to 0 and the last to the maximum scroll", () => {
    expect(anchors[0]!.scroll).toBe(0);
    expect(anchors.at(-1)!.scroll).toBe(DOC - VH);
  });

  it("centres middle stations in the viewport", () => {
    expect(anchors[1]!.scroll).toBe(900 + 450 - 400);
  });

  it("is strictly increasing, even when sections overlap or the page is short", () => {
    const squeezed = buildAnchors(
      [
        { t: 0, top: 0, height: 100 },
        { t: 0.3, top: 10, height: 10 },
        { t: 0.6, top: 20, height: 10 },
        { t: 1, top: 30, height: 10 },
      ],
      800,
      900,
    );
    for (let i = 1; i < squeezed.length; i++) {
      expect(squeezed[i]!.scroll).toBeGreaterThan(squeezed[i - 1]!.scroll);
    }
  });

  it("sorts by path position and tolerates missing sections", () => {
    const shuffled = buildAnchors([stations[3]!, stations[0]!, stations[4]!], VH, DOC);
    expect(shuffled.map((a) => a.t)).toEqual([0, 0.74, 1]);
    expect(buildAnchors([], VH, DOC)).toEqual([]);
  });
});

describe("scrollToPathT", () => {
  const anchors = buildAnchors(stations, VH, DOC);

  it("is exact at every anchor", () => {
    for (const a of anchors) expect(scrollToPathT(a.scroll, anchors)).toBeCloseTo(a.t, 9);
  });

  it("clamps outside the range (overscroll, rubber-banding)", () => {
    expect(scrollToPathT(-500, anchors)).toBe(0);
    expect(scrollToPathT(1e9, anchors)).toBe(1);
  });

  it("never moves backwards as scroll increases", () => {
    let prev = -1;
    for (let s = -50; s <= DOC; s += 7) {
      const t = scrollToPathT(s, anchors);
      expect(t).toBeGreaterThanOrEqual(prev);
      prev = t;
    }
  });

  it("dwells: barely moves just after a station, moves faster mid-segment", () => {
    const a = anchors[1]!;
    const b = anchors[2]!;
    const near = scrollToPathT(a.scroll + 5, anchors) - a.t;
    const mid = scrollToPathT((a.scroll + b.scroll) / 2 + 2.5, anchors) - scrollToPathT((a.scroll + b.scroll) / 2 - 2.5, anchors);
    expect(near).toBeLessThan(mid);
    expect(dwell(0)).toBe(0);
    expect(dwell(1)).toBe(1);
  });

  it("handles an empty anchor list", () => {
    expect(scrollToPathT(100, [])).toBe(0);
  });
});