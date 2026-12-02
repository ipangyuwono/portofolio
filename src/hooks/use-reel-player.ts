"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { ReelChapter } from "@/content/site";
import { REEL } from "@/lib/showcase-reel";
import { pickInitialTier, TIERS } from "@/three/governor";

interface UseReelPlayerArgs {
  sectionRef: RefObject<HTMLElement | null>;
  activeChapter: ReelChapter;
  theaterOpen: boolean;
}

export interface ReelPlayerState {
  videoRef: RefObject<HTMLVideoElement | null>;
  playing: boolean;
  hasInteracted: boolean;
  currentTime: number;
  duration: number;
  videoError: boolean;
  isInView: boolean;
  reducedMotion: boolean;
  lowTier: boolean;
  saveData: boolean;
  canAutoplay: boolean;
  canPlayVideo: boolean;
  togglePlay: () => void;
  pauseVideo: () => void;
  markInteracted: () => void;
  bindProgressEl: (el: HTMLElement | null) => void;
  onVideoLoadedMetadata: () => void;
  onVideoTimeUpdate: () => void;
  onVideoPlay: () => void;
  onVideoPause: () => void;
  onVideoError: () => void;
}

/** Evaluates motion preferences, Data Saver, and QualityGovernor tier on demand. */
function readEnvFlags() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const saveData = Boolean(nav.connection?.saveData);
  const tierIdx = pickInitialTier({
    cores: nav.hardwareConcurrency,
    memoryGb: nav.deviceMemory,
    saveData,
    coarsePointer: coarse,
    width: window.innerWidth,
    reducedMotion,
  });
  const initialTier = TIERS[tierIdx]?.name ?? "high";
  const attrTier = document.documentElement.dataset.tier;
  const lowTier = initialTier === "low" || attrTier === "low";
  return { reducedMotion, lowTier, saveData };
}

/**
 * Coordinates single active HTML5 `<video>` playback, `IntersectionObserver` visibility gating,
 * QualityGovernor / reduced-motion / SaveData gating, and smooth rAF `--progress` updates.
 */
export function useReelPlayer({
  sectionRef,
  activeChapter,
  theaterOpen,
}: UseReelPlayerArgs): ReelPlayerState {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const progressElsRef = useRef<Set<HTMLElement>>(new Set());

  const [playing, setPlaying] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [env, setEnv] = useState({ reducedMotion: false, lowTier: false, saveData: false });

  const isVideoChapter = activeChapter.type === "video";
  const isPlaceholderVideo = Boolean(activeChapter.media.placeholder);
  const canPlayVideo = isVideoChapter && !isPlaceholderVideo && !videoError;
  const canAutoplay =
    canPlayVideo &&
    isInView &&
    !isTabHidden &&
    !env.reducedMotion &&
    !env.lowTier &&
    !env.saveData;

  const writeProgressCssVar = useCallback((ratio: number) => {
    const safe = Math.min(1, Math.max(0, Number.isFinite(ratio) ? ratio : 0));
    const value = safe.toFixed(4);
    for (const el of progressElsRef.current) {
      el.style.setProperty("--progress", value);
    }
  }, []);

  const bindProgressEl = useCallback(
    (el: HTMLElement | null) => {
      if (!el) return;
      progressElsRef.current.add(el);
      const vid = videoRef.current;
      if (activeChapter.type === "video") {
        const ratio = vid && vid.duration > 0 ? vid.currentTime / vid.duration : 0;
        el.style.setProperty("--progress", Math.min(1, Math.max(0, ratio)).toFixed(4));
      } else {
        el.style.setProperty("--progress", "1");
      }
    },
    [activeChapter.type],
  );

  // Sync reduced-motion, QualityGovernor tier mutations, and page visibility.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncEnv = () => setEnv(readEnvFlags());
    syncEnv();
    mq.addEventListener("change", syncEnv);

    const observer = new MutationObserver(syncEnv);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-tier"],
    });

    const syncVisibility = () => setIsTabHidden(document.hidden);
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);

    return () => {
      mq.removeEventListener("change", syncEnv);
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  // Track section visibility (auto-pause video and reset Live Lab offscreen).
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setIsInView(entry.isIntersecting && entry.intersectionRatio >= REEL.ioThreshold);
      },
      { threshold: [0, 0.1, REEL.ioThreshold, 0.6] },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [sectionRef]);

  // Reset timeline counters & error state when active chapter changes.
  useEffect(() => {
    setPlaying(false);
    setVideoError(false);
    setCurrentTime(0);
    setDuration(0);
    writeProgressCssVar(activeChapter.type === "video" ? 0 : 1);
  }, [activeChapter.id, activeChapter.type, writeProgressCssVar]);

  // Enforce immediate pause when offscreen, tab hidden, Theater modal open, or non-playable chapter.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    if (!isVideoChapter || !isInView || isTabHidden || theaterOpen || isPlaceholderVideo || videoError) {
      if (!v.paused) v.pause();
      setPlaying(false);
      return;
    }

    if (canAutoplay && v.paused) {
      v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  }, [canAutoplay, isInView, isPlaceholderVideo, isTabHidden, isVideoChapter, theaterOpen, videoError]);

  // Smooth progress updates at 60fps via rAF only while video is actively playing.
  useEffect(() => {
    if (!playing || !isVideoChapter) return;
    let rafId = 0;

    const tick = () => {
      const v = videoRef.current;
      if (v && !v.paused && v.duration > 0) {
        const ratio = v.currentTime / v.duration;
        writeProgressCssVar(ratio);
        const curWhole = Math.floor(v.currentTime);
        setCurrentTime((prev) => (Math.floor(prev) === curWhole ? prev : v.currentTime));
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isVideoChapter, playing, writeProgressCssVar]);

  const pauseVideo = useCallback(() => {
    const v = videoRef.current;
    if (v && !v.paused) v.pause();
    setPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (!canPlayVideo) return;
    setHasInteracted(true);
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      v.pause();
      setPlaying(false);
    }
  }, [canPlayVideo]);

  const markInteracted = useCallback(() => {
    setHasInteracted(true);
  }, []);

  const onVideoLoadedMetadata = useCallback(() => {
    const v = videoRef.current;
    if (!v || !Number.isFinite(v.duration)) return;
    setDuration(v.duration);
    writeProgressCssVar(v.duration > 0 ? v.currentTime / v.duration : 0);
  }, [writeProgressCssVar]);

  const onVideoTimeUpdate = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const dur = Number.isFinite(v.duration) ? v.duration : 0;
    setCurrentTime(v.currentTime);
    if (dur > 0) writeProgressCssVar(v.currentTime / dur);
  }, [writeProgressCssVar]);

  const onVideoPlay = useCallback(() => setPlaying(true), []);
  const onVideoPause = useCallback(() => setPlaying(false), []);
  const onVideoError = useCallback(() => {
    setVideoError(true);
    setPlaying(false);
  }, []);

  return {
    videoRef,
    playing,
    hasInteracted,
    currentTime,
    duration,
    videoError,
    isInView,
    reducedMotion: env.reducedMotion,
    lowTier: env.lowTier,
    saveData: env.saveData,
    canAutoplay,
    canPlayVideo,
    togglePlay,
    pauseVideo,
    markInteracted,
    bindProgressEl,
    onVideoLoadedMetadata,
    onVideoTimeUpdate,
    onVideoPlay,
    onVideoPause,
    onVideoError,
  };
}
