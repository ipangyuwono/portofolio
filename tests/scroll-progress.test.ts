import { describe, expect, it } from "vitest";

describe("scroll progress calculations", () => {
  function calcProgress(scrollY: number, docHeight: number, winHeight: number): number {
    const maxScroll = Math.max(docHeight - winHeight, 1);
    return Math.min(Math.max(scrollY / maxScroll, 0), 1);
  }

  it("returns 0 at top of document", () => {
    expect(calcProgress(0, 5000, 1000)).toBe(0);
  });

  it("clamps negative scroll (rubber-banding / bounce) to 0", () => {
    expect(calcProgress(-50, 5000, 1000)).toBe(0);
  });

  it("calculates exact midpoint progress", () => {
    expect(calcProgress(2000, 5000, 1000)).toBe(0.5);
  });

  it("returns 1 at bottom of document", () => {
    expect(calcProgress(4000, 5000, 1000)).toBe(1);
  });

  it("clamps overscroll beyond bottom to 1", () => {
    expect(calcProgress(4500, 5000, 1000)).toBe(1);
  });

  it("safely handles single viewport or zero-scrollable documents", () => {
    expect(calcProgress(0, 1000, 1000)).toBe(0);
    expect(calcProgress(100, 800, 1000)).toBe(1);
  });
});
