"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { Locale, OtherSlide } from "@/content/site";
import { nextShowcaseIndex, prevShowcaseIndex } from "@/lib/showcase-nav";
import { playClick } from "@/lib/sound";

interface Props {
  slides: readonly OtherSlide[];
  activeIndex: number;
  locale: Locale;
  label: string;
  reducedMotion: boolean;
  onSelect: (index: number) => void;
}

/**
 * Interactive 1px index rail for Section 05 ("01 TRADING · 02 JEPANG ...").
 * Two-way bound with `useCoverflow`: clicking/arrowing moves the coverflow shard,
 * and dragging/clicking cards slides the glowing crimson beacon across stops.
 * On narrow screens, supports horizontal scroll-snap and auto-centers active stop.
 */
export function OthersIndexScrubber({
  slides,
  activeIndex,
  locale,
  label,
  reducedMotion,
  onSelect,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dotRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const syncGeometry = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const firstDot = dotRefs.current[0];
    const lastDot = dotRefs.current[slides.length - 1];
    const activeDot = dotRefs.current[activeIndex];
    const trackRect = track.getBoundingClientRect();

    if (firstDot && lastDot) {
      const firstRect = firstDot.getBoundingClientRect();
      const lastRect = lastDot.getBoundingClientRect();
      const firstCenter = firstRect.left - trackRect.left + firstRect.width / 2;
      const lastCenter = lastRect.left - trackRect.left + lastRect.width / 2;
      const width = Math.max(0, lastCenter - firstCenter);
      track.style.setProperty("--rail-left", `${firstCenter.toFixed(2)}px`);
      track.style.setProperty("--rail-width", `${width.toFixed(2)}px`);
    }

    if (activeDot) {
      const dotRect = activeDot.getBoundingClientRect();
      const x = dotRect.left - trackRect.left + dotRect.width / 2;
      track.style.setProperty("--beacon-x", `${x.toFixed(2)}px`);
      track.dataset.beaconReady = "true";
    }
  }, [activeIndex, slides.length]);

  useLayoutEffect(() => {
    syncGeometry();
  }, [syncGeometry, locale]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => syncGeometry());
    ro.observe(track);
    if (scrollRef.current) ro.observe(scrollRef.current);
    return () => ro.disconnect();
  }, [syncGeometry]);

  // Mobile horizontal scroll-snap auto-centering without affecting vertical scroll
  useEffect(() => {
    const scrollEl = scrollRef.current;
    const activeBtn = btnRefs.current[activeIndex];
    if (!scrollEl || !activeBtn) return;
    if (scrollEl.scrollWidth <= scrollEl.clientWidth + 2) return;

    const targetLeft =
      activeBtn.offsetLeft - (scrollEl.clientWidth - activeBtn.offsetWidth) / 2;
    scrollEl.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: reducedMotion ? "instant" : "smooth",
    });
  }, [activeIndex, reducedMotion]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const count = slides.length;
    if (count <= 1) return;
    let target: number | null = null;
    if (e.key === "ArrowRight") target = nextShowcaseIndex(activeIndex, count);
    else if (e.key === "ArrowLeft") target = prevShowcaseIndex(activeIndex, count);
    else if (e.key === "Home") target = 0;
    else if (e.key === "End") target = count - 1;

    if (target !== null) {
      e.preventDefault();
      playClick();
      onSelect(target);
      btnRefs.current[target]?.focus();
    }
  };

  if (slides.length === 0) return null;

  return (
    <nav className="others-scrubber-nav w-full" aria-label={label}>
      <div
        ref={scrollRef}
        className="others-scrubber-scroll mx-auto"
        onKeyDown={handleKeyDown}
      >
        <div
          ref={trackRef}
          role="group"
          aria-label={label}
          className="others-scrubber-track"
          data-reduced-motion={reducedMotion ? "true" : "false"}
        >
          <span className="others-scrubber-rail" aria-hidden="true" />
          <span className="others-scrubber-beacon" aria-hidden="true" />

          {slides.map((slide, idx) => {
            const isCurrent = idx === activeIndex;
            const stopText = `${slide.code} ${slide.shortLabel[locale]}`;
            return (
              <button
                key={slide.id}
                ref={(node) => {
                  btnRefs.current[idx] = node;
                }}
                type="button"
                aria-current={isCurrent ? "true" : undefined}
                aria-label={`${stopText} — ${slide.title[locale]}`}
                onClick={() => {
                  playClick();
                  onSelect(idx);
                }}
                className="others-scrubber-stop"
                data-accent={slide.accent}
              >
                <span className="others-scrubber-dot-wrap" aria-hidden="true">
                  <span
                    ref={(node) => {
                      dotRefs.current[idx] = node;
                    }}
                    className="others-scrubber-dot"
                  />
                </span>
                <span className="others-scrubber-label">{stopText}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}