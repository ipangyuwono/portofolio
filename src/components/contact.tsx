"use client";

import { useEffect, useRef, useState } from "react";
import { contact, profile, SECTION_IDS, whatsappUrl, type Locale } from "@/content/site";
import { playClick, playWhoosh } from "@/lib/sound";
import { ContactForm, type ContactFormLabels } from "./contact-form";
import { ArrowUpRight } from "./icons";
import { StageClock } from "./stage-clock";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined;

export function Contact({ locale }: { locale: Locale }) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [openSignal, setOpenSignal] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [inView, setInView] = useState(false);
  const [dataIn, setDataIn] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setMounted(true);

    const el = sectionRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      setInView(true);
      setDataIn(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          setDataIn(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Dimension split pointer tracking: writes --dx (-1..1) to headline element
  useEffect(() => {
    const section = sectionRef.current;
    const headlineEl = headlineRef.current;
    if (!section || !headlineEl) return;

    if (typeof window === "undefined") return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!finePointer.matches || reducedMotion.matches || window.innerWidth < 768) {
      return;
    }

    let stageRect: DOMRect | null = null;
    let rafId: number | null = null;
    let nextDx = 0;

    const measureStage = () => {
      stageRect = section.getBoundingClientRect();
    };

    const handlePointerEnter = () => {
      measureStage();
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!stageRect || stageRect.width === 0) {
        measureStage();
        if (!stageRect || stageRect.width === 0) return;
      }
      const centerX = stageRect.left + stageRect.width / 2;
      const halfWidth = stageRect.width / 2;
      const rawDx = (e.clientX - centerX) / halfWidth;
      nextDx = Math.max(-1, Math.min(1, rawDx));

      if (rafId === null) {
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          headlineEl.style.setProperty("--dx", nextDx.toFixed(3));
        });
      }
    };

    const handlePointerLeave = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      headlineEl.style.setProperty("--dx", "0");
    };

    section.addEventListener("pointerenter", handlePointerEnter, { passive: true });
    section.addEventListener("pointermove", handlePointerMove, { passive: true });
    section.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("resize", measureStage, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      section.removeEventListener("pointerenter", handlePointerEnter);
      section.removeEventListener("pointermove", handlePointerMove);
      section.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("resize", measureStage);
    };
  }, []);

  const f = contact.form;
  const labels: ContactFormLabels = {
    name: f.name[locale],
    email: f.email[locale],
    message: f.message[locale],
    submit: f.submit[locale],
    sending: f.sending[locale],
    success: f.success[locale],
    error: f.error[locale],
    unavailable: f.unavailable[locale],
    captcha: f.captcha[locale],
    privacy: f.privacy[locale],
    fieldErrors: f.fieldErrors[locale],
    whatsappCta: contact.whatsappCta[locale],
  };
  const wa = whatsappUrl(locale);
  const headline = contact.headline[locale];
  const line1Text = headline.before.trim();
  const line2Text = `${headline.hot}${headline.after}`.trim();
  const phrases = contact.rotatingPhrases[locale];
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [displayText, setDisplayText] = useState(phrases[0] ?? "");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplayText(phrases[0] ?? "");
      return;
    }

    const currentPhrase = phrases[phraseIndex] ?? "";

    if (!isDeleting && displayText === currentPhrase) {
      const timeout = setTimeout(() => {
        setIsDeleting(true);
      }, 2200);
      return () => clearTimeout(timeout);
    }

    if (isDeleting && displayText === "") {
      setIsDeleting(false);
      setPhraseIndex((prev) => (prev + 1) % phrases.length);
      return;
    }

    const stepSpeed = isDeleting ? 25 : 45;
    const timeout = setTimeout(() => {
      setDisplayText((prev) =>
        isDeleting
          ? currentPhrase.substring(0, prev.length - 1)
          : currentPhrase.substring(0, prev.length + 1)
      );
    }, stepSpeed);

    return () => clearTimeout(timeout);
  }, [displayText, isDeleting, phraseIndex, phrases]);

  const openDrawer = () => {
    playWhoosh();
    setIsDrawerOpen(true);
    setOpenSignal((n) => n + 1);
    dialogRef.current?.showModal();
    window.requestAnimationFrame(() => {
      const nameInput = dialogRef.current?.querySelector<HTMLInputElement>('input[name="name"]');
      nameInput?.focus();
    });
  };

  const closeDrawer = () => {
    playClick();
    dialogRef.current?.close();
    setIsDrawerOpen(false);
    triggerRef.current?.focus();
  };

  const handleDialogBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const rect = dialogRef.current?.getBoundingClientRect();
    if (!rect) return;
    const isOutside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (isOutside) {
      closeDrawer();
    }
  };

  const handleDialogKeyDown = (e: React.KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeDrawer();
    }
  };

  const ctaText = contact.whatsappCta[locale];
  const ctaChars = Array.from(ctaText);

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.contact}
      data-station="contact"
      data-in={dataIn ? "true" : undefined}
      data-in-view={inView ? "true" : "false"}
      className="contact-stage relative flex min-h-[calc(100svh-6rem)] flex-col justify-center items-center py-10 sm:py-16 overflow-hidden"
      aria-labelledby="contact-stage-title"
    >
      <div className="wrap flex flex-col items-center justify-center text-center">
        {/* Soft radial void scrim behind the centered stage */}
        <div className="contact-stage-scrim max-w-5xl mx-auto flex flex-col items-center text-center">
          {/* 1. Eyebrow flanked by tiny "+" crosshairs */}
          <p className="font-mono text-xs uppercase tracking-[0.2em] sm:tracking-[0.25em] text-crimson-hi font-semibold mb-3 sm:mb-5 flex items-center justify-center gap-2.5 select-none">
            <span className="text-mute/50 select-none text-xs" aria-hidden="true">+</span>
            <span>{contact.eyebrow[locale]}</span>
            <span className="text-mute/50 select-none text-xs" aria-hidden="true">+</span>
          </p>

          {/* 2. Headline h2, two lines, dimension split ghost layers & 3-node thread */}
          <h2
            ref={headlineRef}
            id="contact-stage-title"
            className="display contact-stage-headline mb-4 sm:mb-6 text-center text-bone"
          >
            <span
              className="contact-headline-line block relative"
              data-text={line1Text}
            >
              {line1Text}
            </span>
            <span
              className="contact-headline-line block relative"
              data-text={line2Text}
            >
              <span className="contact-hot-word inline-block relative">
                {headline.hot}
              </span>
              {headline.after}
            </span>
          </h2>

          {/* Subtitle: Typewriter rotating focus areas with prominent mono typography */}
          <div
            className="min-h-[2.5rem] sm:min-h-[3rem] md:min-h-[3.5rem] flex items-center justify-center mb-8 sm:mb-10 text-center select-none px-2"
            aria-label={contact.description[locale]}
          >
            <p className="font-mono text-sm xs:text-base sm:text-xl md:text-2xl tracking-tight sm:tracking-normal text-bone flex items-center justify-center flex-wrap gap-0.5" aria-hidden="true">
              <span className="text-volt font-bold select-none text-xs sm:text-base md:text-lg mr-1 sm:mr-1.5">❯</span>
              <span className="text-bone font-semibold">{displayText}</span>
              <span className="inline-block w-2 sm:w-2.5 h-4 sm:h-5 md:h-6 bg-crimson-hi animate-pulse ml-1 align-middle" />
            </p>
          </div>

          {/* 3. Actions: Chamfered orbital-beam WhatsApp CTA */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-8 sm:mb-10">
            <span className="contact-cta-wrap">
              <span className="contact-cta-corner contact-cta-corner-tr" aria-hidden="true" />
              <span className="contact-cta-corner contact-cta-corner-bl" aria-hidden="true" />
              <span className="contact-cta-shell">
                <span className="contact-cta-beam" aria-hidden="true" />
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-cta-btn"
                  onClick={() => playClick()}
                >
                  <span className="contact-cta-sheen" aria-hidden="true" />
                  <span className="sr-only">{ctaText}</span>
                  <span className="contact-cta-roll" aria-hidden="true">
                    {ctaChars.map((char, cIdx) => (
                      <span key={cIdx} className="char-slot">
                        <span className="char-primary">{char === " " ? "\u00A0" : char}</span>
                        <span className="char-clone">{char === " " ? "\u00A0" : char}</span>
                      </span>
                    ))}
                  </span>
                  <ArrowUpRight className="arrow contact-cta-arrow" />
                </a>
              </span>
            </span>
          </div>

          {/* 4. Clock row: JKT / TYO / UTC */}
          <div className="w-full max-w-md mx-auto">
            <StageClock />
          </div>
        </div>
      </div>

      {/* Native <dialog> drawer */}
      <dialog
        ref={dialogRef}
        className="contact-drawer"
        aria-labelledby="contact-drawer-title"
        aria-modal="true"
        onCancel={(e) => {
          e.preventDefault();
          closeDrawer();
        }}
        onKeyDown={handleDialogKeyDown}
        onClick={handleDialogBackdropClick}
      >
        <div className="contact-drawer-inner flex flex-col h-full bg-void text-bone">
          {/* Drawer HUD header with close button */}
          <div className="flex shrink-0 items-center justify-between border-b border-line/40 px-6 py-5">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-crimson-hi font-bold">
                {contact.eyebrow[locale]}
              </p>
              <h3 id="contact-drawer-title" className="font-display font-bold text-xl text-bone mt-1">
                {contact.drawerTitle[locale]}
              </h3>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              className="btn p-2 text-mute hover:text-bone hover:border-crimson"
              aria-label={contact.drawerClose[locale]}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          {/* Scrollable form body */}
          <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
            <ContactForm
              labels={labels}
              whatsappHref={wa}
              turnstileSiteKey={TURNSTILE_SITE_KEY}
              openSignal={openSignal}
              isOpen={isDrawerOpen}
            />
          </div>
        </div>
      </dialog>
    </section>
  );
}