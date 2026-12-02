"use client";

import { useId } from "react";
import { showcase, type Locale } from "@/content/site";
import { LAB_PARAMS, type WeaveParamKey } from "@/three/config";

const PARAM_KEYS: readonly WeaveParamKey[] = [
  "timeScale",
  "pointerRadius",
  "colorMix",
  "lineOpacity",
];

function formatParamValue(key: WeaveParamKey, value: number): string {
  if (key === "timeScale") return `${value.toFixed(2)}×`;
  if (key === "pointerRadius") return value.toFixed(1);
  return `${Math.round(value * 100)}%`;
}

interface LabPanelProps {
  locale: Locale;
  params: Record<WeaveParamKey, number>;
  lowTier: boolean;
  onChange: (key: WeaveParamKey, value: number) => void;
  onReset: () => void;
}

/**
 * Live WebGL shader control HUD inside Section 04 monitor when Chapter `live` is active.
 * Automatically replaces sliders with a static frame budget notice on governor `"low"`.
 */
export function LabPanel({
  locale,
  params,
  lowTier,
  onChange,
  onReset,
}: LabPanelProps) {
  const baseId = useId();
  const ctrl = showcase.controls;

  if (lowTier) {
    return (
      <div className="lab-panel lab-panel-low">
        <div className="lab-panel-header">
          <span className="lab-live-badge">
            <span className="lab-live-dot" aria-hidden="true" />
            <span>{ctrl.liveBadge[locale]}</span>
          </span>
          <span className="lab-panel-heading">{ctrl.liveLabHeading[locale]}</span>
        </div>
        <p className="lab-low-notice">{ctrl.liveLabLowTier[locale]}</p>
      </div>
    );
  }

  return (
    <div
      className="lab-panel"
      role="group"
      aria-label={ctrl.liveLabHeading[locale]}
    >
      <div className="lab-panel-header">
        <div className="flex items-center gap-2">
          <span className="lab-live-badge">
            <span className="lab-live-dot" aria-hidden="true" />
            <span>{ctrl.liveBadge[locale]}</span>
          </span>
          <span className="lab-panel-heading">{ctrl.liveLabHeading[locale]}</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="lab-reset-btn"
        >
          {ctrl.liveLabReset[locale]}
        </button>
      </div>

      <div className="lab-sliders">
        {PARAM_KEYS.map((key) => {
          const spec = LAB_PARAMS[key];
          const inputId = `${baseId}-${key}`;
          const value = params[key];
          return (
            <div key={key} className="lab-slider-row">
              <div className="lab-slider-meta">
                <label htmlFor={inputId} className="lab-slider-label">
                  {ctrl.liveLabParams[key][locale]}
                </label>
                <span className="lab-slider-val" data-param-val={key}>
                  {formatParamValue(key, value)}
                </span>
              </div>
              <input
                id={inputId}
                type="range"
                name={key}
                min={spec.min}
                max={spec.max}
                step={spec.step}
                value={value}
                onChange={(e) => onChange(key, Number(e.target.value))}
                className="lab-slider-input"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
