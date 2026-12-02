import { describe, expect, it } from "vitest";
import { SECTION_IDS, LOCALES, ui } from "@/content/site";
import { STATIONS } from "@/three/config";
import { TRANSITION_SECTIONS, buildLoadingStatusMessage } from "@/components/page-transition";

describe("Page Transition Architecture", () => {
  const REQUIRED_SECTIONS = [
    { id: SECTION_IDS.hero, stationId: "hero", code: "01", key: "home" },
    { id: SECTION_IDS.about, stationId: "about", code: "02", key: "about" },
    { id: SECTION_IDS.work, stationId: "work", code: "03", key: "work" },
    { id: SECTION_IDS.showcase, stationId: "showcase", code: "04", key: "showcase" },
    { id: "others", stationId: "others", code: "05", key: "others" },
    { id: SECTION_IDS.contact, stationId: "contact", code: "06", key: "contact" },
  ] as const;

  it("every transition section has a matching 3D station on the CatmullRom path", () => {
    const stationIds = STATIONS.map((s) => s.id);
    for (const sec of REQUIRED_SECTIONS) {
      expect(stationIds).toContain(sec.stationId);
    }
  });

  it("stations are ordered monotonically from 0 to 1", () => {
    for (let i = 0; i < STATIONS.length - 1; i++) {
      expect(STATIONS[i]!.t).toBeLessThanOrEqual(STATIONS[i + 1]!.t);
    }
    expect(STATIONS[0]!.t).toBe(0);
    expect(STATIONS[STATIONS.length - 1]!.t).toBe(1);
  });

  it("every section has localized navigation labels in site.ts", () => {
    for (const sec of REQUIRED_SECTIONS) {
      for (const loc of LOCALES) {
        const label = ui.nav[sec.key as keyof typeof ui.nav]?.[loc];
        expect(label).toBeTruthy();
        expect(typeof label).toBe("string");
      }
    }
  });

  it("formats accessible status announcement as 'Memuat <Section>' per user requirement", () => {
    const aboutMeta = TRANSITION_SECTIONS[SECTION_IDS.about]!;
    expect(buildLoadingStatusMessage(aboutMeta, "id")).toBe("Memuat Tentang");
    expect(buildLoadingStatusMessage(aboutMeta, "en")).toBe("Loading About");
    expect(buildLoadingStatusMessage(aboutMeta, "ja")).toBe("概要を読み込み中");

    const workMeta = TRANSITION_SECTIONS[SECTION_IDS.work]!;
    expect(buildLoadingStatusMessage(workMeta, "id")).toBe("Memuat Karya");
    expect(buildLoadingStatusMessage(workMeta, "en")).toBe("Loading Work");
    expect(buildLoadingStatusMessage(workMeta, "ja")).toBe("制作実績を読み込み中");
  });

  it("Home / top is excluded from loading transition overlay", () => {
    expect(TRANSITION_SECTIONS).not.toHaveProperty("top");
    expect(TRANSITION_SECTIONS).not.toHaveProperty(SECTION_IDS.hero);
    expect(TRANSITION_SECTIONS).toHaveProperty(SECTION_IDS.about);
    expect(TRANSITION_SECTIONS).toHaveProperty(SECTION_IDS.work);
    expect(TRANSITION_SECTIONS).toHaveProperty(SECTION_IDS.showcase);
    expect(TRANSITION_SECTIONS).toHaveProperty("others");
    expect(TRANSITION_SECTIONS).toHaveProperty(SECTION_IDS.contact);
  });
});