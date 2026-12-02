import { describe, expect, it } from "vitest";

describe("spacetime mesh gravitational physics", () => {
  const GRAVITY_RADIUS = 220;
  const SPRING = 0.085;
  const DAMPING = 0.82;

  function calcGravitationalPull(dist: number, radius = GRAVITY_RADIUS, strength = 34): number {
    if (dist <= 0 || dist >= radius) return 0;
    const norm = 1 - dist / radius;
    return norm * norm * strength * 0.15;
  }

  function stepSpringDamper(currentX: number, baseX: number, vx: number): { x: number; vx: number } {
    const ax = (baseX - currentX) * SPRING;
    const nextVx = (vx + ax) * DAMPING;
    const nextX = currentX + nextVx;
    return { x: nextX, vx: nextVx };
  }

  it("calculates zero pull outside gravitational radius", () => {
    expect(calcGravitationalPull(250)).toBe(0);
    expect(calcGravitationalPull(300)).toBe(0);
  });

  it("calculates maximum pull near gravitational center", () => {
    const nearCenter = calcGravitationalPull(10);
    const midWay = calcGravitationalPull(110);
    expect(nearCenter).toBeGreaterThan(midWay);
    expect(midWay).toBeGreaterThan(0);
  });

  it("spring damper converges back to resting base coordinate over time", () => {
    let state = { x: 100, vx: 0 };
    const baseX = 0;

    for (let i = 0; i < 60; i++) {
      state = stepSpringDamper(state.x, baseX, state.vx);
    }

    // After 60 iterations (1 second at 60fps), it should settle within 0.5px of baseX
    expect(Math.abs(state.x - baseX)).toBeLessThan(0.5);
  });

  it("handles zero displacement without introducing drift", () => {
    const state = stepSpringDamper(50, 50, 0);
    expect(state.x).toBe(50);
    expect(state.vx).toBe(0);
  });
});
