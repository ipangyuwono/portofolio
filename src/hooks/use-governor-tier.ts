"use client";

import { useEffect, useState } from "react";
import { pickInitialTier, TIERS, type Tier } from "@/three/governor";

export type TierName = Tier["name"];

/** Evaluates active QualityGovernor tier, honoring `html[data-tier]` overrides for testing. */
export function resolveGovernorTier(reducedMotion: boolean): TierName {
  if (typeof window === "undefined") return "high";
  const override = document.documentElement.dataset.tier;
  if (override === "high" || override === "medium" || override === "low") {
    return override;
  }
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const idx = pickInitialTier({
    cores: nav.hardwareConcurrency,
    memoryGb: nav.deviceMemory,
    saveData: nav.connection?.saveData,
    coarsePointer: coarse,
    width: window.innerWidth,
    reducedMotion,
  });
  return TIERS[idx]?.name ?? "high";
}

/** Reactive hook tracking current QualityGovernor tier across resizes and `data-tier` mutations. */
export function useGovernorTier(reducedMotion: boolean): TierName {
  const [tier, setTier] = useState<TierName>("high");

  useEffect(() => {
    const sync = () => setTier(resolveGovernorTier(reducedMotion));
    sync();

    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-tier"],
    });
    window.addEventListener("resize", sync, { passive: true });
    return () => {
      mo.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, [reducedMotion]);

  return tier;
}
