"use client";

import { useEffect, useRef, useState } from "react";
import { type Locale, work } from "@/content/site";
import type { ShowcaseItem } from "@/lib/showcase-nav";
import { ChamferButton } from "../chamfer-button";
import { ArrowUpRight } from "../icons";

function TypewriterTagline({
  text,
  resetKey,
  className,
}: {
  text: string;
  resetKey: string;
  className: string;
}) {
  const [visibleCount, setVisibleCount] = useState(0);
  const [typingDone, setTypingDone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setVisibleCount(text.length);
      setTypingDone(true);
      return;
    }

    setVisibleCount(0);
    setTypingDone(false);

    let intervalId = 0;
    const startDelay = window.setTimeout(() => {
      let current = 0;
      intervalId = window.setInterval(() => {
        current += 1;
        setVisibleCount(current);
        if (current >= text.length) {
          window.clearInterval(intervalId);
          setTypingDone(true);
        }
      }, 22);
    }, 150);

    return () => {
      window.clearTimeout(startDelay);
      window.clearInterval(intervalId);
    };
  }, [text, resetKey]);

  const typedSlice = text.slice(0, visibleCount);

  return (
    <p className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {typedSlice}
        <span
          className={`others-typewriter-caret ${typingDone ? "is-done" : ""}`}
        >
          ▌
        </span>
      </span>
    </p>
  );
}

interface Props {
  locale: Locale;
  activeItem: ShowcaseItem;
  activeIndex: number;
  items: readonly ShowcaseItem[];
  carouselLabel?: string;
  prevLabel?: string;
  nextLabel?: string;
  disableMotion?: boolean;
  lowTier?: boolean;
  compact?: boolean;
  variant?: "default" | "others";
  onPrev: () => void;
  onNext: () => void;
  onGoto: (index: number) => void;
  onOpenDetail: () => void;
}

/**
 * Generalized active item metadata caption beneath the 3D Coverflow:
 * eyebrow + vertical text-rolled title + tagline, plus controls row.
 */
export function ShowcaseCaption({
  locale,
  activeItem,
  activeIndex,
  items,
  carouselLabel,
  prevLabel,
  nextLabel,
  disableMotion = false,
  lowTier = false,
  compact = false,
  variant = "default",
  onPrev,
  onNext,
  onGoto,
  onOpenDetail,
}: Props) {
  const ctrl = work.coverflowControls;
  const showCoverflowNav = items.length > 2;
  const openLabel = ctrl.openDetail[locale];
  const resolvedPrevLabel = prevLabel ?? ctrl.prev[locale];
  const resolvedNextLabel = nextLabel ?? ctrl.next[locale];

  const [sheenTick, setSheenTick] = useState(0);
  const prevSlugRef = useRef(activeItem.slug);

  useEffect(() => {
    if (prevSlugRef.current !== activeItem.slug) {
      prevSlugRef.current = activeItem.slug;
      setSheenTick((tick) => tick + 1);
    }
  }, [activeItem.slug]);

  return (
    <div
      className={`showcase-caption flex flex-col items-center text-center shrink-0 ${
        variant === "others"
          ? "showcase-caption-others mt-1 gap-1.5"
          : compact
            ? "mt-2 gap-1.5"
            : "mt-4 gap-3"
      }`}
    >
      <div className="max-w-2xl px-2 space-y-0.5" aria-live="polite">
        <div key={activeItem.slug} className="shard-roll-slot overflow-hidden">
          <div className="shard-roll-inner space-y-0.5">
            <p className="font-mono text-[0.62rem] sm:text-[0.65rem] uppercase tracking-[0.18em] text-crimson-hi">
              {activeItem.eyebrow} · {activeItem.code}
            </p>
            <h3
              className={`display font-bold text-bone ${
                variant === "others"
                  ? "text-base sm:text-xl"
                  : compact
                    ? "text-lg sm:text-xl"
                    : "text-xl sm:text-2xl lg:text-[1.6rem]"
              }`}
            >
              {activeItem.title[locale]}
            </h3>
            {variant === "others" ? (
              <TypewriterTagline
                text={activeItem.tagline[locale]}
                resetKey={`${activeItem.slug}:${locale}`}
                className="font-mono text-xs sm:text-[0.8rem] text-mute leading-snug line-clamp-1 min-h-[1.25em]"
              />
            ) : (
              <p className="font-mono text-xs sm:text-sm text-mute leading-snug line-clamp-2">
                {activeItem.tagline[locale]}
              </p>
            )}
          </div>
        </div>
      </div>

      {variant === "others" ? (
        <div className="others-cta-row flex items-center justify-center gap-3 max-w-full">
          {showCoverflowNav && (
            <button
              type="button"
              onClick={onPrev}
              aria-label={resolvedPrevLabel}
              className="others-circle-arrow others-inline-arrow others-inline-arrow-prev grid lg:hidden"
            >
              <span className="others-circle-arrow-glyph" aria-hidden="true">←</span>
            </button>
          )}

          <ChamferButton
            label={openLabel}
            onClick={onOpenDetail}
            sheenKey={sheenTick}
            lowTier={lowTier}
            disableMotion={disableMotion}
          />

          {showCoverflowNav && (
            <button
              type="button"
              onClick={onNext}
              aria-label={resolvedNextLabel}
              className="others-circle-arrow others-inline-arrow others-inline-arrow-next grid lg:hidden"
            >
              <span className="others-circle-arrow-glyph" aria-hidden="true">→</span>
            </button>
          )}
        </div>
      ) : (
        <div
          className="flex items-center justify-center flex-wrap gap-2.5 sm:gap-3"
          data-accent={activeItem.accent}
        >
          {showCoverflowNav && (
            <button
              type="button"
              onClick={onPrev}
              aria-label={resolvedPrevLabel}
              className="grid place-items-center shrink-0 h-9 w-9 border border-line/80 bg-void/85 text-bone transition-colors hover:border-crimson hover:text-crimson-hi focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt cursor-pointer font-mono text-xs"
            >
              ←
            </button>
          )}

          {items.length > 1 && (
            <div
              className="flex items-center shrink-0 gap-1.5 px-1"
              role="group"
              aria-label={carouselLabel ?? ctrl.carouselLabel[locale]}
            >
              {items.map((item, idx) => {
                const isCurrent = idx === activeIndex;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => onGoto(idx)}
                    aria-label={`${item.title[locale]} (${idx + 1} ${ctrl.posOf[locale]} ${items.length})`}
                    aria-current={isCurrent ? "true" : undefined}
                    className={`showcase-dot h-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt ${
                      isCurrent ? "w-6 bg-crimson" : "w-2 bg-line hover:bg-mute"
                    }`}
                    data-accent={item.accent}
                  />
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenDetail}
            className={`btn btn-primary font-mono uppercase tracking-wider cursor-pointer shrink-0 ${
              compact
                ? "!min-h-[38px] !py-1.5 !px-3.5 sm:!px-4 text-[0.7rem] sm:text-xs"
                : "!py-2 !px-4 text-xs"
            }`}
          >
            <span>{openLabel}</span>
            <ArrowUpRight className="arrow" />
          </button>

          {showCoverflowNav && (
            <button
              type="button"
              onClick={onNext}
              aria-label={resolvedNextLabel}
              className="grid h-9 w-9 shrink-0 place-items-center border border-line/80 bg-void/85 text-bone transition-colors hover:border-crimson hover:text-crimson-hi focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt cursor-pointer font-mono text-xs"
            >
              →
            </button>
          )}
        </div>
      )}
    </div>
  );
}