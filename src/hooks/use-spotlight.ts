"use client";

import { useEffect, type RefObject } from "react";
import { ARCHIVE } from "@/lib/archive-player";

export interface UseSpotlightOptions {
  enabled: boolean;
  paused: boolean;
  reducedMotion: boolean;
}

const LERP_FACTOR = 0.14;
const IDLE_THRESHOLD_MS = 2000;

/**
 * Tracks pointer movement inside the archive frame and writes smoothed spotlight
 * coordinates (`--sx`, `--sy`) via CSSOM `element.style.setProperty` (CSP-safe).
 * Automatically falls back to a gentle Lissajous sweep on touch devices or when idle >2s,
 * and halts completely when offscreen, tab-hidden, or reduced-motion is preferred.
 */
export function useSpotlight(
  frameRef: RefObject<HTMLElement | null>,
  { enabled, paused, reducedMotion }: UseSpotlightOptions,
): void {
  useEffect(() => {
    const el = frameRef.current;
    if (!el || !enabled || paused || reducedMotion) return;

    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let rect = el.getBoundingClientRect();
    let width = Math.max(rect.width, 1);
    let height = Math.max(rect.height, 1);

    // Sync knob defaults to CSS custom properties via CSSOM without inline style attrs.
    el.style.setProperty("--archive-spot-radius", `${ARCHIVE.spotRadius}px`);
    el.style.setProperty("--archive-dim", String(ARCHIVE.dim));

    let curX = width * 0.5;
    let curY = height * 0.5;
    let targetX = curX;
    let targetY = curY;
    let lastPointerTime = coarse ? 0 : performance.now();
    let rafId = 0;

    const refreshRect = () => {
      rect = el.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
    };

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => refreshRect())
        : null;
    ro?.observe(el);

    const onPointerEnter = () => {
      refreshRect();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || coarse) return;
      targetX = Math.max(0, Math.min(width, e.clientX - rect.left));
      targetY = Math.max(0, Math.min(height, e.clientY - rect.top));
      lastPointerTime = performance.now();
    };

    const onPointerLeave = () => {
      lastPointerTime = 0;
    };

    if (!coarse) {
      el.addEventListener("pointerenter", onPointerEnter, { passive: true });
      el.addEventListener("pointermove", onPointerMove, { passive: true });
      el.addEventListener("pointerleave", onPointerLeave, { passive: true });
    }

    const tick = (now: number) => {
      const idle = coarse || now - lastPointerTime > IDLE_THRESHOLD_MS;
      if (idle) {
        const t = now * 0.001;
        targetX = width * (0.5 + 0.22 * Math.sin(t * 0.72));
        targetY = height * (0.5 + 0.16 * Math.sin(t * 1.13));
      }

      curX += (targetX - curX) * LERP_FACTOR;
      curY += (targetY - curY) * LERP_FACTOR;

      el.style.setProperty("--sx", `${curX.toFixed(1)}px`);
      el.style.setProperty("--sy", `${curY.toFixed(1)}px`);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      if (!coarse) {
        el.removeEventListener("pointerenter", onPointerEnter);
        el.removeEventListener("pointermove", onPointerMove);
        el.removeEventListener("pointerleave", onPointerLeave);
      }
    };
  }, [frameRef, enabled, paused, reducedMotion]);
}
