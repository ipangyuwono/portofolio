import { describe, expect, it } from "vitest";

import {
  calculateWebLoad,
  classifyGLoad,
  clampStopDistance,
  DEFAULT_INPUTS,
  G,
  G_THRESHOLDS,
  minStopDistance,
  PRESETS,
} from "@/lib/physics/webLoad";

describe("webLoad physics calculations", () => {
  it("computes exact required values for default parameters (hero=70kg, payload=50kg, h=20m, d=0.5m)", () => {
    const res = calculateWebLoad(DEFAULT_INPUTS);

    // v = sqrt(2 * 9.8 * 20) = sqrt(392) ≈ 19.79898987... ≈ 19.8
    expect(res.velocity).toBeCloseTo(19.8, 1);
    expect(res.velocity * res.velocity).toBeCloseTo(392, 4);

    // a = v^2 / (2 * d) = 392 / (2 * 0.5) = 392
    expect(res.deceleration).toBeCloseTo(392, 4);

    // gLoad = a / G = 392 / 9.8 = 40
    expect(res.gLoad).toBeCloseTo(40, 4);
    expect(res.status).toBe("CRITICAL");

    // staticT2 = 50 * 9.8 = 490
    expect(res.staticT2).toBeCloseTo(490, 4);

    // staticT1 = 70 * 9.8 + 490 = 686 + 490 = 1176
    expect(res.staticT1).toBeCloseTo(1176, 4);

    // dynT2 = 50 * (9.8 + 392) = 50 * 401.8 = 20090
    expect(res.dynT2).toBeCloseTo(20090, 4);

    // dynT1 = 70 * 9.8 + 20090 = 686 + 20090 = 20776
    expect(res.dynT1).toBeCloseTo(20776, 4);

    // minStopDistance(4) = 20 / 4 = 5
    expect(minStopDistance(20, 4)).toBeCloseTo(5, 4);
    expect(res.minStopDistance4g).toBeCloseTo(5, 4);
  });

  it("handles static case (drop height = 0)", () => {
    const res = calculateWebLoad(PRESETS.static);
    expect(res.velocity).toBe(0);
    expect(res.deceleration).toBe(0);
    expect(res.gLoad).toBe(0);
    expect(res.status).toBe("SAFE");
    expect(res.staticT2).toBeCloseTo(490, 4);
    expect(res.staticT1).toBeCloseTo(1176, 4);
    expect(res.dynT2).toBeCloseTo(490, 4); // Equals static tension when acceleration = 0
    expect(res.dynT1).toBeCloseTo(1176, 4);
  });

  it("handles elastic web case (d = 5.0m)", () => {
    const res = calculateWebLoad(PRESETS.elastic);
    // a = 392 / (2 * 5) = 39.2 m/s^2
    expect(res.deceleration).toBeCloseTo(39.2, 4);
    // gLoad = 39.2 / 9.8 = 4 g
    expect(res.gLoad).toBeCloseTo(4, 4);
    expect(res.status).toBe("SAFE");
    // dynT2 = 50 * (9.8 + 39.2) = 50 * 49 = 2450 N
    expect(res.dynT2).toBeCloseTo(2450, 4);
  });

  it("clamps stop distance to >= 0.05m to prevent division by zero or negative values", () => {
    expect(clampStopDistance(0)).toBe(0.05);
    expect(clampStopDistance(-2)).toBe(0.05);
    expect(clampStopDistance(0.02)).toBe(0.05);
    expect(clampStopDistance(1.2)).toBe(1.2);

    const zeroD = calculateWebLoad({ dropHeight: 20, stopDistance: 0 });
    expect(Number.isFinite(zeroD.deceleration)).toBe(true);
    expect(Number.isFinite(zeroD.dynT1)).toBe(true);
  });

  it("classifies G-load thresholds accurately", () => {
    expect(classifyGLoad(0)).toBe("SAFE");
    expect(classifyGLoad(4.9)).toBe("SAFE");
    expect(classifyGLoad(5.0)).toBe("RISK");
    expect(classifyGLoad(14.9)).toBe("RISK");
    expect(classifyGLoad(15.0)).toBe("RISK");
    expect(classifyGLoad(15.1)).toBe("CRITICAL");
    expect(classifyGLoad(40)).toBe("CRITICAL");
  });

  it("exports gravitational constant G = 9.8", () => {
    expect(G).toBe(9.8);
  });
});
