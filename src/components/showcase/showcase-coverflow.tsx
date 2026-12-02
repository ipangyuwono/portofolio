"use client";

import { useEffect, useRef } from "react";
import type { Locale } from "@/content/site";
import { others, work } from "@/content/site";
import type { CoverflowController } from "@/hooks/use-coverflow";
import { playBlip, playClick } from "@/lib/sound";
import { circularOffset, SHOWCASE, type ShowcaseAccent, type ShowcaseItem } from "@/lib/showcase-nav";
import { ShardCard } from "./shard-card";
import { ShowcaseCaption } from "./showcase-caption";

interface Props {
  items: readonly ShowcaseItem[];
  locale: Locale;
  compact?: boolean;
  scalePreset?: "default" | "others";
  captionVariant?: "default" | "others";
  hideCardLabel?: boolean;
  backgroundSlot?: React.ReactNode;
  carouselLabel?: string;
  disableMotion: boolean;
  lowTier: boolean;
  controller: CoverflowController;
  cardButtonsRef: React.MutableRefObject<Array<HTMLButtonElement | null>>;
  openingSlug: string | null;
  isDialogOpen: boolean;
  onOpen: (slug: string, trigger?: HTMLButtonElement | null) => void;
  onHoverChange?: (hovered: boolean) => void;
}

const ACCENT_RGB: Record<ShowcaseAccent, string> = {
  crimson: "225 29 63",
  volt: "74 130 255",
  bone: "240 237 230",
};

/**
 * Domain-agnostic 3D Coverflow "Universe Shard" gallery engine.
 * Driven strictly by `ShowcaseItem[]` (no knowledge of Project or Discipline specifics).
 */
export function ShowcaseCoverflow({
  items,
  locale,
  compact = false,
  scalePreset = "default",
  captionVariant = "default",
  hideCardLabel = false,
  backgroundSlot,
  carouselLabel,
  disableMotion,
  lowTier,
  controller,
  cardButtonsRef,
  openingSlug,
  isDialogOpen,
  onOpen,
  onHoverChange,
}: Props) {
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const wheelRegionRef = useRef<HTMLDivElement>(null);

  const count = items.length;
  const activeItem = items[controller.activeIndex] ?? items[0] ?? null;
  const isStaticFallback = count <= 2;

  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el || !activeItem) return;
    el.style.setProperty("--cf-perspective", `${SHOWCASE.perspective}px`);
    el.style.setProperty("--cf-float", `${SHOWCASE.floatPx}px`);
    el.style.setProperty("--accent", ACCENT_RGB[activeItem.accent]);
  }, [activeItem]);

  useEffect(() => {
    return controller.bindWheelTarget(wheelRegionRef.current);
  }, [controller]);

  const handleMoveToCenter = (idx: number) => {
    if (controller.didDragRef.current) return;
    playBlip(980, 0.025);
    controller.goto(idx);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isDialogOpen || count <= 2) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      playClick();
      controller.next();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      playClick();
      controller.prev();
    }
  };

  if (!activeItem) return null;

  const prevLabel =
    captionVariant === "others"
      ? others.slideControls.disciplinePrev[locale]
      : work.coverflowControls.prev[locale];
  const nextLabel =
    captionVariant === "others"
      ? others.slideControls.disciplineNext[locale]
      : work.coverflowControls.next[locale];

  return (
    <div
      ref={stageContainerRef}
      className={`showcase-stage-root relative ${compact ? "showcase-compact" : ""} ${
        scalePreset === "others" ? "showcase-others" : ""
      }`}
      data-active-accent={activeItem.accent}
      data-governor={lowTier ? "low" : "ok"}
      data-motion-paused={disableMotion ? "true" : "false"}
      data-mode={isStaticFallback ? "static" : "coverflow"}
      onKeyDown={handleKeyDown}
    >
      <div className="showcase-ambient-glow" aria-hidden="true" />

      <div
        ref={wheelRegionRef}
        role="group"
        aria-roledescription="carousel"
        aria-label={carouselLabel}
        onPointerDown={controller.onPointerDown}
        onPointerUp={controller.onPointerUp}
        onPointerCancel={controller.onPointerCancel}
        onMouseEnter={() => onHoverChange?.(true)}
        onMouseLeave={() => onHoverChange?.(false)}
        onFocusCapture={() => onHoverChange?.(true)}
        onBlurCapture={() => onHoverChange?.(false)}
        className="showcase-coverflow relative flex items-center justify-center"
      >
        {backgroundSlot}

        {captionVariant === "others" && !isStaticFallback && (
          <button
            type="button"
            onClick={() => {
              playClick();
              controller.prev();
            }}
            aria-label={prevLabel}
            className="others-circle-arrow others-stage-arrow others-stage-arrow-prev hidden lg:grid"
          >
            <span className="others-circle-arrow-glyph" aria-hidden="true">←</span>
          </button>
        )}

        <div
          className={
            isStaticFallback
              ? "showcase-track-static relative z-[2] flex flex-wrap items-center justify-center gap-6 py-4"
              : "showcase-track relative z-[2] flex items-center justify-center"
          }
        >
          {items.map((item, idx) => {
            const pos = isStaticFallback
              ? "0"
              : circularOffset(idx, controller.activeIndex, count);

            return (
              <ShardCard
                key={item.slug}
                item={item}
                index={idx}
                total={count}
                locale={locale}
                pos={pos}
                disableMotion={disableMotion}
                isOpening={openingSlug === item.slug}
                hideLabelBand={hideCardLabel}
                buttonRef={(node) => {
                  cardButtonsRef.current[idx] = node;
                }}
                onSelectCenter={() => {
                  if (controller.didDragRef.current) return;
                  onOpen(item.slug, cardButtonsRef.current[idx]);
                }}
                onMoveToCenter={() => handleMoveToCenter(idx)}
              />
            );
          })}
        </div>

        {captionVariant === "others" && !isStaticFallback && (
          <button
            type="button"
            onClick={() => {
              playClick();
              controller.next();
            }}
            aria-label={nextLabel}
            className="others-circle-arrow others-stage-arrow others-stage-arrow-next hidden lg:grid"
          >
            <span className="others-circle-arrow-glyph" aria-hidden="true">→</span>
          </button>
        )}
      </div>

      <ShowcaseCaption
        locale={locale}
        activeItem={activeItem}
        activeIndex={controller.activeIndex}
        items={items}
        carouselLabel={carouselLabel}
        prevLabel={prevLabel}
        nextLabel={nextLabel}
        disableMotion={disableMotion}
        lowTier={lowTier}
        compact={compact}
        variant={captionVariant}
        onPrev={() => {
          playClick();
          controller.prev();
        }}
        onNext={() => {
          playClick();
          controller.next();
        }}
        onGoto={(idx) => {
          playClick();
          controller.goto(idx);
        }}
        onOpenDetail={() => onOpen(activeItem.slug, cardButtonsRef.current[controller.activeIndex])}
      />
    </div>
  );
}