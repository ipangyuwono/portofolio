"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { Project } from "@/content/site";
import { DRIFT, driftLayout, type DriftSlot, type SafeRectPercent } from "@/lib/drift-layout";
import { clamp } from "@/lib/math";

interface UseDriftLayoutArgs {
  projects: readonly Project[];
  stageRef: RefObject<HTMLElement | null>;
  safeRef: RefObject<HTMLElement | null>;
  seed?: number;
}

interface DriftLayoutResult {
  visibleProjects: readonly Project[];
  slots: readonly DriftSlot[];
  isReady: boolean;
  isMobile: boolean;
  registerSlotRef: (index: number) => (node: HTMLLIElement | null) => void;
}

function capProjects(projects: readonly Project[], maxCards: number): readonly Project[] {
  if (projects.length <= maxCards) return projects;
  const indexed = projects.map((p, idx) => ({
    project: p,
    idx,
    yearNum: Number.parseInt(p.year, 10) || 0,
  }));
  const picked = new Set(
    [...indexed]
      .sort((a, b) => (b.yearNum !== a.yearNum ? b.yearNum - a.yearNum : a.idx - b.idx))
      .slice(0, maxCards)
      .map((item) => item.idx),
  );
  return projects.filter((_, idx) => picked.has(idx));
}

export function useDriftLayout({
  projects,
  stageRef,
  safeRef,
  seed = 2077,
}: UseDriftLayoutArgs): DriftLayoutResult {
  const slotRefs = useRef<Array<HTMLLIElement | null>>([]);
  const [metrics, setMetrics] = useState<{
    aspect: number;
    widthPx: number;
    safeRect: SafeRectPercent;
    isMobile: boolean;
  } | null>(null);

  const isMobile = metrics?.isMobile ?? false;
  const maxCards = isMobile ? DRIFT.maxCards.mobile : DRIFT.maxCards.desktop;
  const visibleProjects = useMemo(() => capProjects(projects, maxCards), [maxCards, projects]);

  const measure = useCallback(() => {
    const stage = stageRef.current;
    const safe = safeRef.current;
    if (!stage || !safe) return;

    const sRect = stage.getBoundingClientRect();
    const cRect = safe.getBoundingClientRect();
    if (sRect.width <= 0 || sRect.height <= 0) return;

    const mobile = window.innerWidth < 768 || sRect.width / sRect.height < 0.8;
    const padX = mobile ? 14 : 26;
    const padY = mobile ? 16 : 22;

    const left = clamp(((cRect.left - padX - sRect.left) / sRect.width) * 100, 4, 88);
    const right = clamp(((cRect.right + padX - sRect.left) / sRect.width) * 100, left + 10, 96);
    const top = clamp(((cRect.top - padY - sRect.top) / sRect.height) * 100, 12, 85);
    const bottom = clamp(((cRect.bottom + padY - sRect.top) / sRect.height) * 100, top + 10, 90);

    setMetrics((prev) => {
      const aspect = Number((sRect.width / sRect.height).toFixed(3));
      const widthPx = Math.round(sRect.width);
      if (
        prev &&
        Math.abs(prev.aspect - aspect) < 0.005 &&
        Math.abs(prev.widthPx - widthPx) < 4 &&
        Math.abs(prev.safeRect.left - left) < 0.5 &&
        Math.abs(prev.safeRect.top - top) < 0.5 &&
        Math.abs(prev.safeRect.right - right) < 0.5 &&
        Math.abs(prev.safeRect.bottom - bottom) < 0.5 &&
        prev.isMobile === mobile
      ) {
        return prev;
      }
      return {
        aspect,
        widthPx,
        safeRect: { left, top, right, bottom },
        isMobile: mobile,
      };
    });
  }, [safeRef, stageRef]);

  useLayoutEffect(() => {
    measure();

    let rafId = 0;
    const scheduleMeasure = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        measure();
      });
    };

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => scheduleMeasure())
        : null;
    if (stageRef.current) ro?.observe(stageRef.current);
    if (safeRef.current) ro?.observe(safeRef.current);
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    void document.fonts?.ready.then(() => scheduleMeasure());

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [measure, safeRef, stageRef]);

  const slots = useMemo(() => {
    if (!metrics) return [];
    return driftLayout(visibleProjects.length, {
      aspect: metrics.aspect,
      safeRect: metrics.safeRect,
      seed,
      stageWidthPx: metrics.widthPx,
    });
  }, [metrics, seed, visibleProjects.length]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    stage.style.setProperty("--drift-hover-scale", String(DRIFT.hoverScale));
    stage.style.setProperty("--drift-scroll-px", `${DRIFT.scrollPx}px`);
    stage.style.setProperty("--drift-count", String(visibleProjects.length));

    slots.forEach((slot, idx) => {
      const li = slotRefs.current[idx];
      if (!li) return;
      li.style.setProperty("--x", `${slot.x}%`);
      li.style.setProperty("--y", `${slot.y}%`);
      li.style.setProperty("--r", `${slot.rot}deg`);
      li.style.setProperty("--order", String(slot.order));
    });
  }, [slots, stageRef, visibleProjects.length]);

  const registerSlotRef = useCallback(
    (index: number) => (node: HTMLLIElement | null) => {
      slotRefs.current[index] = node;
    },
    [],
  );

  return {
    visibleProjects,
    slots,
    isReady: slots.length === visibleProjects.length && slots.length > 0,
    isMobile,
    registerSlotRef,
  };
}
