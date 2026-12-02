"use client";

import { useEffect, type RefObject } from "react";
import { SHOWCASE } from "@/lib/showcase-nav";

export interface UseTiltOptions {
  /** Pos "0" gets full tiltDeg; neighboring "±1" cards get light parallax; hidden cards disabled. */
  intensity: number;
  disabled: boolean;
}

const LERP = 0.16;

/**
 * Pointer-driven 3D card tilt and radial glass glare (`--tilt-rx`, `--tilt-ry`, `--mx`, `--my`)
 * updated strictly via CSSOM `element.style.setProperty` inside a settled rAF loop.
 * Suspends automatically when disabled (offscreen, tab hidden, reduced-motion, or low tier).
 */
export function useTilt(
  cardRef: RefObject<HTMLElement | null>,
  { intensity, disabled }: UseTiltOptions,
): void {
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const resetVars = () => {
      el.style.setProperty("--tilt-rx", "0deg");
      el.style.setProperty("--tilt-ry", "0deg");
      el.style.setProperty("--mx", "50%");
      el.style.setProperty("--my", "35%");
    };

    if (disabled || intensity <= 0) {
      resetVars();
      return;
    }

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!finePointer) {
      resetVars();
      return;
    }

    let rect = el.getBoundingClientRect();
    let curRx = 0;
    let curRy = 0;
    let targetRx = 0;
    let targetRy = 0;
    let curMx = 50;
    let curMy = 35;
    let targetMx = 50;
    let targetMy = 35;
    let rafId = 0;

    const refreshRect = () => {
      rect = el.getBoundingClientRect();
    };

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => refreshRect())
        : null;
    ro?.observe(el);

    const step = () => {
      curRx += (targetRx - curRx) * LERP;
      curRy += (targetRy - curRy) * LERP;
      curMx += (targetMx - curMx) * LERP;
      curMy += (targetMy - curMy) * LERP;

      el.style.setProperty("--tilt-rx", `${curRx.toFixed(2)}deg`);
      el.style.setProperty("--tilt-ry", `${curRy.toFixed(2)}deg`);
      el.style.setProperty("--mx", `${curMx.toFixed(1)}%`);
      el.style.setProperty("--my", `${curMy.toFixed(1)}%`);

      const settled =
        Math.abs(targetRx - curRx) < 0.02 &&
        Math.abs(targetRy - curRy) < 0.02 &&
        Math.abs(targetMx - curMx) < 0.1 &&
        Math.abs(targetMy - curMy) < 0.1;

      if (!settled) {
        rafId = window.requestAnimationFrame(step);
      } else {
        rafId = 0;
      }
    };

    const ensureLoop = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const onEnter = () => {
      refreshRect();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const w = Math.max(rect.width, 1);
      const h = Math.max(rect.height, 1);
      const normX = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / w - 0.5)) * 2;
      const normY = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / h - 0.5)) * 2;

      const maxDeg = SHOWCASE.tiltDeg * intensity;
      targetRy = normX * maxDeg;
      targetRx = -normY * maxDeg;
      targetMx = (normX * 0.5 + 0.5) * 100;
      targetMy = (normY * 0.5 + 0.5) * 100;
      ensureLoop();
    };

    const onLeave = () => {
      targetRx = 0;
      targetRy = 0;
      targetMx = 50;
      targetMy = 35;
      ensureLoop();
    };

    el.addEventListener("pointerenter", onEnter, { passive: true });
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      resetVars();
    };
  }, [cardRef, intensity, disabled]);
}