"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { showcase, type Locale, type ReelChapter } from "@/content/site";
import { formatTime, REEL } from "@/lib/showcase-reel";

interface ReelTimelineProps {
  chapters: readonly ReelChapter[];
  activeIndex: number;
  locale: Locale;
  panelIdPrefix: string;
  tabIdPrefix: string;
  currentTime: number;
  duration: number;
  reducedMotion: boolean;
  lowTier: boolean;
  onSelect: (index: number) => void;
  bindProgressEl?: (el: HTMLElement | null) => void;
  compact?: boolean;
}

/**
 * Continuous 1px chapter timeline replacing the old playlist button strip.
 * Updates `--progress` on the timeline root via `bindProgressEl`, provides `tablist`/`tab`
 * ARIA semantics with arrow/Home/End keyboard navigation, hover poster preview (`REEL.hoverPreviewPx`),
 * and horizontal scroll-snap on narrow screens.
 */
export function ReelTimeline({
  chapters,
  activeIndex,
  locale,
  panelIdPrefix,
  tabIdPrefix,
  currentTime,
  duration,
  reducedMotion,
  lowTier,
  onSelect,
  bindProgressEl,
  compact = false,
}: ReelTimelineProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);

  const activeChapter = chapters[activeIndex] ?? chapters[0];
  const count = chapters.length;
  const ctrl = showcase.controls;

  const setRootRef = useCallback(
    (el: HTMLDivElement | null) => {
      rootRef.current = el;
      if (el) {
        el.style.setProperty("--preview-w", `${REEL.hoverPreviewPx}px`);
        const chapterRatio = count > 1 ? activeIndex / (count - 1) : 1;
        el.style.setProperty("--chapter-ratio", chapterRatio.toFixed(4));
      }
      bindProgressEl?.(el);
    },
    [activeIndex, bindProgressEl, count],
  );

  // Sync `--chapter-ratio` cleanly whenever active chapter changes.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const chapterRatio = count > 1 ? activeIndex / (count - 1) : 1;
    el.style.setProperty("--chapter-ratio", chapterRatio.toFixed(4));
  }, [activeIndex, count]);

  // Keep active stop centered inside narrow horizontal scroll-snap viewports without scrolling page.
  useEffect(() => {
    const btn = tabRefs.current[activeIndex];
    const track = trackRef.current;
    if (!btn || !track) return;
    if (track.scrollWidth > track.clientWidth + 4) {
      const targetLeft = btn.offsetLeft - track.clientWidth / 2 + btn.offsetWidth / 2;
      track.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  }, [activeIndex, reducedMotion]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") {
      nextIdx = (activeIndex + 1) % count;
    } else if (e.key === "ArrowLeft") {
      nextIdx = (activeIndex - 1 + count) % count;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = count - 1;
    }
    if (nextIdx === null) return;
    e.preventDefault();
    setPreviewIdx(null);
    onSelect(nextIdx);
    window.requestAnimationFrame(() => tabRefs.current[nextIdx]?.focus());
  };

  const rightReadout =
    activeChapter?.type === "live"
      ? ctrl.liveBadge[locale]
      : activeChapter?.type === "video"
        ? `${formatTime(currentTime)} / ${formatTime(duration)}`
        : `${activeChapter?.code ?? "01"} / ${String(count).padStart(2, "0")}`;

  const hoveredChapter = previewIdx !== null ? chapters[previewIdx] ?? null : null;

  return (
    <div
      ref={setRootRef}
      className={`reel-timeline ${compact ? "reel-timeline-compact" : ""}`}
      data-chapter-type={activeChapter?.type ?? "video"}
      data-reduced-motion={reducedMotion ? "true" : "false"}
    >
      <div
        ref={trackRef}
        className="reel-timeline-rail-wrap"
        role="tablist"
        aria-label={ctrl.timelineLabel[locale]}
        onKeyDown={handleKeyDown}
        onMouseLeave={() => setPreviewIdx(null)}
      >
        <div className="reel-timeline-track-line" aria-hidden="true">
          <span className="reel-timeline-track-fill" />
        </div>

        <div className="reel-timeline-stops">
          {chapters.map((chapter, idx) => {
            const isActive = idx === activeIndex;
            const showPreview = !lowTier && previewIdx === idx && hoveredChapter?.id === chapter.id;

            return (
              <div key={chapter.id} className="reel-timeline-stop-slot">
                {showPreview && (
                  <div className="reel-timeline-preview" aria-hidden="true">
                    <img
                      src={chapter.media.poster}
                      alt=""
                      width={REEL.hoverPreviewPx}
                      height={Math.round((REEL.hoverPreviewPx * 9) / 16)}
                      className="reel-timeline-preview-img"
                    />
                    <span className="reel-timeline-preview-code">{chapter.shortLabel[locale]}</span>
                  </div>
                )}

                <button
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`${tabIdPrefix}-${chapter.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`${panelIdPrefix}-${chapter.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => onSelect(idx)}
                  onMouseEnter={() => setPreviewIdx(idx)}
                  onFocus={() => setPreviewIdx(idx)}
                  onBlur={() => setPreviewIdx((prev) => (prev === idx ? null : prev))}
                  className="reel-timeline-stop"
                >
                  <span className="reel-timeline-node" aria-hidden="true" />
                  <span className="reel-timeline-label">{chapter.shortLabel[locale]}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div
        className="reel-timeline-readout"
        data-live={activeChapter?.type === "live" ? "true" : "false"}
        aria-live="off"
      >
        {activeChapter?.type === "live" && (
          <span className="reel-timeline-live-dot" aria-hidden="true" />
        )}
        <span>{rightReadout}</span>
      </div>
    </div>
  );
}
