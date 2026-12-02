import { lerp } from "@/lib/math";

/** Maps a document scroll offset (px) to a position on the camera path (0..1). */
export interface Anchor {
  scroll: number;
  t: number;
}

/** Where a page section sits in the document, and which path position it owns. */
export interface StationRect {
  t: number;
  /** Document-space top (px). */
  top: number;
  height: number;
}

const MIN_GAP = 1;

/**
 * Turns measured section rectangles into strictly increasing scroll→path anchors.
 * - The first station is pinned to scroll 0 and the last to the maximum scroll, so the
 *   camera always starts at the beginning of the path and reaches its end at the footer.
 * - Middle stations are reached when the section is centred in the viewport.
 */
export function buildAnchors(stations: readonly StationRect[], viewportH: number, docH: number): Anchor[] {
  if (stations.length === 0) return [];
  const maxScroll = Math.max(0, docH - viewportH);
  const sorted = [...stations].sort((a, b) => a.t - b.t);
  const n = sorted.length;
  if (n === 1) return [{ scroll: 0, t: sorted[0]!.t }];

  const anchors: Anchor[] = sorted.map((s, i) => {
    let scroll = s.top + s.height / 2 - viewportH / 2;
    if (i === 0) scroll = 0;
    else if (i === n - 1) scroll = maxScroll;
    else if (maxScroll >= (n - 1) * MIN_GAP) {
      scroll = Math.min(Math.max(scroll, i * MIN_GAP), maxScroll - (n - 1 - i) * MIN_GAP);
    }
    return { scroll, t: s.t };
  });

  for (let i = 1; i < n; i++) {
    const prev = anchors[i - 1]!;
    const cur = anchors[i]!;
    if (cur.scroll < prev.scroll + MIN_GAP) cur.scroll = prev.scroll + MIN_GAP;
  }
  return anchors;
}

/** Flat at both ends (smoothstep) so the camera *dwells* while a section is being read. */
export const dwell = (u: number): number => u * u * (3 - 2 * u);

export function scrollToPathT(scroll: number, anchors: readonly Anchor[]): number {
  const n = anchors.length;
  if (n === 0) return 0;
  const first = anchors[0]!;
  const last = anchors[n - 1]!;
  if (scroll <= first.scroll) return first.t;
  if (scroll >= last.scroll) return last.t;

  let i = 1;
  while (i < n - 1 && anchors[i]!.scroll < scroll) i++;
  const a = anchors[i - 1]!;
  const b = anchors[i]!;
  const u = (scroll - a.scroll) / (b.scroll - a.scroll);
  return lerp(a.t, b.t, dwell(u));
}