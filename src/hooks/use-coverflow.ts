"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  formatShowcaseHash,
  nextShowcaseIndex,
  parseShowcaseHash,
  prevShowcaseIndex,
  SHOWCASE,
  wrapShowcaseIndex,
} from "@/lib/showcase-nav";

export interface UseCoverflowOptions {
  slugs: readonly string[];
  enableDeepLink?: boolean;
  deepLinkKey?: string;
}

export interface CoverflowController {
  activeIndex: number;
  openIndex: number | null;
  lastTriggerIndexRef: React.MutableRefObject<number | null>;
  didDragRef: React.MutableRefObject<boolean>;
  next: () => void;
  prev: () => void;
  goto: (index: number) => void;
  openDialog: (index: number) => void;
  closeDialog: () => void;
  stepDialog: (dir: 1 | -1) => void;
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerCancel: () => void;
  bindWheelTarget: (node: HTMLElement | null) => () => void;
}

const WHEEL_COOLDOWN_MS = 280;

/**
 * Coordinates 3D Coverflow index state, swipe drag thresholds, dominant horizontal
 * wheel stepping (letting vertical wheel pass cleanly to page scroll), and URL deep links.
 */
export function useCoverflow({
  slugs,
  enableDeepLink = SHOWCASE.deepLink,
  deepLinkKey = "karya",
}: UseCoverflowOptions): CoverflowController {
  const count = slugs.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const lastTriggerIndexRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const lastWheelAt = useRef(0);

  const syncHash = useCallback(
    (slug: string | null) => {
      if (!enableDeepLink || typeof window === "undefined") return;
      const targetHash = slug ? formatShowcaseHash(slug, deepLinkKey) : "";
      const targetUrl = targetHash || window.location.pathname + window.location.search;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, "", targetUrl);
      }
    },
    [deepLinkKey, enableDeepLink],
  );

  // Sync URL hash `#<deepLinkKey>/<slug>` on initial mount when matching item exists.
  useEffect(() => {
    if (!enableDeepLink || typeof window === "undefined") return;
    const slug = parseShowcaseHash(window.location.hash, deepLinkKey);
    if (!slug) return;
    const matched = slugs.indexOf(slug);
    if (matched >= 0) {
      setActiveIndex(matched);
      setOpenIndex(matched);
      lastTriggerIndexRef.current = matched;
    }
  }, [deepLinkKey, enableDeepLink, slugs]);

  const next = useCallback(() => {
    setActiveIndex((cur) => nextShowcaseIndex(cur, count));
  }, [count]);

  const prev = useCallback(() => {
    setActiveIndex((cur) => prevShowcaseIndex(cur, count));
  }, [count]);

  const goto = useCallback(
    (index: number) => {
      setActiveIndex(wrapShowcaseIndex(index, count));
    },
    [count],
  );

  const openDialog = useCallback(
    (index: number) => {
      const wrapped = wrapShowcaseIndex(index, count);
      const slug = slugs[wrapped];
      if (!slug) return;
      lastTriggerIndexRef.current = wrapped;
      setActiveIndex(wrapped);
      setOpenIndex(wrapped);
      syncHash(slug);
    },
    [count, slugs, syncHash],
  );

  const closeDialog = useCallback(() => {
    setOpenIndex(null);
    syncHash(null);
  }, [syncHash]);

  const stepDialog = useCallback(
    (dir: 1 | -1) => {
      if (openIndex === null || count <= 1) return;
      const target = dir > 0 ? nextShowcaseIndex(openIndex, count) : prevShowcaseIndex(openIndex, count);
      const slug = slugs[target];
      setActiveIndex(target);
      setOpenIndex(target);
      lastTriggerIndexRef.current = target;
      if (slug) syncHash(slug);
    },
    [count, openIndex, slugs, syncHash],
  );

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    didDragRef.current = false;
    dragStart.current = { x: e.clientX, y: e.clientY };
  }, []);

  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const start = dragStart.current;
      dragStart.current = null;
      if (!start || count <= 2) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.abs(dx) >= SHOWCASE.dragPx && Math.abs(dx) > Math.abs(dy)) {
        didDragRef.current = true;
        if (dx < 0) next();
        else prev();
        window.setTimeout(() => {
          didDragRef.current = false;
        }, 60);
      }
    },
    [count, next, prev],
  );

  const onPointerCancel = useCallback(() => {
    dragStart.current = null;
  }, []);

  // Only consume strictly dominant horizontal wheel deltas; vertical scroll passes untouched.
  const bindWheelTarget = useCallback(
    (node: HTMLElement | null) => {
      if (!node || count <= 2) return () => {};
      const onWheel = (e: WheelEvent) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 18) {
          return;
        }
        e.preventDefault();
        const now = performance.now();
        if (now - lastWheelAt.current < WHEEL_COOLDOWN_MS) return;
        lastWheelAt.current = now;
        if (e.deltaX > 0) next();
        else prev();
      };
      node.addEventListener("wheel", onWheel, { passive: false });
      return () => node.removeEventListener("wheel", onWheel);
    },
    [count, next, prev],
  );

  return {
    activeIndex,
    openIndex,
    lastTriggerIndexRef,
    didDragRef,
    next,
    prev,
    goto,
    openDialog,
    closeDialog,
    stepDialog,
    onPointerDown,
    onPointerUp,
    onPointerCancel,
    bindWheelTarget,
  };
}