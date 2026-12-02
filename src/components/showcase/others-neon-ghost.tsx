"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { useGovernorTier } from "@/hooks/use-governor-tier";
import { GHOST } from "@/lib/showcase-nav";

interface Props {
  numeral: string;
  sectionRef: RefObject<HTMLElement | null>;
  reducedMotion: boolean;
}

/**
 * Multi-layer Neon Outline Ghost Numeral ("05") for Section 05.
 * Decorative only (`aria-hidden`), CSP-clean (no inline style attributes),
 * and gated by QualityGovernor tier, IntersectionObserver, visibilitychange, and reduced-motion.
 */
export function OthersNeonGhost({ numeral, sectionRef, reducedMotion }: Props) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const lightRef = useRef<HTMLSpanElement>(null);
  const governorTier = useGovernorTier(reducedMotion);
  const [isVisible, setIsVisible] = useState(false);

  // Sync GHOST knob values to CSS custom properties via setProperty (CSP-safe)
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.style.setProperty("--ghost-stroke-px", `${GHOST.strokePx}px`);
    el.style.setProperty("--ghost-stroke-alpha", String(GHOST.strokeAlpha));
    el.style.setProperty("--ghost-glow-px", `${GHOST.glowPx}px`);
    el.style.setProperty("--ghost-bloom-alpha", String(GHOST.bloomAlpha));
    el.style.setProperty("--ghost-breath-s", `${GHOST.breathSeconds}s`);
    el.style.setProperty("--ghost-light-radius", GHOST.lightRadius);
  }, []);

  // Pause bloom & pointer light when section is offscreen
  useEffect(() => {
    const sec = sectionRef.current;
    if (!sec || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setIsVisible(entry?.isIntersecting ?? false),
      { threshold: 0.02 },
    );
    io.observe(sec);
    return () => io.disconnect();
  }, [sectionRef]);

  // Desktop-only rAF pointer light with 2s idle Lissajous drift (high tier + !reducedMotion + visible)
  useEffect(() => {
    const lightEl = lightRef.current;
    const sec = sectionRef.current;
    if (
      !lightEl ||
      !sec ||
      reducedMotion ||
      governorTier !== "high" ||
      !isVisible ||
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }

    let rafId = 0;
    let pointerInside = false;
    let lastMoveMs = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let initialized = false;
    let cachedRect = lightEl.getBoundingClientRect();

    const refreshRect = () => {
      cachedRect = lightEl.getBoundingClientRect();
      if (!initialized && cachedRect.width > 0) {
        curX = cachedRect.width * 0.35;
        curY = cachedRect.height * 0.35;
        targetX = curX;
        targetY = curY;
        initialized = true;
      }
    };
    refreshRect();

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      cachedRect = lightEl.getBoundingClientRect();
      pointerInside = true;
      lastMoveMs = performance.now();
      targetX = e.clientX - cachedRect.left;
      targetY = e.clientY - cachedRect.top;
    };

    const onPointerLeave = () => {
      pointerInside = false;
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      if (!initialized) refreshRect();

      const usePointer = pointerInside && now - lastMoveMs < 2000;
      if (!usePointer && cachedRect.width > 0) {
        const t = now * 0.001;
        const cx = cachedRect.width * 0.42;
        const cy = cachedRect.height * 0.45;
        targetX = cx + Math.sin(t * 0.72) * (cachedRect.width * 0.24);
        targetY = cy + Math.cos(t * 0.53) * (cachedRect.height * 0.22);
      }

      curX += (targetX - curX) * 0.12;
      curY += (targetY - curY) * 0.12;

      lightEl.style.setProperty("--gx", `${curX.toFixed(1)}px`);
      lightEl.style.setProperty("--gy", `${curY.toFixed(1)}px`);

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!document.hidden && !rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    sec.addEventListener("pointermove", onPointerMove, { passive: true });
    sec.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("resize", refreshRect, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    startLoop();

    return () => {
      stopLoop();
      sec.removeEventListener("pointermove", onPointerMove);
      sec.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", refreshRect);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [governorTier, isVisible, reducedMotion, sectionRef]);

  const showBloom = governorTier !== "low";
  const showDimSplit = GHOST.dimSplit && governorTier !== "low";
  const showPointerLight = governorTier === "high" && !reducedMotion;

  return (
    <span
      ref={hostRef}
      className="others-ghost-numeral hidden md:block"
      data-governor={governorTier}
      data-visible={isVisible ? "true" : "false"}
      aria-hidden="true"
    >
      {showBloom && <span className="others-ghost-bloom" />}
      <span className="others-ghost-layer others-ghost-glow">{numeral}</span>
      {showDimSplit && (
        <span className="others-ghost-layer others-ghost-dim">{numeral}</span>
      )}
      <span className="others-ghost-base">{numeral}</span>
      {showPointerLight && (
        <span ref={lightRef} className="others-ghost-layer others-ghost-light">
          {numeral}
        </span>
      )}
    </span>
  );
}