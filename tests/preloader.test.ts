import { describe, expect, it } from "vitest";

import { ui } from "@/content/site";

describe("intro preloader localization & telemetry", () => {
  it("provides valid skip button copy for all locales", () => {
    expect(ui.skipIntro.id).toBe("Tekan ESC untuk lewati");
    expect(ui.skipIntro.en).toBe("Press ESC to skip");
    expect(ui.skipIntro.ja).toBe("ESCでスキップ");
  });

  it("provides full 5-stage system telemetry strings for all locales", () => {
    const stages = ["t1", "t2", "t3", "t4", "t5"] as const;
    for (const stage of stages) {
      expect(ui.introTelemetry[stage].id.length).toBeGreaterThan(5);
      expect(ui.introTelemetry[stage].en.length).toBeGreaterThan(5);
      expect(ui.introTelemetry[stage].ja.length).toBeGreaterThan(5);
    }
  });
});