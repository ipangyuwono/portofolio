"use client";

import { useEffect, useRef } from "react";
import type { Locale, ReelCallout } from "@/content/site";
import { REEL } from "@/lib/showcase-reel";

interface CalloutPinProps {
  callout: ReelCallout;
  index: number;
  locale: Locale;
}

function ReelCalloutPin({ callout, index, locale }: CalloutPinProps) {
  const pinRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = pinRef.current;
    if (!el) return;
    el.style.setProperty("--cx", `${callout.x}%`);
    el.style.setProperty("--cy", `${callout.y}%`);
    el.style.setProperty("--delay", `${index * REEL.calloutStaggerMs}ms`);
    el.style.setProperty("--len", "3.25rem");
  }, [callout.x, callout.y, index]);

  return (
    <div
      ref={pinRef}
      className="reel-callout-pin"
      data-side={callout.side}
    >
      <span className="reel-callout-dot" aria-hidden="true" />
      <span className="reel-callout-stem" aria-hidden="true" />
      <span className="reel-callout-label">{callout.label[locale]}</span>
    </div>
  );
}

/**
 * Desktop (`>= 1100px`) blueprint callout overlay anchored relative to the 16:9 monitor frame.
 * Draws stems outward with configurable stagger (`REEL.calloutStaggerMs`) and avoids viewport HUD margins.
 */
export function ReelCalloutsOverlay({
  callouts,
  chapterId,
  locale,
  reducedMotion,
}: {
  callouts: readonly ReelCallout[];
  chapterId: string;
  locale: Locale;
  reducedMotion: boolean;
}) {
  if (callouts.length === 0) return null;

  return (
    <div
      key={chapterId}
      className="reel-callouts-overlay"
      data-reduced-motion={reducedMotion ? "true" : "false"}
      aria-hidden="true"
    >
      {callouts.slice(0, 4).map((callout, idx) => (
        <ReelCalloutPin
          key={`${chapterId}-${idx}`}
          callout={callout}
          index={idx}
          locale={locale}
        />
      ))}
    </div>
  );
}

/**
 * Compact responsive chip strip rendered below the caption on `< 1100px` viewports
 * so mobile and tablet visitors receive every blueprint callout without screen clutter.
 */
export function ReelCalloutChips({
  callouts,
  locale,
}: {
  callouts: readonly ReelCallout[];
  locale: Locale;
}) {
  if (callouts.length === 0) return null;

  return (
    <ul className="reel-callout-chips" aria-label="Blueprint callouts">
      {callouts.slice(0, 4).map((callout, idx) => (
        <li key={idx} className="reel-callout-chip">
          <span className="reel-callout-chip-index" aria-hidden="true">
            {String(idx + 1).padStart(2, "0")}
          </span>
          <span>{callout.label[locale]}</span>
        </li>
      ))}
    </ul>
  );
}
