"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { useGovernorTier } from "@/hooks/use-governor-tier";
import { SHOWCASE_CHAPTER } from "@/lib/events";
import { SCAN } from "@/lib/showcase-reel";

interface ScanNumeralProps {
  numeral: string;
  sectionRef: RefObject<HTMLElement | null>;
  headerRef: RefObject<HTMLElement | null>;
  reducedMotion: boolean;
}

type ScanPhase = "pending" | "intro" | "active" | "static";

/**
 * Decorative Barcode Scan Numeral ("04") for Section 04 header zone.
 * Renders multi-layer barcode fill, compositor-driven scanner laser + `@property --ly`
 * trail mask, viewfinder brackets with lock-on feedback, one-time downward intro print,
 * desktop header-zone `--py` pointer laser, chapter re-scan, and QualityGovernor / visibility pausing.
 */
export function ScanNumeral({
  numeral,
  sectionRef,
  headerRef,
  reducedMotion,
}: ScanNumeralProps) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const introStartedRef = useRef(false);

  const governorTier = useGovernorTier(reducedMotion);
  const [isVisible, setIsVisible] = useState(true);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [phase, setPhase] = useState<ScanPhase>("pending");
  const [pointerActive, setPointerActive] = useState(false);
  const [sweepSeq, setSweepSeq] = useState(0);
  const [immediateSweep, setImmediateSweep] = useState(false);

  const isStatic = reducedMotion || governorTier === "low";
  const isPaused = !isVisible || isTabHidden;

  // Bind SCAN knobs onto host CSS variables without inline style attributes.
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.style.setProperty("--scan-base-alpha", String(SCAN.baseAlpha));
    el.style.setProperty("--scan-period", `${SCAN.periodSec}s`);
    el.style.setProperty("--scan-sweep", `${SCAN.sweepSec}s`);
    el.style.setProperty("--scan-tail", `${SCAN.tailPx}px`);
    el.style.setProperty("--scan-bar-period", `${SCAN.barPeriodPx}px`);
    el.style.setProperty("--scan-pointer-radius", `${SCAN.pointerRadiusPx}px`);
    el.style.setProperty("--scan-lock", `${SCAN.lockMs}ms`);
  }, []);

  // Track page visibility for zero wasted animation when tab is backgrounded.
  useEffect(() => {
    const syncVisibility = () => setIsTabHidden(document.hidden);
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, []);

  // Pause offscreen animations via IntersectionObserver and start one-time intro on first view.
  useEffect(() => {
    const sec = sectionRef.current;
    if (!sec || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => setIsVisible(Boolean(entry?.isIntersecting)),
      { threshold: 0.02 },
    );
    io.observe(sec);
    return () => io.disconnect();
  }, [sectionRef]);

  // Manage intro downward print -> bracket lock-on -> active idle sweep cycle.
  useEffect(() => {
    if (isStatic) {
      setPhase("static");
      return;
    }

    if (!isVisible) return;

    if (!introStartedRef.current) {
      introStartedRef.current = true;
      setPhase("intro");
      const timer = window.setTimeout(() => {
        setImmediateSweep(false);
        setPhase("active");
      }, Math.round(SCAN.sweepSec * 1000 + SCAN.lockMs + 80));
      return () => window.clearTimeout(timer);
    }

    setPhase((prev) => (prev === "pending" || prev === "static" ? "active" : prev));
  }, [isStatic, isVisible]);

  // Trigger extra immediate sweep when Showcase section broadcasts `showcase:chapter`.
  useEffect(() => {
    if (isStatic) return;

    const onChapterChange = () => {
      if (!isVisible || document.hidden) return;
      setImmediateSweep(true);
      setPhase("active");
      setSweepSeq((seq) => seq + 1);
    };

    window.addEventListener(SHOWCASE_CHAPTER, onChapterChange);
    return () => {
      window.removeEventListener(SHOWCASE_CHAPTER, onChapterChange);
    };
  }, [isStatic, isVisible]);

  // Desktop-only rAF `--py` pointer tracker restricted strictly to the header zone (`high` tier only).
  useEffect(() => {
    const hostEl = hostRef.current;
    const hdrEl = headerRef.current;
    if (
      !hostEl ||
      !hdrEl ||
      reducedMotion ||
      governorTier !== "high" ||
      !isVisible ||
      window.matchMedia("(pointer: coarse)").matches
    ) {
      setPointerActive(false);
      return;
    }

    let rafId = 0;
    let active = false;
    let targetPy = 0;
    let curPy = 0;
    let cachedRect = hostEl.getBoundingClientRect();

    const refreshRect = () => {
      cachedRect = hostEl.getBoundingClientRect();
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = () => {
      if (!active || document.hidden || cachedRect.height <= 0) {
        rafId = 0;
        return;
      }
      curPy += (targetPy - curPy) * 0.18;
      hostEl.style.setProperty("--py", `${curPy.toFixed(1)}px`);
      rafId = window.requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      refreshRect();
      const clamped = Math.max(0, Math.min(cachedRect.height, e.clientY - cachedRect.top));
      targetPy = clamped;
      if (!active) {
        curPy = clamped;
        active = true;
        setPointerActive(true);
        hostEl.style.setProperty("--py", `${curPy.toFixed(1)}px`);
      }
      if (!document.hidden && !rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerLeave = () => {
      active = false;
      setPointerActive(false);
      stopLoop();
    };

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else if (active && !rafId) rafId = window.requestAnimationFrame(tick);
    };

    hdrEl.addEventListener("pointermove", onPointerMove, { passive: true });
    hdrEl.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("resize", refreshRect, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopLoop();
      hdrEl.removeEventListener("pointermove", onPointerMove);
      hdrEl.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", refreshRect);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [governorTier, headerRef, isVisible, reducedMotion]);

  const showSweepLayers = !isStatic && phase !== "pending";
  const showPointerLayer = governorTier === "high" && !reducedMotion && pointerActive;

  return (
    <span
      ref={hostRef}
      className="scan-numeral"
      data-governor={governorTier}
      data-phase={phase}
      data-paused={isPaused ? "true" : "false"}
      data-immediate={immediateSweep ? "true" : "false"}
      data-pointer={showPointerLayer ? "true" : "false"}
      data-sweep-seq={sweepSeq}
      aria-hidden="true"
    >
      <span key={sweepSeq} className="scan-numeral-sweep-host">
        <span className="scan-numeral-print-clip">
          <span className="scan-numeral-glyphs">
            <span className="scan-numeral-layer scan-numeral-silhouette">{numeral}</span>
            <span className="scan-numeral-bars">{numeral}</span>
            {showSweepLayers && (
              <span className="scan-numeral-layer scan-numeral-lit">{numeral}</span>
            )}
            {showPointerLayer && (
              <span className="scan-numeral-layer scan-numeral-pointer-lit">{numeral}</span>
            )}
          </span>
        </span>

        {showSweepLayers && (
          <span className="scan-laser-mover">
            <span className="scan-laser-beam" />
          </span>
        )}

        {showPointerLayer && (
          <span className="scan-pointer-laser-mover">
            <span className="scan-pointer-laser-beam" />
          </span>
        )}

        <span className="scan-brackets">
          <span className="scan-bracket scan-bracket-tl" />
          <span className="scan-bracket scan-bracket-tr" />
          <span className="scan-bracket scan-bracket-bl" />
          <span className="scan-bracket scan-bracket-br" />
        </span>
      </span>
    </span>
  );
}
