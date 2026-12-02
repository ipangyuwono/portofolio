"use client";

import { useLayoutEffect, useRef } from "react";
import { type Locale, work } from "@/content/site";
import { useTilt } from "@/hooks/use-tilt";
import type { CoverflowPos, ShowcaseItem } from "@/lib/showcase-nav";

interface Props {
  item: ShowcaseItem;
  index: number;
  total: number;
  locale: Locale;
  pos: CoverflowPos;
  disableMotion: boolean;
  isOpening?: boolean;
  readonly?: boolean;
  hideLabelBand?: boolean;
  buttonRef?: (el: HTMLButtonElement | null) => void;
  onSelectCenter?: () => void;
  onMoveToCenter?: () => void;
}

const FOCAL_MAP: Record<string, string> = {
  center: "50% 50%",
  top: "50% 18%",
  bottom: "50% 82%",
  left: "18% 50%",
  right: "82% 50%",
};

/**
 * Generalized 3:4 portrait "Universe Shard" bottle-slab card driven strictly by `ShowcaseItem`:
 * [cap] top bar -> [badan kaca] artwork + shared uniform grading + sheen/glare -> [label] bottom strip + floor shadow.
 */
export function ShardCard({
  item,
  index,
  total,
  locale,
  pos,
  disableMotion,
  isOpening = false,
  readonly = false,
  hideLabelBand = false,
  buttonRef,
  onSelectCenter,
  onMoveToCenter,
}: Props) {
  const cardRef = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const ctrl = work.coverflowControls;
  const isCenter = pos === "0";
  const isNeighbor = pos === "-1" || pos === "1";

  const intensity = readonly ? 0.5 : isCenter ? 1 : isNeighbor ? 0.22 : 0;

  useTilt(cardRef, {
    intensity,
    disabled: disableMotion || (!isCenter && !isNeighbor && !readonly),
  });

  useLayoutEffect(() => {
    if (!imgRef.current) return;
    const raw = item.cover.focal ?? "center";
    const cssFocal = FOCAL_MAP[raw] ?? raw;
    imgRef.current.style.setProperty("--focal", cssFocal);
  }, [item.cover.focal]);

  const ariaPos =
    locale === "ja"
      ? `${total}件中${index + 1}件目`
      : `${index + 1} ${ctrl.posOf[locale]} ${total}`;

  const innerContent = (
    <>
      {/* [cap] Bottle seal bar */}
      <div className="shard-cap flex items-center justify-between gap-2 px-3 py-1.5 border-b border-line/60">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="shard-cap-dot h-1.5 w-1.5 rounded-full shrink-0" aria-hidden="true" />
          <span className="font-mono text-[0.58rem] uppercase tracking-[0.18em] text-mute truncate">
            {item.eyebrow}
          </span>
        </div>
        <span className="shard-code-text font-mono text-[0.56rem] font-bold tracking-widest shrink-0">
          {item.code}
        </span>
      </div>

      {/* [badan kaca] Framed visual + shared uniform grading + glass sheen/glare */}
      <div className="shard-body relative flex-1 overflow-hidden bg-ink">
        <img
          ref={imgRef}
          src={item.cover.src}
          width={item.cover.width}
          height={item.cover.height}
          decoding="async"
          loading={isCenter || isNeighbor || readonly ? "eager" : "lazy"}
          alt={readonly ? item.cover.alt[locale] : ""}
          className="shard-cover-img photo-grade-img h-full w-full object-cover"
        />

        <div className="shard-accent-grade photo-grade-tint pointer-events-none" aria-hidden="true" />
        <div className="shard-sheen pointer-events-none" aria-hidden="true" />
        <div className="shard-glare pointer-events-none" aria-hidden="true" />

        <span className="reticle-corner c-tl shard-bracket" aria-hidden="true" />
        <span className="reticle-corner c-tr shard-bracket" aria-hidden="true" />
        <span className="reticle-corner c-br shard-bracket" aria-hidden="true" />
        <span className="reticle-corner c-bl shard-bracket" aria-hidden="true" />
      </div>

      {/* [label] Lower band: eyebrow/code, item title, meta */}
      {!hideLabelBand && (
        <div className="shard-label shrink-0 border-t border-line/70 px-3 py-2.5 text-left">
          <div className="flex items-center justify-between gap-2 font-mono text-[0.58rem] tracking-[0.18em]">
            <span className="shard-code-text font-bold truncate">{item.code}</span>
            <span className="text-mute/75 truncate">{item.meta}</span>
          </div>
          <h3 className="display mt-1 text-sm sm:text-base font-bold leading-snug text-bone line-clamp-2">
            {item.title[locale]}
          </h3>
          <p className="mt-1 font-mono text-[0.56rem] uppercase tracking-[0.14em] text-mute truncate">
            {item.eyebrow}
          </p>
        </div>
      )}
    </>
  );

  if (readonly) {
    return (
      <div className="shard-readonly-wrap" data-accent={item.accent}>
        <article
          ref={cardRef}
          className="shard-card dialog-shard-slot aspect-[3/4] w-full flex flex-col overflow-hidden"
          data-accent={item.accent}
        >
          {innerContent}
        </article>
      </div>
    );
  }

  return (
    <div
      className="shard-slot"
      data-pos={pos}
      data-accent={item.accent}
    >
      <div className="shard-float">
        <button
          ref={(node) => {
            (cardRef as React.MutableRefObject<HTMLElement | null>).current = node;
            buttonRef?.(node);
          }}
          type="button"
          onClick={() => {
            if (isCenter) onSelectCenter?.();
            else onMoveToCenter?.();
          }}
          aria-label={`${ctrl.cardAria[locale]}: ${item.title[locale]} (${ariaPos})`}
          aria-current={isCenter ? "true" : undefined}
          tabIndex={isCenter || isNeighbor ? 0 : -1}
          className={`shard-card aspect-[3/4] w-full flex flex-col overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt ${
            isOpening ? "is-opening" : ""
          }`}
          data-accent={item.accent}
        >
          {innerContent}
        </button>
      </div>

      <div className="shard-shadow pointer-events-none" aria-hidden="true" />
    </div>
  );
}