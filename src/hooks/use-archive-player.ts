"use client";

import { useCallback, useEffect, useReducer, useState, type RefObject } from "react";
import {
  archivePlayerReducer,
  createInitialArchiveState,
  wrapArchiveIndex,
  type ArchivePlayerState,
} from "@/lib/archive-player";

export interface UseArchivePlayerOptions {
  collectionKey: string;
  srcs: readonly string[];
  containerRef: RefObject<HTMLElement | null>;
}

export interface ArchivePlayerControls {
  state: ArchivePlayerState;
  isAutoplayPaused: boolean;
  reducedMotion: boolean;
  isOffscreen: boolean;
  isTabHidden: boolean;
  next: () => void;
  prev: () => void;
  goto: (index: number) => void;
  togglePause: (paused?: boolean) => void;
  setHovered: (hovered: boolean) => void;
  setFocusedWithin: (focused: boolean) => void;
  onSegmentAnimationEnd: () => void;
}

/**
 * Orchestrates Archive Viewer frame transitions, multi-source pause signals
 * (manual, hover, focus-within, tab hidden, offscreen, reduced-motion), and
 * background preloading of the next archive frame.
 */
export function useArchivePlayer({
  collectionKey,
  srcs,
  containerRef,
}: UseArchivePlayerOptions): ArchivePlayerControls {
  const count = srcs.length;
  const [state, dispatch] = useReducer(
    archivePlayerReducer,
    { collectionKey, count },
    (init) => createInitialArchiveState(init.collectionKey, init.count),
  );

  const [hovered, setHovered] = useState(false);
  const [focusedWithin, setFocusedWithin] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [isOffscreen, setIsOffscreen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Sync collection switches cleanly so changing discipline resets to frame 1 with transition.
  useEffect(() => {
    dispatch({ type: "RESET", collectionKey, count });
  }, [collectionKey, count]);

  // Listen to visibilitychange and prefers-reduced-motion.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMq);

    const onVisibility = () => setIsTabHidden(document.hidden);
    setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      mq.removeEventListener("change", onMq);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Pause autoplay & ambient loops when the viewer is scrolled off-screen.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setIsOffscreen(!(entry?.isIntersecting ?? true));
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [containerRef]);

  // Preload the next frame using Image() whenever active frame changes.
  useEffect(() => {
    if (count <= 1) return;
    const nextIdx = wrapArchiveIndex(state.index + 1, count);
    const nextSrc = srcs[nextIdx];
    if (!nextSrc || typeof Image === "undefined") return;
    const preloader = new Image();
    preloader.decoding = "async";
    preloader.src = nextSrc;
  }, [count, state.index, srcs]);

  const next = useCallback(() => dispatch({ type: "NEXT" }), []);
  const prev = useCallback(() => dispatch({ type: "PREV" }), []);
  const goto = useCallback((index: number) => dispatch({ type: "GOTO", index }), []);
  const togglePause = useCallback(
    (paused?: boolean) => dispatch({ type: "TOGGLE_PAUSE", paused }),
    [],
  );

  const isAutoplayPaused =
    state.paused || hovered || focusedWithin || isTabHidden || isOffscreen || reducedMotion || count <= 1;

  const onSegmentAnimationEnd = useCallback(() => {
    if (isAutoplayPaused) return;
    dispatch({ type: "NEXT" });
  }, [isAutoplayPaused]);

  return {
    state,
    isAutoplayPaused,
    reducedMotion,
    isOffscreen,
    isTabHidden,
    next,
    prev,
    goto,
    togglePause,
    setHovered,
    setFocusedWithin,
    onSegmentAnimationEnd,
  };
}
