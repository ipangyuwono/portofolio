import { describe, expect, it } from "vitest";

import { LIMITS, toWhatsAppNumber, validateContact } from "@/lib/contact";

const valid = { name: "Rina Sato", email: "rina@example.com", message: "Halo, saya tertarik berkolaborasi." };

describe("validateContact", () => {
  it("accepts a valid payload and trims whitespace", () => {
    const r = validateContact({ name: "  Rina Sato ", email: " rina@example.com ", message: "  Halo, saya tertarik berkolaborasi.  " });
    expect(r).toEqual({ ok: true, value: valid });
  });

  it("reports every missing field", () => {
    const r = validateContact({});
    expect(r).toEqual({ ok: false, errors: { name: "required", email: "required", message: "required" } });
  });

  it.each([null, undefined, "string", 42, []])("does not throw on non-object input (%s)", (input) => {
    expect(validateContact(input).ok).toBe(false);
  });

  it("rejects non-string field values instead of coercing them", () => {
    const r = validateContact({ name: 123, email: { a: 1 }, message: ["x"] });
    expect(r.ok).toBe(false);
  });

  it.each(["no-at-sign", "a@b", "a@@b.com", "a b@c.com", "a@b..com", "@b.com", "a@.com"])("rejects invalid email %s", (email) => {
    const r = validateContact({ ...valid, email });
    expect(r).toEqual({ ok: false, errors: { email: "invalid_email" } });
  });

  it("blocks header injection via CR/LF in name or email", () => {
    expect(validateContact({ ...valid, name: "Rina\r\nBcc: evil@x.com" }).ok).toBe(false);
    expect(validateContact({ ...valid, email: "rina@example.com\nBcc: evil@x.com" }).ok).toBe(false);
  });

  it("enforces length limits", () => {
    expect(validateContact({ ...valid, name: "A" })).toMatchObject({ errors: { name: "too_short" } });
    expect(validateContact({ ...valid, name: "A".repeat(LIMITS.name.max + 1) })).toMatchObject({ errors: { name: "too_long" } });
    expect(validateContact({ ...valid, message: "pendek" })).toMatchObject({ errors: { message: "too_short" } });
    expect(validateContact({ ...valid, message: "x".repeat(LIMITS.message.max + 1) })).toMatchObject({ errors: { message: "too_long" } });
    expect(validateContact({ ...valid, message: "x".repeat(LIMITS.message.max) }).ok).toBe(true);
  });

  it("allows multi-line messages and non-latin text", () => {
    expect(validateContact({ ...valid, name: "山田 太郎", message: "こんにちは。\nご相談したいことがあります。" }).ok).toBe(true);
  });
});

describe("toWhatsAppNumber", () => {
  it("converts Indonesian national format to wa.me digits", () => {
    expect(toWhatsAppNumber("085725251509")).toBe("6285725251509");
    expect(toWhatsAppNumber("0857 2525 1509")).toBe("6285725251509");
    expect(toWhatsAppNumber("+62 857-2525-1509")).toBe("6285725251509");
    expect(toWhatsAppNumber("6285725251509")).toBe("6285725251509");
  });
});

describe("contact drawer copy & contract", () => {
  it("defines stage eyebrow, headline segments, actions, and drawer accessibility copy across all locales", async () => {
    const { contact, LOCALES } = await import("@/content/site");
    const requiredKeys = [
      "eyebrow",
      "description",
      "emailPrompt",
      "copyEmailAria",
      "copied",
      "writeMessage",
      "drawerTitle",
      "drawerClose",
    ] as const;

    for (const key of requiredKeys) {
      expect(contact).toHaveProperty(key);
      for (const loc of LOCALES) {
        const text = contact[key][loc];
        expect(text).toBeTruthy();
        expect(typeof text).toBe("string");
        expect(text.trim().length).toBeGreaterThan(0);
      }
    }

    // Verify headline segments { before, hot, after }
    expect(contact).toHaveProperty("headline");
    for (const loc of LOCALES) {
      const seg = contact.headline[loc];
      expect(seg).toHaveProperty("before");
      expect(seg).toHaveProperty("hot");
      expect(seg).toHaveProperty("after");
      // Verify headline segments { before, hot, after } form 2 non-empty lines
      expect(seg.before.trim().length).toBeGreaterThan(0);
      expect(seg.hot.trim().length).toBeGreaterThan(0);
      expect(typeof seg.before).toBe("string");
      expect(typeof seg.after).toBe("string");
    }

    // Verify rotatingPhrases
    expect(contact).toHaveProperty("rotatingPhrases");
    for (const loc of LOCALES) {
      const list = contact.rotatingPhrases[loc];
      expect(Array.isArray(list)).toBe(true);
      expect(list.length).toBeGreaterThanOrEqual(3);
      for (const phrase of list) {
        expect(typeof phrase).toBe("string");
        expect(phrase.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("enforces bot-protection minimum fill threshold of at least 2500ms", () => {
    expect(LIMITS.minFillMs).toBeGreaterThanOrEqual(2500);
  });
});