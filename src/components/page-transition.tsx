"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SECTION_IDS, type Locale } from "@/content/site";
import { STATIONS } from "@/three/config";

export interface SectionMeta {
  id: string;
  stationId: string;
  code: string;
  label: Record<Locale, string>;
  statusName: Record<Locale, string>;
}

/**
 * Transition sections: 02 About, 03 Work, 04 Showcase, 05 Others, 06 Contact.
 * Explicit requirement: Home / back-to-top does NOT use loading overlay.
 */
export const TRANSITION_SECTIONS: Record<string, SectionMeta> = {
  [SECTION_IDS.about]: {
    id: SECTION_IDS.about,
    stationId: "about",
    code: "02",
    label: { id: "TENTANG", en: "ABOUT", ja: "概要" },
    statusName: { id: "Tentang", en: "About", ja: "概要" },
  },
  [SECTION_IDS.work]: {
    id: SECTION_IDS.work,
    stationId: "work",
    code: "03",
    label: { id: "KARYA", en: "WORK", ja: "制作実績" },
    statusName: { id: "Karya", en: "Work", ja: "制作実績" },
  },
  [SECTION_IDS.showcase]: {
    id: SECTION_IDS.showcase,
    stationId: "showcase",
    code: "04",
    label: { id: "SHOWCASE", en: "SHOWCASE", ja: "ショーケース" },
    statusName: { id: "Showcase", en: "Showcase", ja: "ショーケース" },
  },
  others: {
    id: "others",
    stationId: "others",
    code: "05",
    label: { id: "LAINNYA", en: "OTHER", ja: "その他" },
    statusName: { id: "Lainnya", en: "Other", ja: "その他" },
  },
  lab: {
    id: "others",
    stationId: "others",
    code: "05",
    label: { id: "LAINNYA", en: "OTHER", ja: "その他" },
    statusName: { id: "Lainnya", en: "Other", ja: "その他" },
  },
  [SECTION_IDS.contact]: {
    id: SECTION_IDS.contact,
    stationId: "contact",
    code: "06",
    label: { id: "KONTAK", en: "CONTACT", ja: "連絡先" },
    statusName: { id: "Kontak", en: "Contact", ja: "連絡先" },
  },
};

export function buildLoadingStatusMessage(meta: SectionMeta, locale: Locale): string {
  const name = meta.statusName[locale];
  if (locale === "ja") return `${name}を読み込み中`;
  if (locale === "en") return `Loading ${name}`;
  return `Memuat ${name}`;
}

const LOADING_CHARS = ["L", "O", "A", "D", "I", "N", "G"] as const;

function jumpScrollToStation(targetEl: HTMLElement): void {
  const slide = targetEl.closest<HTMLElement>(".horizontal-slide");
  const panorama = document.querySelector<HTMLElement>("[data-horizontal-panorama]");
  const track = document.querySelector<HTMLElement>("[data-horizontal-track]");

  if (slide && panorama && track) {
    const pinContainer = panorama.closest<HTMLElement>(".pin-spacer") || panorama;
    const scrollY = window.scrollY;
    const panoramaTop = pinContainer.getBoundingClientRect().top + scrollY;
    const scrollDist = Math.max(0, track.scrollWidth - window.innerWidth);
    const slides = Array.from(track.querySelectorAll(".horizontal-slide"));
    const slideIndex = slides.indexOf(slide);
    const totalSlides = slides.length;
    const fraction = totalSlides > 1 ? slideIndex / (totalSlides - 1) : 0;
    const targetScroll = panoramaTop + fraction * scrollDist;

    window.scrollTo({ top: targetScroll, behavior: "instant" });
  } else {
    targetEl.scrollIntoView({ behavior: "instant", block: "start" });
  }
}

export function PageTransition({ locale }: { locale: Locale }) {
  const [active, setActive] = useState(false);
  const [currentMeta, setCurrentMeta] = useState<SectionMeta | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  const isTransitioningRef = useRef(false);
  const currentTargetRef = useRef<string | null>(null);
  const timeoutsRef = useRef<number[]>([]);

  const cancelOrSkip = useCallback(() => {
    if (!isTransitioningRef.current || !currentTargetRef.current) return;
    const targetId = currentTargetRef.current;

    // Clear all scheduled timeouts immediately
    timeoutsRef.current.forEach((t) => window.clearTimeout(t));
    timeoutsRef.current = [];

    // Jump scroll immediately
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      jumpScrollToStation(targetEl);
      const heading = targetEl.querySelector<HTMLElement>("h1, h2") || targetEl;
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }

    // Cancel 3D fly-to tension
    (window as unknown as { __weaveCancelFlyTo?: () => void }).__weaveCancelFlyTo?.();

    // Reset overlay & classes
    document.body.classList.remove("page-transitioning");
    setActive(false);
    setCurrentMeta(null);
    window.history.pushState(null, "", `#${targetId}`);
    isTransitioningRef.current = false;
    currentTargetRef.current = null;
  }, []);

  const startTransition = useCallback(
    (targetId: string) => {
      // Ignore consecutive clicks while transitioning
      if (isTransitioningRef.current) return;

      // Home / top is explicitly excluded from loading transition
      if (targetId === "top" || targetId === SECTION_IDS.hero) return;

      const meta = TRANSITION_SECTIONS[targetId];
      if (!meta) return;

      const realId = meta.id;
      const targetEl = document.getElementById(realId);
      if (!targetEl) return;

      // Reduced motion, WebGL failed, or no JS: jump directly as normal anchor
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const webglFailed = document.documentElement.dataset.webglFailed === "true";
      if (reducedMotion || webglFailed) {
        jumpScrollToStation(targetEl);
        const heading = targetEl.querySelector<HTMLElement>("h1, h2") || targetEl;
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
        window.history.pushState(null, "", `#${realId}`);
        return;
      }

      isTransitioningRef.current = true;
      currentTargetRef.current = realId;
      setCurrentMeta(meta);
      setStatusMessage(buildLoadingStatusMessage(meta, locale));
      setActive(true);

      // Phase a: Old content fades out, letters L-O-A-D-I-N-G rise from below (jeda ±60ms per huruf)
      document.body.classList.add("page-transitioning");

      // Phase b (at t = 700ms): Screen is fully occluded, letters held. Jump scroll and fly 3D camera
      const t1 = window.setTimeout(() => {
        // Jump scroll instantly while screen is occluded
        jumpScrollToStation(targetEl);

        // Fly 3D camera to target station with web tension surge
        const station = STATIONS.find((s) => s.id === meta.stationId);
        if (station) {
          (window as unknown as { __weaveFlyTo?: (t: number, ms?: number) => void }).__weaveFlyTo?.(
            station.t,
            420
          );
        }
        window.history.pushState(null, "", `#${realId}`);
      }, 700);

      // Phase c (at t = 950ms): Overlay begins exiting (fades out over ~250ms), content reveals
      const t2 = window.setTimeout(() => {
        document.body.classList.remove("page-transitioning");
        setActive(false);

        // Content reveal in target section: heading lines enter via mask, then lead words
        const lines = targetEl.querySelectorAll<HTMLElement>("[data-heading-mask] .line-inner");
        const words = targetEl.querySelectorAll<HTMLElement>("[data-scroll-scrub] .scroll-word");

        void import("@/lib/gsap").then(({ gsap }) => {
          if (lines.length) {
            gsap.fromTo(
              lines,
              { yPercent: 105 },
              { yPercent: 0, stagger: 0.08, duration: 0.35, ease: "power2.out" }
            );
          }
          if (words.length) {
            gsap.fromTo(
              words,
              { opacity: 0.2 },
              { opacity: 1, stagger: 0.02, duration: 0.3, ease: "none" }
            );
          }
        });
      }, 950);

      // Total ±1.2s: focus section heading (tabindex=-1) & unlock transition
      const t3 = window.setTimeout(() => {
        const heading = targetEl.querySelector<HTMLElement>("h1, h2") || targetEl;
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
        isTransitioningRef.current = false;
        currentTargetRef.current = null;
        setCurrentMeta(null);
      }, 1200);

      timeoutsRef.current = [t1, t2, t3];
    },
    [locale]
  );

  useEffect(() => {
    // Expose for Command Palette and programmatic triggers
    (window as unknown as { __startSectionTransition?: (id: string) => void }).__startSectionTransition =
      startTransition;

    const onAnchorClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link) return;
      const href = link.getAttribute("href");
      if (!href || href === "#") return;
      const targetId = href.slice(1);

      // Only transition for About, Work, Showcase, Others, Contact (Home excluded)
      if (targetId in TRANSITION_SECTIONS) {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const webglFailed = document.documentElement.dataset.webglFailed === "true";
        if (!reducedMotion && !webglFailed) {
          e.preventDefault();
          startTransition(targetId);
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isTransitioningRef.current) {
        cancelOrSkip();
      }
    };

    document.addEventListener("click", onAnchorClick);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      window.removeEventListener("keydown", onKeyDown);
      delete (window as unknown as { __startSectionTransition?: unknown }).__startSectionTransition;
      timeoutsRef.current.forEach((t) => window.clearTimeout(t));
      document.body.classList.remove("page-transitioning");
    };
  }, [startTransition, cancelOrSkip]);

  return (
    <>
      {/* Live status announcement for screen readers (single announcement: "Memuat Tentang", not character spelling) */}
      <div role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </div>

      {/* Visual Transition Overlay */}
      <div
        className="section-transition-overlay"
        aria-hidden="true"
        data-active={active}
        onClick={cancelOrSkip}
      >
        {/* Thin top loader line */}
        <div className="transition-loader-line" />

        <div className="transition-center-box">
          {/* "LOADING" appearing character by character through masks (aria-hidden) */}
          <div className="loading-letters" aria-hidden="true">
            {LOADING_CHARS.map((char, idx) => (
              <span key={idx} className="loading-char-mask">
                <span className="loading-char-inner">{char}</span>
              </span>
            ))}
          </div>

          {/* Small label "02 / TENTANG" below "LOADING" */}
          {currentMeta && (
            <div className="loading-sublabel">
              <span className="text-crimson-hi font-bold">{currentMeta.code}</span>
              <span className="text-line">/</span>
              <span className="text-bone tracking-widest">{currentMeta.label[locale]}</span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}