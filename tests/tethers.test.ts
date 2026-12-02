import { describe, expect, it } from "vitest";
import { dampedWave } from "@/lib/math";

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
  centerX: number;
  centerY: number;
}

function computeTetherConnections(cardRects: Rect[]) {
  const conns: Array<{
    id: string;
    sourceIndex: number;
    targetIndex: number;
    start: { x: number; y: number };
    end: { x: number; y: number };
    type: "vertical-catch" | "bridge" | "cross";
  }> = [];

  if (cardRects[0]) {
    conns.push({
      id: "catch-0",
      sourceIndex: -1,
      targetIndex: 0,
      start: { x: cardRects[0].centerX, y: -24 },
      end: { x: cardRects[0].centerX, y: cardRects[0].top },
      type: "vertical-catch",
    });
  }
  if (cardRects[1]) {
    conns.push({
      id: "catch-1",
      sourceIndex: -1,
      targetIndex: 1,
      start: { x: cardRects[1].centerX, y: -24 },
      end: { x: cardRects[1].centerX, y: cardRects[1].top },
      type: "vertical-catch",
    });
  }

  if (cardRects[0] && cardRects[1]) {
    conns.push({
      id: "bridge-0-1",
      sourceIndex: 0,
      targetIndex: 1,
      start: { x: cardRects[0].right, y: cardRects[0].top + cardRects[0].height * 0.32 },
      end: { x: cardRects[1].left, y: cardRects[1].top + cardRects[1].height * 0.32 },
      type: "bridge",
    });
  }

  if (cardRects[0] && cardRects[2]) {
    conns.push({
      id: "bridge-0-2",
      sourceIndex: 0,
      targetIndex: 2,
      start: { x: cardRects[0].left + cardRects[0].width * 0.35, y: cardRects[0].bottom },
      end: { x: cardRects[2].left + cardRects[2].width * 0.35, y: cardRects[2].top },
      type: "bridge",
    });
  }

  if (cardRects[1] && cardRects[2]) {
    conns.push({
      id: "cross-1-2",
      sourceIndex: 1,
      targetIndex: 2,
      start: { x: cardRects[1].left, y: cardRects[1].bottom - 30 },
      end: { x: cardRects[2].right, y: cardRects[2].top + 30 },
      type: "cross",
    });
  }

  if (cardRects[1] && cardRects[3]) {
    conns.push({
      id: "bridge-1-3",
      sourceIndex: 1,
      targetIndex: 3,
      start: { x: cardRects[1].left + cardRects[1].width * 0.65, y: cardRects[1].bottom },
      end: { x: cardRects[3].left + cardRects[3].width * 0.65, y: cardRects[3].top },
      type: "bridge",
    });
  }

  if (cardRects[2] && cardRects[3]) {
    conns.push({
      id: "bridge-2-3",
      sourceIndex: 2,
      targetIndex: 3,
      start: { x: cardRects[2].right, y: cardRects[2].top + cardRects[2].height * 0.38 },
      end: { x: cardRects[3].left, y: cardRects[3].top + cardRects[3].height * 0.38 },
      type: "bridge",
    });
  }

  return conns;
}

describe("ProjectWebTethers geometry & physics", () => {
  const dummyCards: Rect[] = [
    { top: 50, left: 20, width: 600, height: 400, right: 620, bottom: 450, centerX: 320, centerY: 250 },
    { top: 80, left: 660, width: 500, height: 420, right: 1160, bottom: 500, centerX: 910, centerY: 290 },
    { top: 520, left: 20, width: 540, height: 400, right: 560, bottom: 920, centerX: 290, centerY: 720 },
    { top: 540, left: 600, width: 540, height: 400, right: 1140, bottom: 940, centerX: 870, centerY: 740 },
  ];

  it("produces 7 tether connections for all 4 project cards", () => {
    const conns = computeTetherConnections(dummyCards);
    expect(conns.length).toBe(7);

    // 2 vertical drop-catches
    const verticalCatches = conns.filter((c) => c.type === "vertical-catch");
    expect(verticalCatches.length).toBe(2);

    // 4 bridges
    const bridges = conns.filter((c) => c.type === "bridge");
    expect(bridges.length).toBe(4);

    // 1 cross diagonal
    const crosses = conns.filter((c) => c.type === "cross");
    expect(crosses.length).toBe(1);
  });

  it("handles empty or single card safely without throwing", () => {
    expect(computeTetherConnections([])).toEqual([]);
    const single = computeTetherConnections([dummyCards[0]!]);
    expect(single.length).toBe(1);
    expect(single[0]!.type).toBe("vertical-catch");
  });

  it("ensures all connection coordinates are finite numbers", () => {
    const conns = computeTetherConnections(dummyCards);
    conns.forEach((c) => {
      expect(Number.isFinite(c.start.x)).toBe(true);
      expect(Number.isFinite(c.start.y)).toBe(true);
      expect(Number.isFinite(c.end.x)).toBe(true);
      expect(Number.isFinite(c.end.y)).toBe(true);
    });
  });

  it("calculates web-catch harmonic vibration decay within 1.5 seconds", () => {
    const peak = dampedWave(0.08, 14, 3.2, 3.0);
    const settled = dampedWave(1.5, 14, 3.2, 3.0);
    expect(Math.abs(peak)).toBeGreaterThan(5);
    expect(Math.abs(settled)).toBeLessThan(0.2);
  });
});