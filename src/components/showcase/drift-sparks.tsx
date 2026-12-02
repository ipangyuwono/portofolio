"use client";

import { DRIFT } from "@/lib/drift-layout";

interface Props {
  isMobile: boolean;
}

/**
 * Lightweight CSS-only ambient crimson/bone streak sparks rendered behind the card orbit.
 * Completely hidden in reduced-motion or QualityGovernor "low" tier via CSS rules.
 */
export function DriftSparks({ isMobile }: Props) {
  const count = isMobile ? DRIFT.sparks.mobile : DRIFT.sparks.desktop;
  return (
    <div className="drift-sparks pointer-events-none" aria-hidden="true">
      {Array.from({ length: count }, (_, idx) => (
        <i key={idx} className="drift-spark" data-tone={idx % 3 === 0 ? "bone" : "crimson"} />
      ))}
    </div>
  );
}
