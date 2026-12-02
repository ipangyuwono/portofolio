"use client";

import { useEffect, useState } from "react";

import type { Locale } from "@/content/site";
import { lab } from "@/content/site";
import type { WebLoadOutputs } from "@/lib/physics/webLoad";

interface LoadReadoutProps {
  outputs: WebLoadOutputs;
  locale: Locale;
}

export function LoadReadout({ outputs, locale }: LoadReadoutProps) {
  const t = lab;
  const { velocity, velocityKmh, deceleration, gLoad, status, staticT2, staticT1, dynT2, dynT1, minStopDistance4g } =
    outputs;

  // Debounced aria-live text announcement to avoid flooding screen readers on slider drag
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  useEffect(() => {
    const handle = setTimeout(() => {
      setLiveAnnouncement(
        `G-Load: ${gLoad.toFixed(1)} g, Status: ${status}, Dynamic T2: ${Math.round(dynT2)} N, Dynamic T1: ${Math.round(dynT1)} N`,
      );
    }, 450);
    return () => clearTimeout(handle);
  }, [gLoad, status, dynT2, dynT1]);

  return (
    <div className="relative border border-line/60 bg-void/75 p-5 sm:p-6 backdrop-blur-md">
      {/* Corner HUD Reticle Brackets */}
      <span className="pointer-events-none absolute left-0 top-0 h-2 w-2 border-l border-t border-crimson/80" aria-hidden="true" />
      <span className="pointer-events-none absolute right-0 top-0 h-2 w-2 border-r border-t border-crimson/80" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-0 left-0 h-2 w-2 border-b border-l border-crimson/80" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-crimson/80" aria-hidden="true" />

      {/* Header status pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/50 pb-4 mb-5">
        <span className="font-mono text-[0.65rem] uppercase tracking-widest text-mute">
          {t.readouts.statusPill[locale]}
        </span>
        <span
          className={`tag font-mono !text-xs !py-1 !px-3 font-semibold uppercase tracking-widest shadow-md transition-colors ${
            status === "SAFE"
              ? "!border-volt !bg-volt/15 !text-volt shadow-[0_0_12px_rgba(74,130,255,0.3)]"
              : status === "RISK"
              ? "!border-yellow-500 !bg-yellow-500/15 !text-yellow-400 shadow-[0_0_12px_rgba(234,179,8,0.3)]"
              : "!border-crimson !bg-crimson/20 !text-crimson-hi shadow-[0_0_14px_rgba(225,29,63,0.4)]"
          }`}
        >
          ● {status === "SAFE" ? t.status.safe[locale] : status === "RISK" ? t.status.risk[locale] : t.status.critical[locale]}
        </span>
      </div>

      {/* Tabular numeric grid */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 font-mono">
        {/* Impact Velocity */}
        <div className="border border-line/40 bg-ink/70 p-3">
          <p className="text-[0.65rem] uppercase tracking-wider text-mute mb-1">{t.readouts.velocity[locale]}</p>
          <p className="text-lg sm:text-xl font-bold tabular-nums text-bone">
            {velocity.toFixed(1)} <span className="text-xs font-normal text-mute">m/s</span>
          </p>
          <p className="text-[0.62rem] text-mute/80 tabular-nums">≈ {velocityKmh.toFixed(1)} km/h</p>
        </div>

        {/* Deceleration */}
        <div className="border border-line/40 bg-ink/70 p-3">
          <p className="text-[0.65rem] uppercase tracking-wider text-mute mb-1">{t.readouts.deceleration[locale]}</p>
          <p className="text-lg sm:text-xl font-bold tabular-nums text-bone">
            {deceleration.toFixed(1)} <span className="text-xs font-normal text-mute">m/s²</span>
          </p>
          <p className="text-[0.62rem] text-mute/80 tabular-nums">({(deceleration / 9.8).toFixed(1)} × g)</p>
        </div>

        {/* Dynamic G-Load Factor */}
        <div className="border border-line/40 bg-ink/70 p-3 col-span-2">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[0.65rem] uppercase tracking-wider text-mute">{t.readouts.gLoad[locale]}</p>
            <span
              className={`text-[0.65rem] uppercase tracking-wider font-semibold ${
                status === "SAFE" ? "text-volt" : status === "RISK" ? "text-yellow-400" : "text-crimson-hi"
              }`}
            >
              {gLoad.toFixed(1)} g
            </span>
          </div>
          {/* Visual G-meter bar */}
          <div className="h-2 w-full overflow-hidden bg-void border border-line/50 rounded-xs mb-1.5">
            <div
              className={`h-full transition-all duration-300 ${
                status === "SAFE" ? "bg-volt" : status === "RISK" ? "bg-yellow-400" : "bg-crimson"
              }`}
              style={{ width: `${Math.min(100, (gLoad / 50) * 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-[0.55rem] text-mute/70 uppercase">
            <span>0g (REST)</span>
            <span>5g (SAFE LIMIT)</span>
            <span>15g (CRITICAL)</span>
            <span>50g+</span>
          </div>
        </div>

        {/* Dynamic T2 (Payload Stop Tension) */}
        <div className="border border-crimson/50 bg-crimson/10 p-3">
          <p className="text-[0.65rem] uppercase tracking-wider text-crimson-hi mb-1">
            {t.readouts.dynT2[locale]}
          </p>
          <p className="text-lg sm:text-xl font-bold tabular-nums text-bone">
            {Math.round(dynT2).toLocaleString()} <span className="text-xs font-normal text-mute">N</span>
          </p>
          <p className="text-[0.62rem] text-mute/80 tabular-nums">
            ≈ {(dynT2 / 1000).toFixed(2)} kN
          </p>
        </div>

        {/* Dynamic T1 (Anchor Node Tension) */}
        <div className="border border-crimson/50 bg-crimson/10 p-3">
          <p className="text-[0.65rem] uppercase tracking-wider text-crimson-hi mb-1">
            {t.readouts.dynT1[locale]}
          </p>
          <p className="text-lg sm:text-xl font-bold tabular-nums text-bone">
            {Math.round(dynT1).toLocaleString()} <span className="text-xs font-normal text-mute">N</span>
          </p>
          <p className="text-[0.62rem] text-mute/80 tabular-nums">
            ≈ {(dynT1 / 1000).toFixed(2)} kN
          </p>
        </div>

        {/* Static Baseline T2 & T1 */}
        <div className="border border-line/30 bg-ink/50 p-2.5 text-xs text-mute">
          <p className="text-[0.6rem] uppercase tracking-wider mb-0.5">{t.readouts.staticT2[locale]}</p>
          <p className="font-semibold tabular-nums text-bone/90">
            {Math.round(staticT2)} N <span className="text-[0.65rem] text-mute/70">(mg·g)</span>
          </p>
        </div>

        <div className="border border-line/30 bg-ink/50 p-2.5 text-xs text-mute">
          <p className="text-[0.6rem] uppercase tracking-wider mb-0.5">{t.readouts.staticT1[locale]}</p>
          <p className="font-semibold tabular-nums text-bone/90">
            {Math.round(staticT1)} N <span className="text-[0.65rem] text-mute/70">(ms·g + T₂)</span>
          </p>
        </div>
      </div>

      {/* Target G Hint Box */}
      <div className="mt-5 border-t border-line/50 pt-3.5">
        <div className="flex items-center gap-2 text-xs font-mono text-mute">
          <span className="text-volt">ℹ</span>
          <span>{t.readouts.hintSafeDistance[locale]}</span>
          <span className="font-bold text-volt tabular-nums ml-auto">{minStopDistance4g.toFixed(2)} m</span>
        </div>
        <p className="mt-2 text-[0.62rem] text-mute/70 font-mono italic">
          * {t.disclaimer[locale]}
        </p>
      </div>

      {/* Screen Reader Live Region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
    </div>
  );
}
