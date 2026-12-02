import { LIMITS, validateContact, type ApiResponse, type ContactRequestBody } from "@/lib/contact";

export interface ContactEnv {
  RESEND_API_KEY?: string;
  CONTACT_TO_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
  TURNSTILE_SECRET_KEY?: string;
  ALLOWED_ORIGINS?: string;
}

function json(status: number, body: ApiResponse, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function parseAllowedOrigins(requestUrl: string, extra?: string): Set<string> {
  const out = new Set<string>([new URL(requestUrl).origin]);
  if (extra) {
    for (const part of extra.split(",")) {
      const trimmed = part.trim();
      if (trimmed) out.add(trimmed);
    }
  }
  return out;
}

/**
 * Framework-agnostic contact submission handler used by Cloudflare Pages Functions.
 */
export async function handleContact(
  request: Request,
  env: ContactEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== "POST") {
    return json(405, { ok: false, error: "method_not_allowed" }, { Allow: "POST" });
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json(415, { ok: false, error: "invalid_content_type" });
  }

  const origin = request.headers.get("origin");
  const allowed = parseAllowedOrigins(request.url, env.ALLOWED_ORIGINS);
  if (origin && !allowed.has(origin)) {
    return json(403, { ok: false, error: "forbidden_origin" });
  }

  const declaredLen = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLen) && declaredLen > LIMITS.bodyBytes) {
    return json(413, { ok: false, error: "payload_too_large" });
  }

  const rawText = await request.text();
  if (new TextEncoder().encode(rawText).byteLength > LIMITS.bodyBytes) {
    return json(413, { ok: false, error: "payload_too_large" });
  }

  let body: ContactRequestBody;
  try {
    const parsedJson: unknown = JSON.parse(rawText);
    if (typeof parsedJson !== "object" || parsedJson === null || Array.isArray(parsedJson)) {
      return json(400, { ok: false, error: "invalid_json" });
    }
    body = parsedJson as ContactRequestBody;
  } catch {
    return json(400, { ok: false, error: "invalid_json" });
  }

  const isHoneypot = typeof body.website === "string" && body.website.trim().length > 0;
  const isTooFast = typeof body.elapsedMs === "number" && body.elapsedMs < LIMITS.minFillMs;
  if (isHoneypot || isTooFast) {
    return json(200, { ok: true });
  }

  const validated = validateContact(body);
  if (!validated.ok) {
    return json(422, { ok: false, error: "validation_failed", fields: validated.errors });
  }

  if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL || !env.CONTACT_FROM_EMAIL) {
    return json(503, { ok: false, error: "not_configured" });
  }

  if (env.TURNSTILE_SECRET_KEY) {
    const token = typeof body.turnstileToken === "string" ? body.turnstileToken.trim() : "";
    if (!token) {
      return json(403, { ok: false, error: "captcha_failed" });
    }
    try {
      const verifyRes = await fetchImpl("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET_KEY,
          response: token,
        }),
      });
      const verifyBody = (await verifyRes.json().catch(() => ({}))) as { success?: boolean };
      if (!verifyRes.ok || !verifyBody.success) {
        return json(403, { ok: false, error: "captcha_failed" });
      }
    } catch {
      return json(403, { ok: false, error: "captcha_failed" });
    }
  }

  const { name, email, message } = validated.value;
  try {
    const mailRes = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM_EMAIL,
        to: [env.CONTACT_TO_EMAIL],
        reply_to: email,
        subject: `Portfolio contact from ${name}`,
        text: `From: ${name} <${email}>\n\n${message}`,
      }),
    });
    if (!mailRes.ok) {
      return json(502, { ok: false, error: "delivery_failed" });
    }
  } catch {
    return json(502, { ok: false, error: "delivery_failed" });
  }

  return json(200, { ok: true });
}
