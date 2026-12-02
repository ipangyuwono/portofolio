"use client";

import { forwardRef, useMemo } from "react";
import { ArrowUpRight } from "./icons";

export interface ChamferButtonProps {
  label: string;
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
  sheenKey?: number;
  lowTier?: boolean;
  disableMotion?: boolean;
  disabled?: boolean;
}

/**
 * Shared chamfered crimson CTA with diagonal clip-path, character text-roll hover,
 * diagonal arrow nudge, optional chapter-change sheen sweep, and wrapper drop-shadow focus/hover ring.
 */
export const ChamferButton = forwardRef<HTMLButtonElement, ChamferButtonProps>(function ChamferButton(
  {
    label,
    onClick,
    ariaLabel,
    className = "",
    sheenKey = 0,
    lowTier = false,
    disableMotion = false,
    disabled = false,
  },
  ref,
) {
  const chars = useMemo(() => Array.from(label), [label]);

  return (
    <span
      className={`others-cta-wrap ${className}`.trim()}
      data-governor={lowTier ? "low" : "ok"}
    >
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        className="others-cta-btn cursor-pointer"
      >
        {!disableMotion && !lowTier && sheenKey > 0 && (
          <span key={sheenKey} className="others-cta-sheen" aria-hidden="true" />
        )}
        <span className="sr-only">{label}</span>
        <span className="others-cta-roll" aria-hidden="true">
          {chars.map((char, cIdx) => (
            <span key={cIdx} className="char-slot">
              <span className="char-primary">{char === " " ? "\u00A0" : char}</span>
              <span className="char-clone">{char === " " ? "\u00A0" : char}</span>
            </span>
          ))}
        </span>
        <ArrowUpRight className="arrow others-cta-arrow" />
      </button>
    </span>
  );
});
