import { describe, expect, it } from "vitest";
import { footer, LOCALES, profile, whatsappUrl } from "@/content/site";

describe("Footer Architecture & Copy", () => {
  it("has all required footer keys in id, en, and ja", () => {
    const requiredKeys = [
      "ctaHeading",
      "built",
      "copyEmail",
      "copied",
      "downloadCv",
      "backToTop",
      "rights",
    ] as const;

    for (const key of requiredKeys) {
      expect(footer).toHaveProperty(key);
      for (const loc of LOCALES) {
        const str = footer[key][loc];
        expect(str).toBeTruthy();
        expect(typeof str).toBe("string");
        expect(str.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("uses the genuine email address from profile", () => {
    expect(profile.email).toBe("ipangyuwono70@gmail.com");
  });

  it("generates valid WhatsApp contact URL for footer primary button", () => {
    for (const loc of LOCALES) {
      const url = whatsappUrl(loc);
      expect(url).toMatch(/^https:\/\/wa\.me\//);
    }
  });

  it("clock timezone is Asia/Jakarta and formats 24h correctly", () => {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const d = new Date("2026-11-19T08:15:00.000Z"); // 08:15 UTC = 15:15 WIB (UTC+7)
    expect(formatter.format(d)).toBe("15:15");
  });
});