"use client";

import { useMemo, useRef } from "react";
import { others, type ArchiveMedia, type Locale, type OtherSlide } from "@/content/site";
import { useArchivePlayer } from "@/hooks/use-archive-player";
import { playClick } from "@/lib/sound";
import { ArchiveFilmstrip } from "./archive-filmstrip";
import { ArchiveFrame } from "./archive-frame";
import { ArchiveHud } from "./archive-hud";

interface Props {
  locale: Locale;
  activeDiscipline: OtherSlide;
  allDisciplines: readonly OtherSlide[];
  compact?: boolean;
}

/** Resolves a `(collectionKey, index)` pair back into an `ArchiveMedia` entry across all collections. */
function resolveMedia(
  collections: readonly OtherSlide[],
  collectionKey: string,
  index: number,
): ArchiveMedia | null {
  const disc = collections.find((d) => d.id === collectionKey);
  if (!disc || disc.media.length === 0) return null;
  return disc.media[index] ?? null;
}

/**
 * Complete right-column Archive Viewer for Section 05 (Disiplin / Non-IT):
 * Stories segmented progress, Dimension Shift halftone reveal, spotlight overlay,
 * localized caption strip below frame, and horizontally snapped filmstrip.
 */
export function ArchiveViewer({
  locale,
  activeDiscipline,
  allDisciplines,
  compact = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const ctrl = others.slideControls;

  const mediaList = activeDiscipline.media;
  const srcs = useMemo(() => mediaList.map((m) => m.src), [mediaList]);

  const player = useArchivePlayer({
    collectionKey: activeDiscipline.id,
    srcs,
    containerRef,
  });

  const { state, isAutoplayPaused, reducedMotion, isOffscreen, isTabHidden } = player;
  const currentMedia = mediaList[state.index] ?? null;
  const previousMedia = state.previousRef
    ? resolveMedia(allDisciplines, state.previousRef.collectionKey, state.previousRef.index)
    : null;

  const handlePrev = () => {
    playClick();
    player.prev();
  };

  const handleNext = () => {
    playClick();
    player.next();
  };

  const handleGoto = (idx: number) => {
    playClick();
    player.goto(idx);
  };

  const handleTogglePause = () => {
    playClick();
    player.togglePause();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
    }
  };

  const handleBlurCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      player.setFocusedWithin(false);
    }
  };

  return (
    <div
      ref={containerRef}
      role="group"
      aria-roledescription="carousel"
      aria-label={`${ctrl.viewerLabel[locale]} — ${activeDiscipline.title[locale]}`}
      onMouseEnter={() => player.setHovered(true)}
      onMouseLeave={() => player.setHovered(false)}
      onFocusCapture={() => player.setFocusedWithin(true)}
      onBlurCapture={handleBlurCapture}
      onKeyDown={handleKeyDown}
      className={`archive-viewer panel flex flex-col justify-between border border-line bg-void/85 backdrop-blur-sm ${
        compact ? "gap-2.5 p-3 lg:max-w-[570px] lg:ml-auto w-full" : "gap-3.5 p-3.5 sm:p-5 w-full"
      }`}
    >
      {/* 16:10 Stage + HUD */}
      <ArchiveFrame
        locale={locale}
        currentMedia={currentMedia}
        previousMedia={previousMedia}
        transitionId={state.transitionId}
        isFirstInitial={state.transitionId === 0 && state.index === 0}
        isSpotlightPaused={isTabHidden || isOffscreen}
        reducedMotion={reducedMotion}
        onSwipeNext={handleNext}
        onSwipePrev={handlePrev}
      >
        <ArchiveHud
          locale={locale}
          disciplineCode={activeDiscipline.code}
          count={mediaList.length}
          activeIndex={state.index}
          transitionId={state.transitionId}
          paused={state.paused}
          isAutoplayPaused={isAutoplayPaused}
          reducedMotion={reducedMotion}
          onPrev={handlePrev}
          onNext={handleNext}
          onGoto={handleGoto}
          onTogglePause={handleTogglePause}
          onSegmentAnimationEnd={player.onSegmentAnimationEnd}
        />
      </ArchiveFrame>

      {/* Caption strip below frame (replaces old overlay title on image) */}
      <div className="space-y-1 border-t border-line/60 pt-2.5" aria-live="polite">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-crimson-hi font-semibold">
          {activeDiscipline.category} · {currentMedia ? `${currentMedia.place[locale]} · ${currentMedia.year}` : activeDiscipline.metric}
        </p>
        <p className="text-xs sm:text-sm text-bone leading-relaxed">
          {currentMedia ? currentMedia.caption[locale] : ctrl.fallbackCaption[locale]}
        </p>
      </div>

      {/* Scroll-snap thumbnail filmstrip below frame */}
      <ArchiveFilmstrip
        locale={locale}
        media={mediaList}
        activeIndex={state.index}
        onSelect={handleGoto}
      />
    </div>
  );
}