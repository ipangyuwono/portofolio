"use client";

import { others, type Locale } from "@/content/site";
import { Pause, Play } from "../icons";

interface Props {
  locale: Locale;
  disciplineCode: string;
  count: number;
  activeIndex: number;
  transitionId: number;
  paused: boolean;
  isAutoplayPaused: boolean;
  reducedMotion: boolean;
  onPrev: () => void;
  onNext: () => void;
  onGoto: (index: number) => void;
  onTogglePause: () => void;
  onSegmentAnimationEnd: () => void;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Overlay HUD rendered inside the Archive Frame:
 * Stories segmented progress bars, slow-blinking REC indicator,
 * frame counter, corner reticle brackets, and prev/pause/next controls.
 */
export function ArchiveHud({
  locale,
  disciplineCode,
  count,
  activeIndex,
  transitionId,
  paused,
  isAutoplayPaused,
  reducedMotion,
  onPrev,
  onNext,
  onGoto,
  onTogglePause,
  onSegmentAnimationEnd,
}: Props) {
  const ctrl = others.slideControls;
  const safeCount = Math.max(count, 1);

  return (
    <div className="pointer-events-none absolute inset-0 z-[6] flex flex-col justify-between p-3 sm:p-4">
      {/* Reused four corner brackets styled consistently with .reticle-corner */}
      <span className="archive-bracket reticle-corner c-tl" aria-hidden="true" />
      <span className="archive-bracket reticle-corner c-tr" aria-hidden="true" />
      <span className="archive-bracket reticle-corner c-br" aria-hidden="true" />
      <span className="archive-bracket reticle-corner c-bl" aria-hidden="true" />

      {/* Top cluster: Stories segmented progress + REC / ARCHIVE // CODE + FRAME XX/YY */}
      <div className="space-y-2.5">
        {count > 0 && (
          <div className="pointer-events-auto flex items-center gap-1.5" role="group" aria-label={ctrl.selectSegment[locale]}>
            {Array.from({ length: count }, (_, idx) => {
              const state = idx < activeIndex ? "done" : idx === activeIndex ? "active" : "idle";
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onGoto(idx)}
                  aria-label={`${ctrl.selectSegment[locale]} ${pad2(idx + 1)}/${pad2(count)}`}
                  aria-current={idx === activeIndex ? "step" : undefined}
                  className="group flex-1 py-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt"
                >
                  <span className="archive-seg-track block h-[3px] w-full overflow-hidden">
                    {state === "active" ? (
                      <span
                        key={`${disciplineCode}-${activeIndex}-${transitionId}`}
                        data-state={reducedMotion ? "done" : "active"}
                        data-paused={isAutoplayPaused ? "true" : "false"}
                        onAnimationEnd={onSegmentAnimationEnd}
                        className="archive-seg-fill block h-full w-full"
                      />
                    ) : (
                      <span
                        data-state={state}
                        className="archive-seg-fill block h-full w-full"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 font-mono text-[0.58rem] sm:text-[0.65rem] tracking-[0.12em] sm:tracking-[0.18em] text-bone">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xs border border-line/70 bg-void/80 px-2 sm:px-2.5 py-0.5 sm:py-1 backdrop-blur-sm whitespace-nowrap">
            <span className="archive-rec-dot inline-block h-1.5 w-1.5 rounded-full bg-crimson shrink-0" aria-hidden="true" />
            <span className="text-crimson-hi font-bold">{ctrl.recLabel[locale]}</span>
            <span className="text-line" aria-hidden="true">|</span>
            <span>ARCHIVE // {disciplineCode}</span>
          </div>

          <div className="inline-flex items-center rounded-xs border border-line/70 bg-void/80 px-2 sm:px-2.5 py-0.5 sm:py-1 backdrop-blur-sm text-mute whitespace-nowrap shrink-0">
            {ctrl.frameLabel[locale]} {pad2(count > 0 ? activeIndex + 1 : 0)}/{pad2(safeCount)}
          </div>
        </div>
      </div>

      {/* Bottom tactical controls preserved cleanly in bottom-right corner */}
      {count > 1 && (
        <div className="flex items-end justify-end">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onPrev}
              aria-label={ctrl.prev[locale]}
              className="grid h-8 w-8 place-items-center border border-line bg-void/85 text-bone backdrop-blur-sm transition-colors hover:border-crimson hover:text-crimson-hi focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt cursor-pointer font-mono text-xs"
            >
              ←
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={paused ? ctrl.play[locale] : ctrl.pause[locale]}
              aria-pressed={paused}
              className="grid h-8 w-8 place-items-center border border-line bg-void/85 text-bone backdrop-blur-sm transition-colors hover:border-volt hover:text-volt focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt cursor-pointer"
            >
              {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label={ctrl.next[locale]}
              className="grid h-8 w-8 place-items-center border border-line bg-void/85 text-bone backdrop-blur-sm transition-colors hover:border-crimson hover:text-crimson-hi focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt cursor-pointer font-mono text-xs"
            >
              →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
