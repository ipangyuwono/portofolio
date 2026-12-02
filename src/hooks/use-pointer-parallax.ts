"use client";

import { useEffect, type RefObject } from "react";
import { clamp } from "@/lib/math";

export interface UsePointerParallaxOptions {
  maxPx: number;
  disabled: boolean;
}

const LERP = 0.14;

/**
 * Writes ONE CSSOM pair (`--px`, `--py` in px) per frame onto the stage container,
 * allowing child cards to compute depth-weighted parallax via `calc(var(--px) * var(--k))` in pure CSS.
 * Stops cleanly when pointer leaves, settles, or motion is disabled.
 */
export function usePointerParallax(
  stageRef: RefObject<HTMLElement | null>,
  { maxPx, disabled }: UsePointerParallaxOptions,
): void {
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const reset = () => {
      stage.style.setProperty("--px", "0px");
      stage.style.setProperty("--py", "0px");
    };

    if (disabled || maxPx <= 0) {
      reset();
      return;
    }

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!finePointer) {
      reset();
      return;
    }

    let rect = stage.getBoundingClientRect();
    let curX = 0;
    let curY = 0;
    let targetX = 0;
    let targetY = 0;
    let rafId = 0;

    const refreshRect = () => {
      rect = stage.getBoundingClientRect();
    };

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => refreshRect())
        : null;
    ro?.observe(stage);

    const step = () => {
      curX += (targetX - curX) * LERP;
      curY += (targetY - curY) * LERP;

      stage.style.setProperty("--px", `${curX.toFixed(2)}px`);
      stage.style.setProperty("--py", `${curY.toFixed(2)}px`);

      if (Math.abs(targetX - curX) < 0.08 && Math.abs(targetY - curY) < 0.08) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };

    const ensureLoop = () => {
      if (!rafId) rafId = window.requestAnimationFrame(step);
    };

    const onEnter = () => refreshRect();

    const onMove = (e: PointerEvent) => {
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
      const ny = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
      targetX = nx * maxPx;
      targetY = ny * maxPx;
      ensureLoop();
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      ensureLoop();
    };

    stage.addEventListener("pointerenter", onEnter, { passive: true });
    stage.addEventListener("pointermove", onMove, { passive: true });
    stage.addEventListener("pointerleave", onLeave, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      stage.removeEventListener("pointerenter", onEnter);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      reset();
    };
  }, [disabled, maxPx, stageRef]);
}
