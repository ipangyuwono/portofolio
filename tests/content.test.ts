import { describe, expect, it } from "vitest";

import { about, contact, footer, hero, lab, LOCALES, NAV_SECTIONS, others, profile, SECTION_IDS, showcase, ui, whatsappUrl, work } from "@/content/site";
import { STATIONS } from "@/three/config";

/** Collects every { id, en, ja } leaf in an arbitrary content tree. */
function collectLocalized(node: unknown, path = "", out: Array<{ path: string; value: Record<string, unknown> }> = []) {
  if (node && typeof node === "object" && !Array.isArray(node)) {
    const keys = Object.keys(node);
    if (LOCALES.every((l) => keys.includes(l))) {
      out.push({ path, value: node as Record<string, unknown> });
      return out;
    }
    for (const k of keys) collectLocalized((node as Record<string, unknown>)[k], `${path}.${k}`, out);
  } else if (Array.isArray(node)) {
    node.forEach((n, i) => collectLocalized(n, `${path}[${i}]`, out));
  }
  return out;
}

const tree = { ui, hero, about, work, showcase, others, lab, contact, footer };

describe("content", () => {
  const leaves = collectLocalized(tree);

  it("finds a healthy number of localized strings", () => {
    expect(leaves.length).toBeGreaterThan(80);
  });

  it.each(LOCALES)("has no empty string in locale %s", (locale) => {
    for (const { path, value } of leaves) {
      const v = value[locale];
      if (typeof v === "string") expect(v.trim(), path).not.toBe("");
      if (Array.isArray(v)) {
        expect(v.length, path).toBeGreaterThan(0);
        v.forEach((s) => expect(String(s).trim(), path).not.toBe(""));
      }
    }
  });

  it("keeps list-valued fields the same length in every language", () => {
    for (const { path, value } of leaves) {
      const lens = LOCALES.map((l) => (Array.isArray(value[l]) ? (value[l] as unknown[]).length : -1));
      expect(new Set(lens).size, path).toBe(1);
    }
  });

  it("writes Japanese copy in Japanese (kana/kanji present) except for short Latin terms like SNS", () => {
    const jaOnly = ["hero", "about", "contact"] as const;
    for (const key of jaOnly) {
      const ja = collectLocalized(tree[key])
        .flatMap((l) => (Array.isArray(l.value.ja) ? l.value.ja : [l.value.ja]))
        .filter((s): s is string => typeof s === "string")
        // Short all-Latin terms (SNS, WhatsApp) are normal in Japanese UI copy.
        .filter((s) => !/^[A-Za-z0-9 ]{1,12}$/.test(s));
      const withJapanese = ja.filter((s) => /[぀-ヿ一-鿿]/.test(s));
      expect(withJapanese.length, key).toBe(ja.length);
    }
  });
});

describe("navigation integrity", () => {
  it("only links to sections that exist", () => {
    for (const s of NAV_SECTIONS) expect(SECTION_IDS).toHaveProperty(s);
  });

  it("every 3D station maps to a real section", () => {
    for (const s of STATIONS) expect(SECTION_IDS).toHaveProperty(s.id);
  });

  it("section ids are unique", () => {
    const ids = Object.values(SECTION_IDS);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("no fabricated claims", () => {
  it("flags every project that is not real as a placeholder", () => {
    for (const p of work.projects) {
      if (!p.placeholder) continue;
      for (const l of LOCALES) expect(p.title[l] + p.summary[l]).toMatch(/[#\[]/);
    }
  });

  it("never invents links for placeholder projects", () => {
    for (const p of work.projects.filter((x) => x.placeholder)) expect(p.links).toEqual({});
  });

  it("only ships the video as a placeholder until replaced", () => {
    expect(showcase.video.placeholder).toBe(true);
  });

  it("flags sample slide media in others as placeholders", () => {
    expect(others.slides.length).toBe(4);
    for (const disc of others.slides) {
      expect(disc.media.length).toBeGreaterThan(0);
      for (const m of disc.media) {
        expect(m.placeholder).toBe(true);
        expect(m.src.startsWith("/archive/")).toBe(true);
        expect(m.thumb.startsWith("/archive/")).toBe(true);
      }
    }
  });
});

describe("contact details", () => {
  it("uses the exact URLs the owner supplied (tracking params stripped)", () => {
    const urls = Object.fromEntries(profile.socials.map((s) => [s.id, s.url]));
    expect(urls).toEqual({
      github: "https://github.com/ipangyuwono",
      linkedin: "https://www.linkedin.com/in/irfan-adi-yuwono/",
    });
    for (const u of Object.values(urls)) expect(u.startsWith("https://")).toBe(true);
  });

  it("builds a valid wa.me link with an encoded, localized message", () => {
    const url = new URL(whatsappUrl("ja"));
    expect(url.origin + url.pathname).toBe("https://wa.me/6285725251509");
    expect(url.searchParams.get("text")).toBe(contact.whatsappPrefill.ja);
    expect(whatsappUrl("en", false)).toBe("https://wa.me/6285725251509");
  });

  it("lists the displayed number in the same digits as the dialled one", () => {
    expect(profile.whatsapp.display.replace(/\D/g, "")).toBe(profile.whatsapp.local);
  });
});