"use client";

import { useEffect, useId, useRef, useState } from "react";
import { showcase, type Locale, type ReelChapter } from "@/content/site";
import { ReelTimeline } from "./reel-timeline";

interface TheaterDialogProps {
  open: boolean;
  locale: Locale;
  chapters: readonly ReelChapter[];
  activeIndex: number;
  lowTier: boolean;
  reducedMotion: boolean;
  onSelectChapter: (index: number) => void;
  onClose: () => void;
  onRestoreFocus: () => void;
}

/**
 * Native `<dialog>` Theater modal for full-attention 16:9 media inspection.
 * Locks root scroll (`theater-dialog-open`), traps Tab focus inside the panel,
 * restores opener focus on ESC/backdrop/close, and auto-closes if `live` chapter is chosen.
 */
export function TheaterDialog({
  open,
  locale,
  chapters,
  activeIndex,
  lowTier,
  reducedMotion,
  onSelectChapter,
  onClose,
  onRestoreFocus,
}: TheaterDialogProps) {
  const titleId = useId();
  const tabPrefix = useId();
  const panelPrefix = useId();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [videoError, setVideoError] = useState(false);

  const activeChapter = chapters[activeIndex] ?? chapters[0];
  const ctrl = showcase.controls;

  useEffect(() => {
    setVideoError(false);
  }, [activeChapter?.id]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    if (open && activeChapter?.type !== "live") {
      document.documentElement.classList.add("theater-dialog-open");
      if (!dlg.open) dlg.showModal();
      window.requestAnimationFrame(() => closeBtnRef.current?.focus());
    } else {
      document.documentElement.classList.remove("theater-dialog-open");
      if (dlg.open) dlg.close();
    }
  }, [activeChapter?.type, open]);

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove("theater-dialog-open");
    };
  }, []);

  const handleClose = () => {
    document.documentElement.classList.remove("theater-dialog-open");
    if (dialogRef.current?.open) dialogRef.current.close();
    onClose();
    onRestoreFocus();
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
      handleClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      handleClose();
      return;
    }

    if (e.key === "Tab" && panelRef.current) {
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], video[controls], [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const handleTimelineSelect = (idx: number) => {
    const target = chapters[idx];
    onSelectChapter(idx);
    if (target?.type === "live") {
      handleClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="project-dialog theater-dialog showcase-dialog-wide"
      aria-modal="true"
      aria-labelledby={open ? titleId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onKeyDown={handleKeyDown}
      onClick={handleBackdropClick}
    >
      {open && activeChapter && (
        <div
          ref={panelRef}
          className="project-dialog-panel relative flex h-full w-full flex-col overflow-hidden bg-void text-bone"
        >
          <span className="dialog-accent-rail" aria-hidden="true" />

          <header className="relative z-[1] flex shrink-0 items-center justify-between gap-3 border-b border-line/80 bg-ink/70 px-4 py-3 sm:px-6 backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-2.5 font-mono text-xs">
              <span className="h-2 w-2 shrink-0 rounded-full bg-crimson" aria-hidden="true" />
              <span className="font-bold tracking-[0.2em] text-crimson-hi">
                {ctrl.chapterPrefix[locale]} {activeChapter.code}
              </span>
              <span className="text-line" aria-hidden="true">//</span>
              <span id={titleId} className="truncate font-semibold tracking-wide text-bone">
                {activeChapter.title[locale]}
              </span>
              {activeChapter.media.placeholder && (
                <span className="tag !hidden sm:!inline-flex shrink-0">
                  {ctrl.placeholderStamp[locale]}
                </span>
              )}
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={handleClose}
              aria-label={ctrl.closeTheater[locale]}
              className="flex shrink-0 items-center gap-2 border border-line bg-void/90 px-3 py-1.5 font-mono text-[0.7rem] tracking-[0.14em] uppercase text-bone transition-colors hover:border-crimson hover:text-crimson-hi focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt cursor-pointer"
            >
              <span>{ctrl.closeTheater[locale]}</span>
              <span className="text-mute" aria-hidden="true">×</span>
            </button>
          </header>

          <div className="relative flex-1 min-h-0 flex flex-col justify-center gap-4 px-4 py-4 sm:px-8 sm:py-6 overflow-y-auto">
            <div
              id={`${panelPrefix}-${activeChapter.id}`}
              className="theater-stage-frame"
            >
              {activeChapter.type === "video" && !videoError ? (
                <video
                  src={activeChapter.media.src}
                  poster={activeChapter.media.poster}
                  preload="metadata"
                  controls
                  playsInline
                  onError={() => setVideoError(true)}
                  className="theater-stage-media"
                />
              ) : (
                <img
                  src={activeChapter.media.poster}
                  alt={activeChapter.title[locale]}
                  className="theater-stage-media"
                />
              )}
            </div>

            <p className="mx-auto max-w-2xl text-center text-sm text-mute leading-relaxed">
              {activeChapter.summary[locale]}
            </p>
          </div>

          <footer className="relative z-[1] shrink-0 border-t border-line/80 bg-ink/60 px-4 py-3 sm:px-6 backdrop-blur-md">
            <ReelTimeline
              chapters={chapters}
              activeIndex={activeIndex}
              locale={locale}
              panelIdPrefix={panelPrefix}
              tabIdPrefix={tabPrefix}
              currentTime={0}
              duration={0}
              reducedMotion={reducedMotion}
              lowTier={lowTier}
              onSelect={handleTimelineSelect}
              compact
            />
          </footer>
        </div>
      )}
    </dialog>
  );
}
