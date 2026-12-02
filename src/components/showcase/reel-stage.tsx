"use client";

import { useEffect, useRef, useState } from "react";
import { showcase, type Locale, type ReelChapter } from "@/content/site";
import type { ReelPlayerState } from "@/hooks/use-reel-player";
import type { WeaveParamKey } from "@/three/config";
import { LabPanel } from "./lab-panel";
import { ReelCalloutsOverlay } from "./reel-callouts";

interface ReelStageProps {
  locale: Locale;
  activeChapter: ReelChapter;
  transitionId: number;
  player: ReelPlayerState;
  tabIdPrefix: string;
  panelIdPrefix: string;
  labParams: Record<WeaveParamKey, number>;
  onLabChange: (key: WeaveParamKey, value: number) => void;
  onLabReset: () => void;
}

function PlayGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M4 2.8v10.4L13 8 4 2.8z" />
    </svg>
  );
}

function PauseGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="3.5" y="3" width="3" height="10" rx="0.5" />
      <rect x="9.5" y="3" width="3" height="10" rx="0.5" />
    </svg>
  );
}

function ChapterBackdropLayer({
  chapter,
  locale,
  layerClass,
}: {
  chapter: ReelChapter;
  locale: Locale;
  layerClass: string;
}) {
  if (chapter.type === "live") {
    return (
      <div className={`reel-screen-layer ${layerClass} reel-screen-live-glass`} aria-hidden="true" />
    );
  }
  return (
    <img
      src={chapter.media.poster}
      alt={chapter.title[locale]}
      className={`poster reel-screen-layer ${layerClass}`}
      aria-hidden="true"
    />
  );
}

/**
 * Centerpiece 3D-tilted screening monitor inside Section 04.
 * Renders single active chapter (`video`, `image`, or transparent `live` WebGL shader viewport)
 * with Dimension Shift halftone transitions, short-viewport tilt damping, and desktop blueprint callouts.
 */
export function ReelStage({
  locale,
  activeChapter,
  transitionId,
  player,
  tabIdPrefix,
  panelIdPrefix,
  labParams,
  onLabChange,
  onLabReset,
}: ReelStageProps) {
  const monitorRef = useRef<HTMLDivElement>(null);
  const [tracking, setTracking] = useState(false);
  const [settledTransitionId, setSettledTransitionId] = useState(transitionId);
  const [prevChapter, setPrevChapter] = useState<ReelChapter | null>(null);
  const lastChapterRef = useRef<ReelChapter>(activeChapter);

  const ctrl = showcase.controls;
  const disableHalftone = player.reducedMotion || player.lowTier;

  // Keep previous chapter frame visible underneath during the 650ms halftone reveal.
  useEffect(() => {
    const prev = lastChapterRef.current;
    if (prev.id === activeChapter.id) return;
    lastChapterRef.current = activeChapter;

    if (disableHalftone) {
      setPrevChapter(null);
      setSettledTransitionId(transitionId);
      return;
    }

    setPrevChapter(prev);
    const timer = window.setTimeout(() => {
      setPrevChapter(null);
      setSettledTransitionId(transitionId);
    }, 660);

    return () => window.clearTimeout(timer);
  }, [activeChapter, disableHalftone, transitionId]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (player.reducedMotion || player.lowTier) return;
    const monitor = monitorRef.current;
    if (!monitor) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const heightScale = window.innerHeight < 780 ? 0.55 : 1;
    monitor.style.setProperty("--rx", `${(3 - ny * 7) * heightScale}deg`);
    monitor.style.setProperty("--ry", `${(-6 + nx * 12) * heightScale}deg`);
  };

  const handleMouseEnter = () => {
    if (!player.reducedMotion && !player.lowTier) setTracking(true);
  };

  const handleMouseLeave = () => {
    setTracking(false);
    const monitor = monitorRef.current;
    if (!monitor) return;
    const heightScale = window.innerHeight < 780 ? 0.55 : 1;
    monitor.style.setProperty("--rx", `${2.5 * heightScale}deg`);
    monitor.style.setProperty("--ry", `${-6 * heightScale}deg`);
  };

  const handleScreenKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === " " && activeChapter.type === "video" && player.canPlayVideo) {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      e.preventDefault();
      player.togglePlay();
    }
  };

  const showIncomingHalftone = !disableHalftone && settledTransitionId !== transitionId;
  const isLive = activeChapter.type === "live";

  return (
    <div
      className="reel-stage-wrap"
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="monitor-stage reel-monitor-stage">
        <div
          ref={monitorRef}
          className="monitor reel-monitor"
          data-tracking={tracking ? "true" : undefined}
        >
          <div className="monitor-bezel reel-monitor-bezel">
            <div
              id={`${panelIdPrefix}-${activeChapter.id}`}
              role="tabpanel"
              aria-labelledby={`${tabIdPrefix}-${activeChapter.id}`}
              tabIndex={activeChapter.type === "video" && player.canPlayVideo ? 0 : undefined}
              onKeyDown={handleScreenKeyDown}
              aria-label={ctrl.screenLabel[locale]}
              className="monitor-screen reel-monitor-screen"
              data-playing={player.playing ? "true" : undefined}
              data-live={isLive ? "true" : undefined}
            >
              {prevChapter && (
                <ChapterBackdropLayer
                  chapter={prevChapter}
                  locale={locale}
                  layerClass="reel-layer-base"
                />
              )}

              <div
                key={activeChapter.id}
                className={`reel-screen-active ${showIncomingHalftone ? "dimension-shift-incoming" : "reel-layer-settled"}`}
              >
                {activeChapter.type === "video" && !player.videoError && (
                  <video
                    ref={player.videoRef}
                    src={activeChapter.media.src}
                    poster={activeChapter.media.poster}
                    preload="metadata"
                    muted
                    loop
                    playsInline
                    onLoadedMetadata={player.onVideoLoadedMetadata}
                    onTimeUpdate={player.onVideoTimeUpdate}
                    onPlay={player.onVideoPlay}
                    onPause={player.onVideoPause}
                    onError={player.onVideoError}
                  />
                )}

                {activeChapter.type === "video" && player.videoError && (
                  <>
                    <img
                      src={activeChapter.media.poster}
                      alt={activeChapter.title[locale]}
                      className="poster"
                    />
                    <p className="reel-status-stamp reel-status-fallback">
                      {ctrl.videoFallback[locale]}
                    </p>
                  </>
                )}

                {activeChapter.type === "image" && (
                  <img
                    src={activeChapter.media.src}
                    alt={activeChapter.title[locale]}
                    className="poster reel-diagram-poster"
                  />
                )}

                {activeChapter.type === "live" && player.lowTier && (
                  <img
                    src={activeChapter.media.poster}
                    alt={activeChapter.title[locale]}
                    className="poster"
                  />
                )}

                {activeChapter.type === "video" && activeChapter.media.placeholder && !player.videoError && (
                  <span className="reel-status-stamp">{ctrl.placeholderStamp[locale]}</span>
                )}

                {activeChapter.type === "video" && (
                  <button
                    type="button"
                    disabled={!player.canPlayVideo}
                    aria-disabled={!player.canPlayVideo}
                    aria-label={player.playing ? ctrl.pause[locale] : ctrl.play[locale]}
                    onClick={player.togglePlay}
                    className="monitor-toggle reel-play-toggle"
                  >
                    {player.playing ? <PauseGlyph /> : <PlayGlyph />}
                  </button>
                )}

                {activeChapter.type === "live" && (
                  <LabPanel
                    locale={locale}
                    params={labParams}
                    lowTier={player.lowTier}
                    onChange={onLabChange}
                    onReset={onLabReset}
                  />
                )}
              </div>

              <div className="monitor-glare" aria-hidden="true" />
            </div>

            <ReelCalloutsOverlay
              callouts={activeChapter.callouts}
              chapterId={activeChapter.id}
              locale={locale}
              reducedMotion={player.reducedMotion}
            />
          </div>

          <div className="monitor-neck reel-monitor-neck" aria-hidden="true" />
          <div className="monitor-base reel-monitor-base" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
