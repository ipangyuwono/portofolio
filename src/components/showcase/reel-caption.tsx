"use client";

import type { RefObject } from "react";
import { showcase, type Locale, type ReelChapter } from "@/content/site";
import { ChamferButton } from "../chamfer-button";
import { ReelCalloutChips } from "./reel-callouts";

interface ReelCaptionProps {
  locale: Locale;
  activeChapter: ReelChapter;
  activeIndex: number;
  totalChapters: number;
  transitionId: number;
  lowTier: boolean;
  reducedMotion: boolean;
  theaterBtnRef: RefObject<HTMLButtonElement | null>;
  onOpenTheater: () => void;
}

/**
 * Asymmetric Screening Room caption bar below the timeline:
 * Left = CHAPTER 0X / 0N kicker + title + single sentence summary + stack chips;
 * Right = reused chamfer CTA (`THEATER`) opening `<dialog>` (hidden on `live` chapter).
 */
export function ReelCaption({
  locale,
  activeChapter,
  activeIndex,
  totalChapters,
  transitionId,
  lowTier,
  reducedMotion,
  theaterBtnRef,
  onOpenTheater,
}: ReelCaptionProps) {
  const ctrl = showcase.controls;
  const chapterIndexStr = `${String(activeIndex + 1).padStart(2, "0")} / ${String(totalChapters).padStart(2, "0")}`;
  const showTheaterCta = activeChapter.type !== "live";

  return (
    <div className="reel-caption-block">
      <div className="reel-caption-row">
        <div className="reel-caption-meta" aria-live="polite">
          <div className="reel-caption-kicker">
            <span className="reel-caption-code">
              {ctrl.chapterPrefix[locale]} {chapterIndexStr}
            </span>
            {activeChapter.role && (
              <>
                <span className="text-line" aria-hidden="true">·</span>
                <span className="reel-caption-role">{activeChapter.role[locale]}</span>
              </>
            )}
          </div>

          <h3 className="reel-caption-title">{activeChapter.title[locale]}</h3>
          <p className="reel-caption-summary">{activeChapter.summary[locale]}</p>

          <ul className="reel-caption-stack" aria-label="Tech stack">
            {activeChapter.stack.map((tech) => (
              <li key={tech} className="reel-stack-chip">
                {tech}
              </li>
            ))}
          </ul>
        </div>

        {showTheaterCta && (
          <div className="reel-caption-actions">
            <ChamferButton
              ref={theaterBtnRef}
              label={ctrl.theaterCta[locale]}
              onClick={onOpenTheater}
              sheenKey={transitionId}
              lowTier={lowTier}
              disableMotion={reducedMotion}
            />
          </div>
        )}
      </div>

      <ReelCalloutChips callouts={activeChapter.callouts} locale={locale} />
    </div>
  );
}
