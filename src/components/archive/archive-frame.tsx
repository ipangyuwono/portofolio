"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { others, type ArchiveFocal, type ArchiveMedia, type Locale } from "@/content/site";
import { useSpotlight } from "@/hooks/use-spotlight";
import { ARCHIVE } from "@/lib/archive-player";

const FOCAL_CLASSES: Record<ArchiveFocal, string> = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
  left: "object-left",
  right: "object-right",
};

interface Props {
  locale: Locale;
  currentMedia: ArchiveMedia | null;
  previousMedia: ArchiveMedia | null;
  transitionId: number;
  isFirstInitial: boolean;
  isSpotlightPaused: boolean;
  reducedMotion: boolean;
  onSwipeNext: () => void;
  onSwipePrev: () => void;
  children?: ReactNode;
}

/** Generative SVG fallback rendered only when a discipline has no attached media items. */
function GenerativeFallbackStage({ locale }: { locale: Locale }) {
  const ctrl = others.slideControls;
  return (
    <div className="relative h-full w-full bg-void flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="archive-fallback-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <span className="tag mb-3">{ctrl.sampleBadge[locale]}</span>
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-bone">
        {ctrl.fallbackTitle[locale]}
      </p>
      <p className="mt-2 max-w-sm text-xs text-mute leading-relaxed">
        {ctrl.fallbackCaption[locale]}
      </p>
    </div>
  );
}

/**
 * 16:10 photographic stage displaying up to 2 layered images (`previous` + `current`),
 * uniform duotone/crimson grading, Ben-Day halftone incoming transition, swipe
 * navigation, and interactive CSSOM spotlight reveal.
 */
export function ArchiveFrame({
  locale,
  currentMedia,
  previousMedia,
  transitionId,
  isFirstInitial,
  isSpotlightPaused,
  reducedMotion,
  onSwipeNext,
  onSwipePrev,
  children,
}: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  useSpotlight(frameRef, {
    enabled: Boolean(currentMedia),
    paused: isSpotlightPaused,
    reducedMotion,
  });

  // Sync centralized ARCHIVE constants cleanly into CSS custom properties without inline HTML attrs.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    el.style.setProperty("--archive-duration", `${ARCHIVE.autoplayMs}ms`);
    el.style.setProperty("--archive-cell", `${ARCHIVE.cell}px`);
    el.style.setProperty("--archive-spot-radius", `${ARCHIVE.spotRadius}px`);
    el.style.setProperty("--archive-dim", String(ARCHIVE.dim));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    swipeStart.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) >= ARCHIVE.swipePx && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) onSwipeNext();
      else onSwipePrev();
    }
  };

  const handlePointerCancel = () => {
    swipeStart.current = null;
  };

  const renderOutgoing = Boolean(previousMedia && transitionId > 0);

  return (
    <div
      ref={frameRef}
      className="archive-frame relative aspect-[16/10] w-full overflow-hidden border border-line bg-void select-none"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
    >
      {currentMedia ? (
        <>
          {/* Layer 1 (base): Outgoing frame kept below incoming frame during transition */}
          {renderOutgoing && previousMedia && (
            <img
              src={previousMedia.src}
              width={previousMedia.width}
              height={previousMedia.height}
              decoding="async"
              loading="lazy"
              alt=""
              aria-hidden="true"
              className={`archive-media-img archive-layer-base ${FOCAL_CLASSES[previousMedia.focal]}`}
            />
          )}

          {/* Layer 2 (top): Active frame revealing with Ben-Day Dimension Shift halftone mask */}
          <img
            key={transitionId > 0 ? `in-${transitionId}-${currentMedia.id}` : `init-${currentMedia.id}`}
            src={currentMedia.src}
            width={currentMedia.width}
            height={currentMedia.height}
            decoding="async"
            loading={isFirstInitial ? "eager" : "lazy"}
            alt={currentMedia.alt[locale]}
            className={`archive-media-img ${
              transitionId > 0 ? "archive-layer-incoming" : "archive-layer-settled"
            } ${FOCAL_CLASSES[currentMedia.focal]}`}
          />

          {/* Uniform photo grading: subtle crimson multiply tint */}
          <div className="archive-crimson-grade pointer-events-none" aria-hidden="true" />

          {/* Stealth spotlight reveal overlay (CSSOM --sx/--sy driven, disabled under reduced-motion) */}
          <div className="archive-spotlight-overlay pointer-events-none" aria-hidden="true" />
        </>
      ) : (
        <GenerativeFallbackStage locale={locale} />
      )}

      {/* Protective dark edge vignette so HUD labels maintain WCAG AA legibility */}
      <div className="archive-hud-scrim pointer-events-none" aria-hidden="true" />

      {children}
    </div>
  );
}