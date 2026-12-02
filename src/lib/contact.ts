/**
 * Contact-form contract shared by the browser (instant feedback) and the Pages Function
 * (the only validation that actually matters). Pure TypeScript, no DOM, no Node APIs.
 */

export const LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  message: { min: 10, max: 2000 },
  /** Hard cap for the raw request body (bytes) — far above any legitimate message. */
  bodyBytes: 8 * 1024,
  /** Submissions faster than this after the form rendered are treated as bots. */
  minFillMs: 2500,
} as const;

export type ContactField = "name" | "email" | "message";
export type FieldError = "required" | "too_short" | "too_long" | "invalid_email";
export type FieldErrors = Partial<Record<ContactField, FieldError>>;

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
}

/** What the browser sends. Extra anti-bot fields are optional so tests/clients can omit them. */
export interface ContactRequestBody extends Partial<ContactPayload> {
  /** Honeypot — real people never see or fill it. */
  website?: string;
  /** Milliseconds between the form rendering and the submit. */
  elapsedMs?: number;
  /** Cloudflare Turnstile token, when Turnstile is enabled. */
  turnstileToken?: string;
}

export type ApiErrorCode =
  | "invalid_json"
  | "invalid_content_type"
  | "payload_too_large"
  | "forbidden_origin"
  | "validation_failed"
  | "captcha_failed"
  | "not_configured"
  | "delivery_failed"
  | "method_not_allowed";

export interface ApiResponse {
  ok: boolean;
  error?: ApiErrorCode;
  fields?: FieldErrors;
}

// Pragmatic, not RFC-5322: one @, no whitespace, a dot in the domain. The mail provider is the real judge.
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
// CR/LF in a header-bound field is how mail header injection starts.
const CONTROL_RE = /[\u0000-\u001f\u007f]/;

const asTrimmed = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

export function validateContact(raw: unknown): { ok: true; value: ContactPayload } | { ok: false; errors: FieldErrors } {
  const src = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const name = asTrimmed(src.name);
  const email = asTrimmed(src.email);
  const message = asTrimmed(src.message);
  const errors: FieldErrors = {};

  if (!name) errors.name = "required";
  else if (name.length < LIMITS.name.min) errors.name = "too_short";
  else if (name.length > LIMITS.name.max) errors.name = "too_long";
  else if (CONTROL_RE.test(name)) errors.name = "required";

  if (!email) errors.email = "required";
  else if (email.length > LIMITS.email.max) errors.email = "too_long";
  else if (!EMAIL_RE.test(email) || CONTROL_RE.test(email)) errors.email = "invalid_email";

  if (!message) errors.message = "required";
  else if (message.length < LIMITS.message.min) errors.message = "too_short";
  else if (message.length > LIMITS.message.max) errors.message = "too_long";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, email, message } };
}

/** Indonesian national format (0857…) → E.164 digits without "+" (6285…), as wa.me expects. */
export function toWhatsAppNumber(local: string): string {
  const digits = local.replace(/\D/g, "");
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  return digits;
}