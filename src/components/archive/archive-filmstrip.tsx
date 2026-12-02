"use client";

import { others, type ArchiveMedia, type Locale } from "@/content/site";

interface Props {
  locale: Locale;
  media: readonly ArchiveMedia[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Horizontal thumbnail filmstrip with mobile snap scrolling.
 * Marks the selected thumbnail with `aria-current="true"` and switches frames on click.
 */
export function ArchiveFilmstrip({ locale, media, activeIndex, onSelect }: Props) {
  if (media.length <= 1) return null;
  const ctrl = others.slideControls;

  return (
    <div
      className="archive-filmstrip flex items-center gap-2 overflow-x-auto pb-1 snap-x snap-mandatory"
      role="group"
      aria-label={ctrl.filmstripLabel[locale]}
    >
      {media.map((item, idx) => {
        const isActive = idx === activeIndex;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(idx)}
            aria-current={isActive ? "true" : undefined}
            aria-label={`${ctrl.selectSegment[locale]} ${pad2(idx + 1)}: ${item.alt[locale]}`}
            className={`archive-thumb-btn group relative snap-start shrink-0 w-20 sm:w-24 aspect-[16/10] overflow-hidden border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt ${
              isActive
                ? "border-crimson shadow-[0_0_12px_rgba(225,29,63,0.3)]"
                : "border-line/70 opacity-65 hover:opacity-100 hover:border-line"
            }`}
          >
            <img
              src={item.thumb}
              width={item.thumbWidth}
              height={item.thumbHeight}
              decoding="async"
              loading="lazy"
              alt=""
              className="h-full w-full object-cover"
            />
            <span
              className={`absolute bottom-1 right-1 px-1 py-0.5 font-mono text-[0.58rem] leading-none bg-void/85 border border-line/60 ${
                isActive ? "text-crimson-hi font-bold" : "text-mute"
              }`}
              aria-hidden="true"
            >
              {pad2(idx + 1)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
