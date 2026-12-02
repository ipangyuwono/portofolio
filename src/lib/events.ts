import { LAB_PARAMS, type WeaveParamKey } from "@/three/config";

export const WEAVE_PARAM = "weave:param" as const;

export const SHOWCASE_CHAPTER = "showcase:chapter" as const;

export interface ShowcaseChapterDetail {
  index: number;
  id: string;
}

/** Dispatches a DOM event when Section 04 changes active Screening Room chapter. */
export function emitShowcaseChapter(detail: ShowcaseChapterDetail): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ShowcaseChapterDetail>(SHOWCASE_CHAPTER, { detail }),
  );
}

export interface WeaveParamDetail {
  key: WeaveParamKey;
  value: number;
}

/** Pure clamp helper returning the default when value is NaN or non-finite. */
export function clampParam(key: WeaveParamKey, value: number): number {
  const spec = LAB_PARAMS[key];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return spec.def;
  }
  return Math.min(spec.max, Math.max(spec.min, value));
}

/** Returns a fresh map of default Live Lab parameter values. */
export function createDefaultLabParams(): Record<WeaveParamKey, number> {
  return {
    timeScale: LAB_PARAMS.timeScale.def,
    pointerRadius: LAB_PARAMS.pointerRadius.def,
    colorMix: LAB_PARAMS.colorMix.def,
    lineOpacity: LAB_PARAMS.lineOpacity.def,
  };
}

/** Dispatches a typed real-time parameter update from the DOM to WeaveWorld. */
export function setWeaveParam(key: WeaveParamKey, value: number): void {
  if (typeof window === "undefined") return;
  const clamped = clampParam(key, value);
  window.dispatchEvent(
    new CustomEvent<WeaveParamDetail>(WEAVE_PARAM, {
      detail: { key, value: clamped },
    }),
  );
}