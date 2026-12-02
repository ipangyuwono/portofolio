"use client";

import { useEffect, useState } from "react";
import { type Locale, work } from "@/content/site";
import { computeDaysSince } from "@/lib/drift-layout";

interface Props {
  locale: Locale;
  totalProjects: number;
}

/**
 * Corner monospace HUD telemetry for Drift Gallery:
 * - Top-left `"SINCE <CAREER_START_YEAR>"` is rendered ONLY when owner configures careerStartYear.
 * - Bottom-right `"<N> PROJECTS"` uses live dataset length; `"<days> DAYS"` renders ONLY when startDate is configured.
 */
export function DriftHud({ locale, totalProjects }: Props) {
  const [daysElapsed, setDaysElapsed] = useState<number | null>(null);
  const ctrl = work.driftControls;

  useEffect(() => {
    setDaysElapsed(computeDaysSince(work.startDate));
  }, []);

  const hasCareerStart = typeof work.careerStartYear === "number" && Number.isFinite(work.careerStartYear);

  return (
    <div className="drift-hud pointer-events-none select-none font-mono text-[0.65rem] sm:text-xs uppercase tracking-[0.2em] text-mute">
      {hasCareerStart && (
        <div className="drift-hud-tl flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-crimson" aria-hidden="true" />
          <span>
            {ctrl.sinceLabel[locale]} {work.careerStartYear}
          </span>
        </div>
      )}

      <div className="drift-hud-br flex items-center gap-2.5 text-bone/85">
        <span className="h-1.5 w-1.5 rounded-full bg-volt" aria-hidden="true" />
        <span>
          {totalProjects} {ctrl.projectsCountUnit[locale]}
        </span>
        {daysElapsed !== null && (
          <>
            <span className="text-line" aria-hidden="true">·</span>
            <span className="text-mute">
              {daysElapsed} {ctrl.daysLabel[locale]}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
