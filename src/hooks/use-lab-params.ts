"use client";

import { useCallback, useEffect, useState } from "react";
import { clampParam, createDefaultLabParams, setWeaveParam } from "@/lib/events";
import type { WeaveParamKey } from "@/three/config";

interface UseLabParamsArgs {
  isLiveActive: boolean;
  isInView: boolean;
}

export interface LabParamsController {
  params: Record<WeaveParamKey, number>;
  updateParam: (key: WeaveParamKey, rawValue: number) => void;
  resetParams: () => void;
}

const PARAM_KEYS: readonly WeaveParamKey[] = [
  "timeScale",
  "pointerRadius",
  "colorMix",
  "lineOpacity",
];

function dispatchAllDefaults(): Record<WeaveParamKey, number> {
  const defaults = createDefaultLabParams();
  for (const key of PARAM_KEYS) {
    setWeaveParam(key, defaults[key]);
  }
  return defaults;
}

/**
 * In-memory state bridge for the Section 04 LIVE SHADER LAB chapter.
 * Resets all `WeaveWorld` parameters when leaving the live chapter, when scrolled/moved offscreen,
 * on `RESET`, and upon component unmount — zero `localStorage` persistence.
 */
export function useLabParams({ isLiveActive, isInView }: UseLabParamsArgs): LabParamsController {
  const [params, setParams] = useState<Record<WeaveParamKey, number>>(() => createDefaultLabParams());

  const resetParams = useCallback(() => {
    const defaults = dispatchAllDefaults();
    setParams(defaults);
  }, []);

  const updateParam = useCallback((key: WeaveParamKey, rawValue: number) => {
    const clamped = clampParam(key, rawValue);
    setWeaveParam(key, clamped);
    setParams((prev) => (prev[key] === clamped ? prev : { ...prev, [key]: clamped }));
  }, []);

  // Auto-reset whenever user exits the live chapter or leaves viewport visibility.
  useEffect(() => {
    if (!isLiveActive || !isInView) {
      const defaults = dispatchAllDefaults();
      setParams(defaults);
    }
  }, [isLiveActive, isInView]);

  // Clean shutdown on unmount (e.g. route navigation off `/showcase`).
  useEffect(() => {
    return () => {
      dispatchAllDefaults();
    };
  }, []);

  return { params, updateParam, resetParams };
}
