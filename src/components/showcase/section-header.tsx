"use client";

import type { ReactNode, RefObject } from "react";

export interface SectionHeaderProps {
  index: string;
  label: string;
  kicker?: string | null;
  rightSlot?: ReactNode;
  headline: ReactNode;
  sub?: ReactNode;
  numeral?: ReactNode;
  headerRef?: RefObject<HTMLElement | null>;
  className?: string;
}

/**
 * Shared top signature header composition across Section 04 ("04 / 06 — SHOWCASE")
 * and Section 05 ("05 / 06 — OTHER"). Unifies container padding, HUD strip metrics,
 * optional dimmed secondary Japanese kicker, right KeyHints slot, headline, lead sub,
 * and declarative background section numeral.
 */
export function SectionHeader({
  index,
  label,
  kicker,
  rightSlot,
  headline,
  sub,
  numeral,
  headerRef,
  className = "",
}: SectionHeaderProps) {
  return (
    <header
      ref={headerRef}
      className={`section-header ${className}`.trim()}
      data-section-index={index}
    >
      {numeral}
      <div className="wrap section-top-stack">
        <div className="section-hud-strip">
          <p className="kicker section-hud-kicker">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-crimson" aria-hidden="true" />
            <span className="truncate">{label}</span>
            {kicker && (
              <span className="section-hud-jp-kicker hidden sm:inline" aria-hidden="true">
                · {kicker}
              </span>
            )}
          </p>
          {rightSlot}
        </div>

        {headline}
        {sub}
      </div>
    </header>
  );
}
