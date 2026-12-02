"use client";

import type { Locale } from "@/content/site";
import { lab } from "@/content/site";
import { playClick, playBlip } from "@/lib/sound";
import type { WebLoadInputs } from "@/lib/physics/webLoad";

interface LoadControlsProps {
  inputs: WebLoadInputs;
  locale: Locale;
  setHeroMass: (val: number) => void;
  setPayloadMass: (val: number) => void;
  setDropHeight: (val: number) => void;
  setStopDistance: (val: number) => void;
  applyPreset: (preset: "static" | "sudden" | "elastic") => void;
  isSimulating: boolean;
  onTrigger: () => void;
  onReset: () => void;
}

export function LoadControls({
  inputs,
  locale,
  setHeroMass,
  setPayloadMass,
  setDropHeight,
  setStopDistance,
  applyPreset,
  isSimulating,
  onTrigger,
  onReset,
}: LoadControlsProps) {
  const t = lab;

  const handlePreset = (preset: "static" | "sudden" | "elastic") => {
    playClick();
    applyPreset(preset);
  };

  return (
    <div className="relative border border-line/60 bg-void/70 p-5 sm:p-6 backdrop-blur-md">
      {/* Corner HUD Reticle Brackets */}
      <span className="pointer-events-none absolute left-0 top-0 h-2 w-2 border-l border-t border-crimson/80" aria-hidden="true" />
      <span className="pointer-events-none absolute right-0 top-0 h-2 w-2 border-r border-t border-crimson/80" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-0 left-0 h-2 w-2 border-b border-l border-crimson/80" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-crimson/80" aria-hidden="true" />

      {/* Preset Buttons Header */}
      <div className="mb-6">
        <p className="font-mono text-[0.62rem] uppercase tracking-widest text-mute mb-2.5">
          {t.presetsTitle[locale]}
        </p>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handlePreset("static")}
            className={`px-2.5 py-1.5 font-mono text-xs uppercase tracking-wider border transition-all text-center ${
              inputs.dropHeight === 0
                ? "border-volt bg-volt/15 text-volt font-semibold shadow-[0_0_8px_rgba(74,130,255,0.2)]"
                : "border-line/60 bg-ink/60 text-mute hover:border-bone/60 hover:text-bone"
            }`}
          >
            {t.presets.static[locale]}
          </button>
          <button
            type="button"
            onClick={() => handlePreset("sudden")}
            className={`px-2.5 py-1.5 font-mono text-xs uppercase tracking-wider border transition-all text-center ${
              inputs.dropHeight === 20 && inputs.stopDistance === 0.5
                ? "border-crimson bg-crimson/15 text-crimson-hi font-semibold shadow-[0_0_8px_rgba(225,29,63,0.25)]"
                : "border-line/60 bg-ink/60 text-mute hover:border-bone/60 hover:text-bone"
            }`}
          >
            {t.presets.sudden[locale]}
          </button>
          <button
            type="button"
            onClick={() => handlePreset("elastic")}
            className={`px-2.5 py-1.5 font-mono text-xs uppercase tracking-wider border transition-all text-center ${
              inputs.dropHeight === 20 && inputs.stopDistance === 5.0
                ? "border-volt bg-volt/15 text-volt font-semibold shadow-[0_0_8px_rgba(74,130,255,0.2)]"
                : "border-line/60 bg-ink/60 text-mute hover:border-bone/60 hover:text-bone"
            }`}
          >
            {t.presets.elastic[locale]}
          </button>
        </div>
      </div>

      {/* Sliders Grid */}
      <div className="space-y-4 font-mono">
        {/* Hero Mass (ms) */}
        <div>
          <div className="flex items-center justify-between text-xs text-mute mb-1.5">
            <label htmlFor="hero-mass" className="uppercase tracking-wider">
              {t.inputs.heroMass[locale]}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="hero-mass-num"
                type="number"
                min={20}
                max={150}
                step={1}
                value={inputs.heroMass}
                onChange={(e) => setHeroMass(parseFloat(e.target.value) || 20)}
                className="w-16 rounded-xs border border-line/70 bg-void px-2 py-0.5 text-right text-xs text-bone focus:border-crimson focus:outline-none"
                aria-label={t.inputs.heroMass[locale]}
              />
              <span className="text-[0.68rem] text-mute">kg</span>
            </div>
          </div>
          <input
            id="hero-mass"
            type="range"
            min={20}
            max={150}
            step={1}
            value={inputs.heroMass}
            onChange={(e) => setHeroMass(parseFloat(e.target.value))}
            className="w-full h-1.5 accent-crimson bg-void border border-line/40 rounded-xs appearance-none cursor-pointer"
          />
        </div>

        {/* Payload Mass (mg) */}
        <div>
          <div className="flex items-center justify-between text-xs text-mute mb-1.5">
            <label htmlFor="payload-mass" className="uppercase tracking-wider">
              {t.inputs.payloadMass[locale]}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="payload-mass-num"
                type="number"
                min={10}
                max={150}
                step={1}
                value={inputs.payloadMass}
                onChange={(e) => setPayloadMass(parseFloat(e.target.value) || 10)}
                className="w-16 rounded-xs border border-line/70 bg-void px-2 py-0.5 text-right text-xs text-bone focus:border-crimson focus:outline-none"
                aria-label={t.inputs.payloadMass[locale]}
              />
              <span className="text-[0.68rem] text-mute">kg</span>
            </div>
          </div>
          <input
            id="payload-mass"
            type="range"
            min={10}
            max={150}
            step={1}
            value={inputs.payloadMass}
            onChange={(e) => setPayloadMass(parseFloat(e.target.value))}
            className="w-full h-1.5 accent-crimson bg-void border border-line/40 rounded-xs appearance-none cursor-pointer"
          />
        </div>

        {/* Drop Height (h) */}
        <div>
          <div className="flex items-center justify-between text-xs text-mute mb-1.5">
            <label htmlFor="drop-height" className="uppercase tracking-wider">
              {t.inputs.dropHeight[locale]}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="drop-height-num"
                type="number"
                min={0}
                max={60}
                step={1}
                value={inputs.dropHeight}
                onChange={(e) => setDropHeight(parseFloat(e.target.value) || 0)}
                className="w-16 rounded-xs border border-line/70 bg-void px-2 py-0.5 text-right text-xs text-bone focus:border-crimson focus:outline-none"
                aria-label={t.inputs.dropHeight[locale]}
              />
              <span className="text-[0.68rem] text-mute">m</span>
            </div>
          </div>
          <input
            id="drop-height"
            type="range"
            min={0}
            max={60}
            step={1}
            value={inputs.dropHeight}
            onChange={(e) => setDropHeight(parseFloat(e.target.value))}
            className="w-full h-1.5 accent-crimson bg-void border border-line/40 rounded-xs appearance-none cursor-pointer"
          />
        </div>

        {/* Stop Distance (d) */}
        <div>
          <div className="flex items-center justify-between text-xs text-mute mb-1.5">
            <label htmlFor="stop-distance" className="uppercase tracking-wider">
              {t.inputs.stopDistance[locale]}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="stop-distance-num"
                type="number"
                min={0.05}
                max={15}
                step={0.05}
                value={inputs.stopDistance}
                onChange={(e) => setStopDistance(parseFloat(e.target.value) || 0.05)}
                className="w-16 rounded-xs border border-line/70 bg-void px-2 py-0.5 text-right text-xs text-bone focus:border-crimson focus:outline-none"
                aria-label={t.inputs.stopDistance[locale]}
              />
              <span className="text-[0.68rem] text-mute">m</span>
            </div>
          </div>
          <input
            id="stop-distance"
            type="range"
            min={0.05}
            max={15}
            step={0.05}
            value={inputs.stopDistance}
            onChange={(e) => setStopDistance(parseFloat(e.target.value))}
            className="w-full h-1.5 accent-crimson bg-void border border-line/40 rounded-xs appearance-none cursor-pointer"
          />
        </div>
      </div>

      {/* Trigger & Reset Action Buttons */}
      <div className="mt-6 pt-4 border-t border-line/50 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            playClick();
            onTrigger();
          }}
          disabled={isSimulating}
          className="btn btn-primary !py-2 !px-4 text-xs font-mono tracking-wider flex-1 justify-center disabled:opacity-60"
        >
          {isSimulating ? t.sim.running[locale] : t.sim.trigger[locale]}
        </button>
        <button
          type="button"
          onClick={() => {
            playBlip(600, 0.03);
            onReset();
          }}
          className="border border-line/60 bg-ink/70 hover:border-bone/70 px-3.5 py-2 text-xs font-mono uppercase tracking-wider text-mute hover:text-bone transition-colors"
        >
          {t.sim.reset[locale]}
        </button>
      </div>
    </div>
  );
}
