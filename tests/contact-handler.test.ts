import { afterEach, describe, expect, it, vi } from "vitest";

import { handleContact, type ContactEnv } from "@/server/contact-handler";

const ORIGIN = "https://irfan.example";
const URL_ = `${ORIGIN}/api/contact`;
const configured: ContactEnv = { RESEND_API_KEY: "re_test", CONTACT_TO_EMAIL: "me@irfan.example", CONTACT_FROM_EMAIL: "site@irfan.example" };
const good = { name: "Rina Sato", email: "rina@example.com", message: "Halo, saya tertarik berkolaborasi.", elapsedMs: 9000 };

const post = (body: unknown, init: { headers?: Record<string, string>; raw?: string } = {}) =>
  new Request(URL_, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: ORIGIN, ...init.headers },
    body: init.raw ?? JSON.stringify(body),
  });

const okFetch = () => vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
const read = async (res: Response) => (await res.json()) as { ok: boolean; error?: string; fields?: Record<string, string> };

afterEach(() => vi.restoreAllMocks());

describe("handleContact", () => {
  it("sends a plain-text email via Resend and answers 200", async () => {
    const f = okFetch();
    const res = await handleContact(post(good), configured, f);
    expect(res.status).toBe(200);
    expect(await read(res)).toEqual({ ok: true });

    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.Authorization).toBe("Bearer re_test");
    const sent = JSON.parse(init.body);
    expect(sent).toMatchObject({ to: ["me@irfan.example"], from: "site@irfan.example", reply_to: "rina@example.com" });
    expect(sent.html).toBeUndefined(); // text only → user input can never become markup
    expect(sent.text).toContain("Halo, saya tertarik berkolaborasi.");
  });

  it("never caches the response and sets nosniff", async () => {
    const res = await handleContact(post(good), configured, okFetch());
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("rejects non-POST with 405 and an Allow header", async () => {
    const res = await handleContact(new Request(URL_, { method: "GET" }), configured, okFetch());
    expect(res.status).toBe(405);
    expect(res.headers.get("Allow")).toBe("POST");
  });

  it("rejects non-JSON content types (blocks cross-site form posts)", async () => {
    const res = await handleContact(post(good, { headers: { "Content-Type": "application/x-www-form-urlencoded" } }), configured, okFetch());
    expect(res.status).toBe(415);
  });

  it("rejects a foreign Origin but allows a listed one", async () => {
    const f = okFetch();
    const foreign = await handleContact(post(good, { headers: { Origin: "https://evil.example" } }), configured, f);
    expect(foreign.status).toBe(403);
    expect(f).not.toHaveBeenCalled();

    const listed = await handleContact(
      post(good, { headers: { Origin: "https://preview.example" } }),
      { ...configured, ALLOWED_ORIGINS: "https://preview.example, https://other.example" },
      f,
    );
    expect(listed.status).toBe(200);
  });

  it("rejects oversized bodies (declared and actual)", async () => {
    const big = "x".repeat(9 * 1024);
    const declared = await handleContact(post(good, { headers: { "Content-Length": String(big.length) } }), configured, okFetch());
    expect(declared.status).toBe(413);
    const actual = await handleContact(post(null, { raw: JSON.stringify({ ...good, message: big }) }), configured, okFetch());
    expect(actual.status).toBe(413);
  });

  it("rejects malformed JSON with 400", async () => {
    const res = await handleContact(post(null, { raw: "{not json" }), configured, okFetch());
    expect(res.status).toBe(400);
    expect((await read(res)).error).toBe("invalid_json");
  });

  it("returns 422 with per-field codes for invalid input", async () => {
    const res = await handleContact(post({ ...good, email: "nope", message: "" }), configured, okFetch());
    expect(res.status).toBe(422);
    expect(await read(res)).toMatchObject({ error: "validation_failed", fields: { email: "invalid_email", message: "required" } });
  });

  it("silently accepts honeypot hits and too-fast submits without sending anything", async () => {
    const f = okFetch();
    const bot = await handleContact(post({ ...good, website: "http://spam.example" }), configured, f);
    const fast = await handleContact(post({ ...good, elapsedMs: 300 }), configured, f);
    expect(bot.status).toBe(200);
    expect(fast.status).toBe(200);
    expect(f).not.toHaveBeenCalled();
  });

  it("answers 503 not_configured when mail settings are missing", async () => {
    const res = await handleContact(post(good), {}, okFetch());
    expect(res.status).toBe(503);
    expect((await read(res)).error).toBe("not_configured");
  });

  it("verifies Turnstile when TURNSTILE_SECRET_KEY is configured", async () => {
    const f = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("turnstile")) {
        return new Response(JSON.stringify({ success: false }), { status: 200 });
      }
      return new Response("{}", { status: 200 });
    });
    const missingToken = await handleContact(post(good), { ...configured, TURNSTILE_SECRET_KEY: "sec" }, f);
    expect(missingToken.status).toBe(403);
    expect((await read(missingToken)).error).toBe("captcha_failed");

    const badToken = await handleContact(
      post({ ...good, turnstileToken: "bad" }),
      { ...configured, TURNSTILE_SECRET_KEY: "sec" },
      f,
    );
    expect(badToken.status).toBe(403);
    expect((await read(badToken)).error).toBe("captcha_failed");
    expect(f).toHaveBeenCalledTimes(1);

    const passFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("turnstile")) return new Response(JSON.stringify({ success: true }), { status: 200 });
      return new Response("{}", { status: 200 });
    });
    const ok = await handleContact(
      post({ ...good, turnstileToken: "good" }),
      { ...configured, TURNSTILE_SECRET_KEY: "sec" },
      passFetch,
    );
    expect(ok.status).toBe(200);
    expect(passFetch).toHaveBeenCalledTimes(2);
  });

  it("returns 502 delivery_failed when Resend fails", async () => {
    const failFetch = vi.fn().mockResolvedValue(new Response("err", { status: 500 }));
    const res = await handleContact(post(good), configured, failFetch);
    expect(res.status).toBe(502);
    expect((await read(res)).error).toBe("delivery_failed");
  });
});