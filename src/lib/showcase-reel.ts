export const REEL = {
  headlineOneLine: true,
  liveChapter: true,
  ioThreshold: 0.35,
  hoverPreviewPx: 160,
  calloutStaggerMs: 120,
} as const;

/** Tunable parameters for the Section 04 Barcode Scan signature numeral ("04"). */
export const SCAN = {
  baseAlpha: 0.38,
  periodSec: 6.5,
  sweepSec: 1.3,
  tailPx: 140,
  barPeriodPx: 16,
  pointerRadiusPx: 90,
  lockMs: 400,
} as const;

export type ReelChapterType = "video" | "image" | "live";

export interface ReelState {
  activeIndex: number;
  previousIndex: number | null;
  transitionId: number;
  theaterOpen: boolean;
}

export type ReelAction =
  | { type: "GOTO"; index: number; count: number }
  | { type: "NEXT"; count: number }
  | { type: "PREV"; count: number }
  | { type: "OPEN_THEATER" }
  | { type: "CLOSE_THEATER" };

/** Wraps an integer chapter index safely into `[0, count - 1]`. */
export function wrapReelIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

export function nextReelIndex(index: number, count: number): number {
  return wrapReelIndex(index + 1, count);
}

export function prevReelIndex(index: number, count: number): number {
  return wrapReelIndex(index - 1, count);
}

export function createInitialReelState(): ReelState {
  return {
    activeIndex: 0,
    previousIndex: null,
    transitionId: 0,
    theaterOpen: false,
  };
}

/** Pure reducer driving chapter transitions and Theater dialog state. */
export function reelReducer(state: ReelState, action: ReelAction): ReelState {
  switch (action.type) {
    case "GOTO": {
      if (action.count <= 0) return state;
      const target = wrapReelIndex(action.index, action.count);
      if (target === state.activeIndex) return state;
      return {
        ...state,
        previousIndex: state.activeIndex,
        activeIndex: target,
        transitionId: state.transitionId + 1,
      };
    }
    case "NEXT": {
      if (action.count <= 1) return state;
      const target = nextReelIndex(state.activeIndex, action.count);
      return {
        ...state,
        previousIndex: state.activeIndex,
        activeIndex: target,
        transitionId: state.transitionId + 1,
      };
    }
    case "PREV": {
      if (action.count <= 1) return state;
      const target = prevReelIndex(state.activeIndex, action.count);
      return {
        ...state,
        previousIndex: state.activeIndex,
        activeIndex: target,
        transitionId: state.transitionId + 1,
      };
    }
    case "OPEN_THEATER":
      return state.theaterOpen ? state : { ...state, theaterOpen: true };
    case "CLOSE_THEATER":
      return state.theaterOpen ? { ...state, theaterOpen: false } : state;
  }
}

/** Formats duration or current playback timestamp into `mm:ss` (`"00:00"` for invalid inputs). */
export function formatTime(seconds: number): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return "00:00";
  }
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}