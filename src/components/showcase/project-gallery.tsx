"use client";

import { useEffect, useRef } from "react";
import { type Locale, type ProjectMedia, work } from "@/content/site";

interface Props {
  screenshots: readonly ProjectMedia[];
  locale: Locale;
  enlargedIndex: number | null;
  onEnlarge: (index: number | null) => void;
}

/**
 * Displays 2–4 clickable project screenshots inside ProjectDialog.
 * Clicking a thumbnail enlarges it in-place inside the dialog and preserves focus on return.
 */
export function ProjectGallery({
  screenshots,
  locale,
  enlargedIndex,
  onEnlarge,
}: Props) {
  const ctrl = work.coverflowControls;
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const closeZoomBtnRef = useRef<HTMLButtonElement>(null);
  const prevEnlargedRef = useRef<number | null>(null);

  useEffect(() => {
    if (enlargedIndex !== null) {
      prevEnlargedRef.current = enlargedIndex;
      closeZoomBtnRef.current?.focus();
    } else if (prevEnlargedRef.current !== null) {
      const returnIdx = prevEnlargedRef.current;
      prevEnlargedRef.current = null;
      thumbRefs.current[returnIdx]?.focus();
    }
  }, [enlargedIndex]);

  if (screenshots.length === 0) return null;

  const activeShot = enlargedIndex !== null ? screenshots[enlargedIndex] ?? null : null;

  const handleCloseZoom = () => {
    onEnlarge(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-mono text-xs uppercase tracking-widest text-crimson-hi">
          {ctrl.galleryHeading[locale]}
        </h4>
        <span className="font-mono text-[0.62rem] uppercase tracking-wider text-mute/80">
          {ctrl.zoomHint[locale]}
        </span>
      </div>

      {/* Enlarged preview mode inside the dialog */}
      {activeShot ? (
        <div
          className="relative border border-crimson/70 bg-void p-2 space-y-2"
          role="region"
          aria-label={activeShot.alt[locale]}
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden border border-line/60 bg-ink">
            <img
              src={activeShot.src}
              width={activeShot.width}
              height={activeShot.height}
              decoding="async"
              alt={activeShot.alt[locale]}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            {activeShot.caption?.[locale] ? (
              <p className="text-xs text-bone/90">{activeShot.caption[locale]}</p>
            ) : (
              <span />
            )}
            <button
              ref={closeZoomBtnRef}
              type="button"
              onClick={handleCloseZoom}
              className="border border-line px-2.5 py-1 font-mono text-[0.68rem] uppercase tracking-wider text-bone hover:border-crimson hover:text-crimson-hi focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt cursor-pointer"
            >
              [ {ctrl.closeLightbox[locale]} ]
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {screenshots.slice(0, 4).map((shot, idx) => (
            <button
              key={shot.id}
              ref={(el) => {
                thumbRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => onEnlarge(idx)}
              aria-label={`${ctrl.zoomHint[locale]}: ${shot.alt[locale]}`}
              className="group relative overflow-hidden border border-line/70 bg-void text-left transition-colors hover:border-crimson focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt cursor-pointer"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-ink">
                <img
                  src={shot.src}
                  width={shot.width}
                  height={shot.height}
                  decoding="async"
                  loading="lazy"
                  alt={shot.alt[locale]}
                  className="shard-cover-img h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              {shot.caption?.[locale] && (
                <div className="border-t border-line/50 px-2.5 py-2">
                  <p className="text-[0.72rem] text-mute line-clamp-2 leading-snug group-hover:text-bone">
                    {shot.caption[locale]}
                  </p>
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}