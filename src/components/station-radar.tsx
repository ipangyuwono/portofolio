"use client";

import { useEffect, useState } from "react";

import { SECTION_IDS, type Locale } from "@/content/site";
import { playBlip, playClick } from "@/lib/sound";

const RADAR_DEFINITIONS = [
  { id: SECTION_IDS.hero, label: "TOP" },
  { id: SECTION_IDS.about, label: "ABT" },
  { id: SECTION_IDS.work, label: "WRK" },
  { id: SECTION_IDS.showcase, label: "SHW" },
  { id: "others", label: "OTR" },
  { id: SECTION_IDS.contact, label: "CTC" },
] as const;

export const STATIONS_RADAR = RADAR_DEFINITIONS.map((def, idx) => ({
  ...def,
  code: String(idx + 1).padStart(2, "0"),
}));

export function StationRadar({ locale: _locale }: { locale: Locale }) {
  const [active, setActive] = useState<string>(SECTION_IDS.hero);

  useEffect(() => {
    const targets = STATIONS_RADAR.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => !!el);
    if (!targets.length || !("IntersectionObserver" in window)) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(e.target.id);
        }
      },
      { rootMargin: "-40% 0px -45% 0px" },
    );

    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);

  return (
    <aside
      className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 xl:flex flex-col items-end select-none"
      aria-label="Multiverse Station Radar"
    >
      {/* Background tracking rail */}
      <div className="relative flex flex-col items-end gap-7 py-3 pr-2">
        <div className="absolute top-0 bottom-0 right-[15px] w-px bg-gradient-to-b from-transparent via-line to-transparent" />

        {STATIONS_RADAR.map((s) => {
          const isCurrent = active === s.id;
          return (
            <a
              key={s.id}
              href={`#${s.id}`}
              onClick={() => playClick()}
              onPointerEnter={() => playBlip(1100, 0.02)}
              className="group relative z-1 flex items-center justify-end gap-2.5 transition-transform"
              aria-current={isCurrent ? "true" : undefined}
            >
              <span
                className={`font-mono text-[0.62rem] tracking-widest text-right transition-all ${
                  isCurrent ? "text-bone font-semibold translate-x-0 opacity-100" : "text-mute/50 group-hover:text-bone translate-x-1 opacity-70 group-hover:opacity-100"
                }`}
              >
                {s.code} {s.label}
              </span>
              <span
                className={`grid h-4 w-4 place-items-center rounded-full border transition-all ${
                  isCurrent
                    ? "border-crimson bg-crimson/20 shadow-[0_0_10px_var(--color-crimson)] scale-110"
                    : "border-line bg-void group-hover:border-bone/70 group-hover:scale-105"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-all ${
                    isCurrent ? "bg-bone shadow-[0_0_6px_#fff]" : "bg-transparent group-hover:bg-bone/60"
                  }`}
                />
              </span>
            </a>
          );
        })}
      </div>
    </aside>
  );
}