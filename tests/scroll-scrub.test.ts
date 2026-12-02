import { describe, expect, it } from "vitest";
import { splitWords } from "@/components/scroll-scrub-text";
import { about, contact, hero, others, showcase, work, LOCALES } from "@/content/site";

describe("splitWords locale segmentation", () => {
  it("splits English text by space", () => {
    const text = "Visual Motion Computing";
    const words = splitWords(text, "en");
    expect(words).toEqual(["Visual", "Motion", "Computing"]);
  });

  it("splits Indonesian text by space", () => {
    const text = "Komputasi Visual Gerak";
    const words = splitWords(text, "id");
    expect(words).toEqual(["Komputasi", "Visual", "Gerak"]);
  });

  it("splits Japanese text into meaningful segments using Intl.Segmenter", () => {
    const text = "動的演出展示";
    const words = splitWords(text, "ja");
    expect(words.length).toBeGreaterThan(1);
    expect(words.join("")).toBe(text);
  });

  it("preserves full text when words are rejoined across all section hero leads", () => {
    const sections = [about, work, showcase, others, contact];
    for (const sec of sections) {
      if (!("heroLead" in sec) || !sec.heroLead) continue;
      for (const loc of LOCALES) {
        const lead = sec.heroLead[loc];
        const words = splitWords(lead, loc);
        if (loc === "ja") {
          expect(words.join("")).toBe(lead);
        } else {
          expect(words.join(" ")).toBe(lead);
        }
      }
    }
  });

  it("each section has heroNumber, heroKicker, heroTitle (3 lines), and heroLead", () => {
    const sections = [about, work, showcase, others, contact];
    for (const sec of sections) {
      expect(sec.heroNumber).toMatch(/^\d{2} \/ 06$/);
      for (const loc of LOCALES) {
        expect(sec.heroKicker[loc]).toBeTruthy();
        expect(sec.heroTitle[loc]).toHaveLength(3);
        if ("heroLead" in sec && sec.heroLead) {
          expect(sec.heroLead[loc]).toBeTruthy();
        }
      }
    }
  });
});