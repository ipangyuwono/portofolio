"use client";

import { useCallback, useMemo, useState } from "react";

import {
  calculateWebLoad,
  clampStopDistance,
  DEFAULT_INPUTS,
  PRESETS,
  type WebLoadInputs,
  type WebLoadOutputs,
} from "@/lib/physics/webLoad";

export interface WebLoadState {
  inputs: WebLoadInputs;
  outputs: WebLoadOutputs;
  isSimulating: boolean;
  simId: number;
  setHeroMass: (val: number) => void;
  setPayloadMass: (val: number) => void;
  setDropHeight: (val: number) => void;
  setStopDistance: (val: number) => void;
  applyPreset: (preset: "static" | "sudden" | "elastic") => void;
  triggerSimulation: () => void;
  resetSimulation: () => void;
  setSimulating: (active: boolean) => void;
}

export function useWebLoad(): WebLoadState {
  const [inputs, setInputs] = useState<WebLoadInputs>(DEFAULT_INPUTS);
  const [isSimulating, setSimulating] = useState(false);
  const [simId, setSimId] = useState(0);

  const outputs = useMemo(() => calculateWebLoad(inputs), [inputs]);

  const setHeroMass = useCallback((val: number) => {
    setInputs((prev) => ({ ...prev, heroMass: Math.max(10, Math.min(250, Number.isFinite(val) ? val : prev.heroMass)) }));
  }, []);

  const setPayloadMass = useCallback((val: number) => {
    setInputs((prev) => ({ ...prev, payloadMass: Math.max(5, Math.min(200, Number.isFinite(val) ? val : prev.payloadMass)) }));
  }, []);

  const setDropHeight = useCallback((val: number) => {
    setInputs((prev) => ({ ...prev, dropHeight: Math.max(0, Math.min(100, Number.isFinite(val) ? val : prev.dropHeight)) }));
  }, []);

  const setStopDistance = useCallback((val: number) => {
    setInputs((prev) => ({ ...prev, stopDistance: clampStopDistance(Number.isFinite(val) ? val : prev.stopDistance) }));
  }, []);

  const applyPreset = useCallback((preset: "static" | "sudden" | "elastic") => {
    setInputs(PRESETS[preset]);
    setSimulating(false);
  }, []);

  const triggerSimulation = useCallback(() => {
    setSimId((id) => id + 1);
    setSimulating(true);
  }, []);

  const resetSimulation = useCallback(() => {
    setSimulating(false);
  }, []);

  return {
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
  };
}
