"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, type ReactNode } from "react";
import { type Locale } from "@/content/site";
import type { ShowcaseItem } from "@/lib/showcase-nav";

export interface ShowcaseDialogHandle {
  showModal: () => void;
  close: () => void;
}

interface Props {
  locale: Locale;
  item: ShowcaseItem | null;
  activeIndex: number | null;
  totalItems: number;
  prevItem: ShowcaseItem | null;
  nextItem: ShowcaseItem | null;
  titleId: string;
  closeLabel: string;
  closeText: string;
  wide?: boolean;
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
  onRestoreFocus: () => void;
  children?: ReactNode;
}

/**
 * Generalized native `<dialog>` shell driven solely by `ShowcaseItem`.
 * Handles top-layer focus trap, Escape handling, backdrop close, CSS class scroll-lock (`work-dialog-open`),
 * focus restoration to the opener element, and Prev/Next stepping across Coverflow items.
 */
export const ShowcaseDialog = forwardRef<ShowcaseDialogHandle, Props>(function ShowcaseDialog(
  {
    locale,
    item,
    activeIndex,
    totalItems,
    prevItem,
    nextItem,
    titleId,
    closeLabel,
    closeText,
    wide = false,
    onClose,
    onStep,
    onRestoreFocus,
    children,
  },
  ref,
) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useImperativeHandle(
    ref,
    () => ({
      showModal: () => {
        const dlg = dialogRef.current;
        if (!dlg) return;
        document.documentElement.classList.add("work-dialog-open");
        if (!dlg.open) dlg.showModal();
        window.requestAnimationFrame(() => closeBtnRef.current?.focus());
      },
      close: () => {
        const dlg = dialogRef.current;
        document.documentElement.classList.remove("work-dialog-open");
        if (dlg?.open) dlg.close();
      },
    }),
    [],
  );

  // Sync declarative mount state (e.g. direct deep link hash `#lainnya/<slug>`).
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (item && !dlg.open) {
      document.documentElement.classList.add("work-dialog-open");
      dlg.showModal();
      window.requestAnimationFrame(() => closeBtnRef.current?.focus());
    } else if (!item && dlg.open) {
      document.documentElement.classList.remove("work-dialog-open");
      dlg.close();
    }
  }, [item]);

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove("work-dialog-open");
    };
  }, []);

  const handleRequestClose = () => {
    document.documentElement.classList.remove("work-dialog-open");
    if (dialogRef.current?.open) dialogRef.current.close();
    onClose();
    onRestoreFocus();
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
      handleRequestClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      handleRequestClose();
      return;
    }

    // Do not steal left/right arrow keys when user is stepping inside nested ArchiveViewer
    const insideArchive = (e.target as HTMLElement | null)?.closest(".archive-viewer");
    if (!insideArchive && totalItems > 1) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        onStep(-1);
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        onStep(1);
        return;
      }
    }

    if (e.key === "Tab" && panelRef.current) {
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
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

  return (
    <dialog
      ref={dialogRef}
      className={`project-dialog ${wide ? "showcase-dialog-wide" : ""}`}
      aria-modal="true"
      aria-labelledby={item ? titleId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        handleRequestClose();
      }}
      onKeyDown={handleKeyDown}
      onClick={handleBackdropClick}
    >
      {item && (
        <div
          ref={panelRef}
          className="project-dialog-panel relative flex h-full w-full flex-col overflow-hidden bg-void text-bone"
          data-accent={item.accent}
        >
          <span className="dialog-accent-rail" aria-hidden="true" />
          <span className="dialog-ambient-glow" aria-hidden="true" />

          <header className="dialog-header relative z-[1] flex shrink-0 items-center justify-between gap-3 border-b border-line/80 bg-ink/60 px-4 py-3 sm:px-7 sm:py-3.5 backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3 font-mono text-xs">
              <span className="shard-cap-dot h-2 w-2 shrink-0 rounded-full" aria-hidden="true" />
              <span className="dialog-code-badge shrink-0 whitespace-nowrap font-bold tracking-[0.2em]">
                {item.code}
              </span>
              <span className="shrink-0 text-line" aria-hidden="true">//</span>
              <span className="truncate uppercase tracking-[0.16em] text-bone/80">
                {item.eyebrow}
              </span>
              <span className="dialog-meta-pill !hidden sm:!inline-flex shrink-0">
                {item.meta}
              </span>
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={handleRequestClose}
              aria-label={closeLabel}
              className="dialog-close-btn shrink-0 whitespace-nowrap border border-line/80 bg-void/80 px-3 py-1.5 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-mute transition-colors hover:border-crimson hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt cursor-pointer"
            >
              [ <span className="hidden sm:inline">ESC · </span>{closeText} ]
            </button>
          </header>

          <div className="relative z-[1] flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-6">
            {children}
          </div>

          <footer className="relative z-[1] flex shrink-0 items-center justify-between gap-3 border-t border-line/80 bg-ink/85 px-4 py-3 sm:px-7 font-mono text-xs backdrop-blur-md">
            {totalItems > 1 && prevItem ? (
              <button
                type="button"
                onClick={() => onStep(-1)}
                aria-label={prevItem.title[locale]}
                className="dialog-nav-btn flex min-w-0 items-center gap-2 border border-line/70 bg-void/70 px-3 py-1.5 text-mute hover:border-crimson hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt transition-colors cursor-pointer"
              >
                <span aria-hidden="true">←</span>
                <span className="shrink-0 font-bold text-bone/90">{prevItem.code}</span>
                <span className="hidden md:inline truncate max-w-[140px] text-mute/75">
                  · {prevItem.title[locale]}
                </span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2 tracking-[0.2em] text-mute/85">
              <span className="dialog-step-num font-bold text-bone">
                {activeIndex !== null ? String(activeIndex + 1).padStart(2, "0") : ""}
              </span>
              <span className="text-line">/</span>
              <span>{String(totalItems).padStart(2, "0")}</span>
            </div>

            {totalItems > 1 && nextItem ? (
              <button
                type="button"
                onClick={() => onStep(1)}
                aria-label={nextItem.title[locale]}
                className="dialog-nav-btn flex min-w-0 items-center gap-2 border border-line/70 bg-void/70 px-3 py-1.5 text-mute hover:border-crimson hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt transition-colors cursor-pointer"
              >
                <span className="hidden md:inline truncate max-w-[140px] text-mute/75">
                  {nextItem.title[locale]} ·
                </span>
                <span className="shrink-0 font-bold text-bone/90">{nextItem.code}</span>
                <span aria-hidden="true">→</span>
              </button>
            ) : (
              <span />
            )}
          </footer>
        </div>
      )}
    </dialog>
  );
});