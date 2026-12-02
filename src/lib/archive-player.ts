/**
 * Centralized knobs and pure state reducer for the Section 05 Archive Viewer.
 * Keeps timing, halftone cell sizing, spotlight geometry, and swipe thresholds
 * in a single immutable configuration object without any DOM dependencies.
 */
export const ARCHIVE = {
  autoplayMs: 5000,
  cell: 16,
  spotRadius: 180,
  dim: 0.78,
  swipePx: 40,
} as const;

export interface ArchivePlayerRef {
  collectionKey: string;
  index: number;
}

export interface ArchivePlayerState {
  collectionKey: string;
  count: number;
  index: number;
  previousRef: ArchivePlayerRef | null;
  transitionId: number;
  direction: "next" | "prev";
  paused: boolean;
}

export type ArchiveAction =
  | { type: "NEXT" }
  | { type: "PREV" }
  | { type: "GOTO"; index: number }
  | { type: "TOGGLE_PAUSE"; paused?: boolean }
  | { type: "RESET"; collectionKey: string; count: number };

/** Builds the initial deterministic player state for a discipline collection. */
export function createInitialArchiveState(
  collectionKey: string,
  count: number,
): ArchivePlayerState {
  return {
    collectionKey,
    count: Math.max(0, count),
    index: 0,
    previousRef: null,
    transitionId: 0,
    direction: "next",
    paused: false,
  };
}

/** Wraps an integer index safely into [0, count - 1]. */
export function wrapArchiveIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

/** Pure reducer driving frame transitions, boundary wrapping, and collection switches. */
export function archivePlayerReducer(
  state: ArchivePlayerState,
  action: ArchiveAction,
): ArchivePlayerState {
  switch (action.type) {
    case "NEXT": {
      if (state.count <= 1) return state;
      const nextIndex = wrapArchiveIndex(state.index + 1, state.count);
      return {
        ...state,
        previousRef: { collectionKey: state.collectionKey, index: state.index },
        index: nextIndex,
        transitionId: state.transitionId + 1,
        direction: "next",
      };
    }

    case "PREV": {
      if (state.count <= 1) return state;
      const prevIndex = wrapArchiveIndex(state.index - 1, state.count);
      return {
        ...state,
        previousRef: { collectionKey: state.collectionKey, index: state.index },
        index: prevIndex,
        transitionId: state.transitionId + 1,
        direction: "prev",
      };
    }

    case "GOTO": {
      if (state.count <= 0) return state;
      const target = wrapArchiveIndex(action.index, state.count);
      if (target === state.index) return state;
      return {
        ...state,
        previousRef: { collectionKey: state.collectionKey, index: state.index },
        index: target,
        transitionId: state.transitionId + 1,
        direction: target > state.index ? "next" : "prev",
      };
    }

    case "TOGGLE_PAUSE": {
      const nextPaused = action.paused !== undefined ? action.paused : !state.paused;
      if (nextPaused === state.paused) return state;
      return {
        ...state,
        paused: nextPaused,
      };
    }

    case "RESET": {
      const safeCount = Math.max(0, action.count);
      if (action.collectionKey === state.collectionKey && safeCount === state.count) {
        return state;
      }
      const hasOutgoing = state.count > 0;
      return {
        ...state,
        collectionKey: action.collectionKey,
        count: safeCount,
        index: 0,
        previousRef: hasOutgoing
          ? { collectionKey: state.collectionKey, index: state.index }
          : null,
        transitionId: hasOutgoing ? state.transitionId + 1 : state.transitionId,
        direction: "next",
      };
    }

    default:
      return state;
  }
}
