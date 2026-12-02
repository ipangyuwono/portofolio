"use client";

import dynamic from "next/dynamic";

import type { Locale } from "@/content/site";
import { lab, SECTION_IDS } from "@/content/site";

import { LoadControls } from "./LoadControls";
import { LoadReadout } from "./LoadReadout";
import { useWebLoad } from "./useWebLoad";

const DynamicCanvas = dynamic(
  () => import("./WebLoadCanvas").then((mod) => mod.WebLoadCanvas),
  {
    ssr: false,
    loading: () => (
      <div
        className="relative min-h-[460px] h-[520px] w-full border border-line/60 bg-void/90 flex items-center justify-center font-mono text-xs text-mute"
        aria-hidden="true"
      >
        <span className="animate-pulse">INITIALIZING 2D KINEMATICS ENGINE...</span>
      </div>
    ),
  },
);

export function WebLoadLab({ locale }: { locale: Locale }) {
  const {
    inputs,
    outputs,
    isSimulating,
    simId,
    setHeroMass,
    setPayloadMass,
    setDropHeight,
    setStopDistance,
    applyPreset,
    triggerSimulation,
    resetSimulation,
    setSimulating,
  } = useWebLoad();

  return (
    <section
      id={SECTION_IDS.lab}
      data-station="lab"
      className="section"
      aria-labelledby="lab-title"
    >
      <div className="wrap">
        {/* Section Header */}
        <div className="scrim max-w-2xl mb-12" data-reveal>
          <p className="kicker mb-4">{lab.kicker[locale]}</p>
          <h2 id="lab-title" className="display text-[clamp(2.4rem,5.5vw,4.8rem)]">
            {lab.heading[locale]}
          </h2>
          <p className="muted mt-5 text-base sm:text-lg">
            {lab.subheading[locale]}
          </p>
        </div>

        {/* Lab Grid Layout */}
        <div className="grid gap-8 lg:grid-cols-12 items-start" data-reveal>
          {/* Left Column: Interactive Controls & Metrics Readout */}
          <div className="space-y-6 lg:col-span-5">
            <LoadControls
              inputs={inputs}
              locale={locale}
              setHeroMass={setHeroMass}
              setPayloadMass={setPayloadMass}
              setDropHeight={setDropHeight}
              setStopDistance={setStopDistance}
              applyPreset={applyPreset}
              isSimulating={isSimulating}
              onTrigger={triggerSimulation}
              onReset={resetSimulation}
            />

            <LoadReadout outputs={outputs} locale={locale} />
          </div>

          {/* Right Column: 2D Dynamic Physics Simulation Canvas */}
          <div className="lg:col-span-7">
            <DynamicCanvas
              inputs={inputs}
              outputs={outputs}
              locale={locale}
              isSimulating={isSimulating}
              simId={simId}
              onSimComplete={() => setSimulating(false)}
            />
          </div>
        </div>
      </div>
    </section>
  );
}