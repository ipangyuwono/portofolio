"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  LIMITS,
  validateContact,
  type ApiResponse,
  type ContactField,
  type FieldError,
  type FieldErrors,
} from "@/lib/contact";
import { playClick, playSuccess } from "@/lib/sound";
import { Turnstile } from "./turnstile";

export interface ContactFormLabels {
  name: string;
  email: string;
  message: string;
  submit: string;
  sending: string;
  success: string;
  error: string;
  unavailable: string;
  captcha: string;
  privacy: string;
  fieldErrors: Record<FieldError, string>;
  whatsappCta: string;
}

export interface ContactFormProps {
  labels: ContactFormLabels;
  whatsappHref: string;
  turnstileSiteKey?: string;
  openSignal?: number;
  isOpen?: boolean;
}

type Status = "idle" | "sending" | "success" | "error" | "unavailable" | "captcha";

const ENDPOINT = "/api/contact";
const ACCESS_KEY = process.env.NEXT_PUBLIC_FORM_ACCESS_KEY;

export function ContactForm({
  labels,
  whatsappHref,
  turnstileSiteKey,
  openSignal,
  isOpen,
}: ContactFormProps) {
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  const shownAt = useRef(0);
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [token, setToken] = useState("");
  const [resets, setResets] = useState(0);

  useEffect(() => {
    shownAt.current = Date.now();
  }, [openSignal]);

  const id = (f: string) => `${uid}-${f}`;
  const sending = status === "sending";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    playClick();

    const data = new FormData(e.currentTarget);
    const values = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
    };
    const parsed = validateContact(values);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      setStatus("idle");
      const first = (["name", "email", "message"] as ContactField[]).find((f) => parsed.errors[f]);
      if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    if (turnstileSiteKey && !token) {
      setStatus("captcha");
      return;
    }

    setErrors({});
    setStatus("sending");

    try {
      if (ACCESS_KEY) {
        // Direct static form submission via Web3Forms endpoint for static hosts
        const res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            access_key: ACCESS_KEY,
            name: parsed.value.name,
            email: parsed.value.email,
            message: parsed.value.message,
            subject: `Portfolio Transmission from ${parsed.value.name}`,
            botcheck: Boolean(data.get("website")),
          }),
        });

        if (res.ok) {
          form.current?.reset();
          playSuccess();
          setStatus("success");
        } else {
          setStatus("error");
        }
      } else {
        // Cloudflare Pages Functions / Local API handler
        const res = await fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...parsed.value,
            website: String(data.get("website") ?? ""),
            elapsedMs: Date.now() - shownAt.current,
            turnstileToken: token || undefined,
          }),
        });
        const body = (await res.json().catch(() => ({}))) as ApiResponse;

        if (res.ok && body.ok) {
          form.current?.reset();
          playSuccess();
          setStatus("success");
        } else if (res.status === 422 && body.fields) {
          setErrors(body.fields);
          setStatus("idle");
        } else if (res.status === 503 || res.status === 404 || res.status === 405) {
          setStatus("unavailable");
        } else if (body.error === "captcha_failed") {
          setStatus("captcha");
        } else {
          setStatus("error");
        }
      }
    } catch {
      setStatus("error");
    } finally {
      setToken("");
      setResets((n) => n + 1);
    }
  }

  const fieldError = (f: ContactField) => (errors[f] ? labels.fieldErrors[errors[f]!] : undefined);
  const common = (f: ContactField) => ({
    id: id(f),
    name: f,
    "aria-invalid": errors[f] ? (true as const) : undefined,
    "aria-describedby": errors[f] ? `${id(f)}-err` : undefined,
    disabled: sending,
  });

  const message =
    status === "success"
      ? labels.success
      : status === "error"
      ? labels.error
      : status === "unavailable"
      ? labels.unavailable
      : status === "captcha"
      ? labels.captcha
      : "";

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="panel grid gap-7 p-6 md:p-9" aria-busy={sending}>
      <div className="field">
        <label htmlFor={id("name")}>{labels.name}</label>
        <input {...common("name")} type="text" autoComplete="name" maxLength={LIMITS.name.max} required />
        {fieldError("name") && (
          <p id={`${id("name")}-err`} className="field-error">
            {fieldError("name")}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor={id("email")}>{labels.email}</label>
        <input {...common("email")} type="email" autoComplete="email" inputMode="email" maxLength={LIMITS.email.max} required />
        {fieldError("email") && (
          <p id={`${id("email")}-err`} className="field-error">
            {fieldError("email")}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor={id("message")}>{labels.message}</label>
        <textarea {...common("message")} rows={5} maxLength={LIMITS.message.max} required />
        {fieldError("message") && (
          <p id={`${id("message")}-err`} className="field-error">
            {fieldError("message")}
          </p>
        )}
      </div>

      {/* Honeypot field */}
      <div className="hp" aria-hidden="true">
        <label htmlFor={id("website")}>Website</label>
        <input id={id("website")} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {isOpen !== false && turnstileSiteKey && (
        <Turnstile siteKey={turnstileSiteKey} onToken={setToken} resetSignal={resets} />
      )}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <button
          type="submit"
          className="btn btn-primary disabled:cursor-wait disabled:opacity-70 font-mono tracking-wider"
          disabled={sending}
        >
          {sending ? "TRANSMITTING..." : labels.submit}
        </button>
        <p className="text-sm text-mute">{labels.privacy}</p>
      </div>

      {/* Status Announcement Area */}
      <div role="status" aria-live="polite" className="min-h-6 text-[0.95rem] font-mono">
        {status === "success" && (
          <div className="rounded border border-volt/60 bg-volt/10 p-3 text-bone">
            <p className="text-volt font-bold text-xs uppercase tracking-widest mb-1">
              [ 200 OK ] // MESSAGE TRANSMITTED
            </p>
            <p className="text-sm text-bone">{message}</p>
          </div>
        )}
        {status !== "success" && message && (
          <p className="text-crimson-hi text-sm">
            {message}
            {(status === "unavailable" || status === "error") && (
              <>
                {" "}
                <a className="link-line underline underline-offset-4" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                  {labels.whatsappCta}
                </a>
              </>
            )}
          </p>
        )}
      </div>
    </form>
  );
}