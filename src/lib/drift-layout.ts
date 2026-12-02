import { clamp, mulberry32 } from "@/lib/math";

export const DRIFT = {
  maxCards: { desktop: 12, mobile: 6 },
  parallaxPx: 28,
  scrollPx: 60,
  hoverScale: 1.08,
  tiltDeg: 6,
  sparks: { desktop: 20, mobile: 10 },
} as const;

export interface SafeRectPercent {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface DriftLayoutInput {
  aspect: number;
  safeRect: SafeRectPercent;
  seed?: number;
  /** Optional real stage width in px so CSS clamp() card footprints match pixel-accurately. */
  stageWidthPx?: number;
}

export interface DriftSlot {
  x: number;
  y: number;
  depth: 1 | 2 | 3 | 4 | 5;
  rot: number;
  order: number;
}

interface BoxState {
  index: number;
  x: number;
  y: number;
  hw: number;
  hh: number;
  depth: 1 | 2 | 3 | 4 | 5;
  rot: number;
}

/** Width percentage of stage by depth (1 far -> 5 near). */
export function estimateCardWidthPct(
  depth: 1 | 2 | 3 | 4 | 5,
  n: number,
  aspect: number,
  stageWidthPx?: number,
): number {
  const portrait = aspect < 0.8;
  const sparseScale = n <= 5 ? 1.12 : n >= 11 ? 0.92 : 1;

  if (portrait) {
    const mobileBase: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 25,
      2: 28,
      3: 32,
      4: 36,
      5: 40,
    };
    return clamp(mobileBase[depth] * (n <= 4 ? 1.06 : 1), 22, 43);
  }

  const refW = stageWidthPx && stageWidthPx > 0 ? stageWidthPx : aspect >= 1.7 ? 1440 : aspect <= 0.9 ? 768 : 1280;
  let wPct = 11;
  switch (depth) {
    case 1:
      wPct = 7.2;
      break;
    case 2:
      wPct = 9.2;
      break;
    case 3:
      wPct = 11.6;
      break;
    case 4:
      wPct = 14.4;
      break;
    case 5: {
      const clampedPx = clamp(refW * 0.17, 180, 340);
      wPct = (clampedPx / refW) * 100;
      break;
    }
  }
  return clamp(wPct * sparseScale, 6.5, 25);
}

function pickDepthSequence(n: number): Array<1 | 2 | 3 | 4 | 5> {
  if (n <= 0) return [];
  if (n === 1) return [5];
  if (n === 2) return [5, 3];
  if (n === 3) return [5, 4, 2];
  if (n === 4) return [5, 3, 4, 2];

  const cycle: Array<1 | 2 | 3 | 4 | 5> = [5, 2, 4, 1, 3, 5, 3, 4, 2, 1, 4, 3, 5, 2];
  return Array.from({ length: n }, (_, i) => cycle[i % cycle.length]!);
}

function enforceSafeAndBounds(
  b: BoxState,
  safe: SafeRectPercent,
  edgePadX: number,
  edgePadY: number,
): void {
  const minX = b.hw + edgePadX;
  const maxX = Math.max(minX, 100 - b.hw - edgePadX);
  const minY = b.hh + edgePadY;
  const maxY = Math.max(minY, 100 - b.hh - edgePadY);

  b.x = clamp(b.x, minX, maxX);
  b.y = clamp(b.y, minY, maxY);

  const overlapX = Math.min(b.x + b.hw, safe.right) - Math.max(b.x - b.hw, safe.left);
  const overlapY = Math.min(b.y + b.hh, safe.bottom) - Math.max(b.y - b.hh, safe.top);

  if (overlapX > 0 && overlapY > 0) {
    const candidates: Array<{ x: number; y: number; dist: number }> = [];
    const pushTop = safe.top - b.hh - 0.5;
    if (pushTop >= minY) candidates.push({ x: b.x, y: pushTop, dist: Math.abs(b.y - pushTop) });

    const pushBottom = safe.bottom + b.hh + 0.5;
    if (pushBottom <= maxY) candidates.push({ x: b.x, y: pushBottom, dist: Math.abs(pushBottom - b.y) });

    const pushLeft = safe.left - b.hw - 0.5;
    if (pushLeft >= minX) candidates.push({ x: pushLeft, y: b.y, dist: Math.abs(b.x - pushLeft) });

    const pushRight = safe.right + b.hw + 0.5;
    if (pushRight <= maxX) candidates.push({ x: pushRight, y: b.y, dist: Math.abs(pushRight - b.x) });

    if (candidates.length > 0) {
      candidates.sort((a, c) => a.dist - c.dist);
      b.x = clamp(candidates[0]!.x, minX, maxX);
      b.y = clamp(candidates[0]!.y, minY, maxY);
    } else {
      const scx = (safe.left + safe.right) / 2;
      const scy = (safe.top + safe.bottom) / 2;
      const dx = b.x - scx || 0.5;
      const dy = b.y - scy || 0.5;
      if (Math.abs(dy) >= Math.abs(dx)) {
        b.y = dy < 0 ? minY : maxY;
      } else {
        b.x = dx < 0 ? minX : maxX;
      }
    }
  }
}

export function driftLayout(
  n: number,
  { aspect, safeRect, seed = 2077, stageWidthPx }: DriftLayoutInput,
): DriftSlot[] {
  if (n <= 0) return [];

  const safeAspect = clamp(aspect, 0.35, 3.0);
  const portrait = safeAspect < 0.8;
  const maxEstimatedHw = portrait ? 24 : 13;
  const tightFlanks =
    portrait ||
    safeRect.left < maxEstimatedHw + 4 ||
    100 - safeRect.right < maxEstimatedHw + 4;
  const rng = mulberry32(seed);
  const depths = pickDepthSequence(n);
  const edgePadX = portrait ? 2.5 : 2.0;
  const edgePadY = portrait ? 2.0 : 2.5;

  const boxes: BoxState[] = depths.map((depth, i) => {
    const wPct = estimateCardWidthPct(depth, n, safeAspect, stageWidthPx);
    const hw = (wPct * 1.1) / 2;
    const hh = (wPct * safeAspect * 0.625 * 1.12) / 2;
    const rot = Number(((rng() * 2 - 1) * 6).toFixed(2));

    let x = 50;
    let y = 50;

    if (tightFlanks) {
      const upperCount = Math.ceil(n / 2);
      const isUpper = i < upperCount;
      const bandIdx = isUpper ? i : i - upperCount;
      const bandTotal = isUpper ? upperCount : Math.max(1, n - upperCount);
      const frac = bandTotal === 1 ? 0.5 : bandIdx / (bandTotal - 1);

      const xSpanMin = hw + edgePadX + 2;
      const xSpanMax = 100 - hw - edgePadX - 2;
      const bandX = xSpanMin + (xSpanMax - xSpanMin) * frac + (rng() - 0.5) * 6;

      if (isUpper) {
        const yAvailTop = Math.max(hh + edgePadY, safeRect.top - hh - 1.5);
        const yMin = hh + edgePadY;
        const arcOffset = bandTotal > 1 ? Math.sin(frac * Math.PI) * 4 : 0;
        y = clamp(
          yMin + (yAvailTop - yMin) * (0.55 - 0.25 * (depth / 5)) - arcOffset + (rng() - 0.5) * 3,
          yMin,
          yAvailTop,
        );
      } else {
        const yAvailBottom = Math.min(100 - hh - edgePadY, safeRect.bottom + hh + 1.5);
        const yMax = 100 - hh - edgePadY;
        const arcOffset = bandTotal > 1 ? Math.sin(frac * Math.PI) * 4 : 0;
        y = clamp(
          yAvailBottom + (yMax - yAvailBottom) * (0.42 + 0.32 * (depth / 5)) + arcOffset + (rng() - 0.5) * 3,
          yAvailBottom,
          yMax,
        );
      }
      x = bandX;
    } else {
      const baseAngle = -Math.PI * 0.72 + (i / n) * Math.PI * 2;
      const spiralTwist = ((depth - 3) * 0.14) + (rng() - 0.5) * 0.22;
      const angle = baseAngle + spiralTwist;
      const depthRadiusScale = 0.78 + (depth / 5) * 0.28 + (rng() - 0.5) * 0.06;
      const rx = 42 * depthRadiusScale;
      const ry = 36 * depthRadiusScale;

      x = 50 + Math.cos(angle) * rx;
      y = 50 + Math.sin(angle) * ry;
    }

    const state: BoxState = { index: i, x, y, hw, hh, depth, rot };
    enforceSafeAndBounds(state, safeRect, edgePadX, edgePadY);
    return state;
  });

  const iterations = 36;
  const gapX = portrait ? 2.0 : 2.2;
  const gapY = portrait ? 2.2 : 2.5;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]!;
        const b = boxes[j]!;
        const reqX = a.hw + b.hw + gapX;
        const reqY = a.hh + b.hh + gapY;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const penX = reqX - Math.abs(dx);
        const penY = reqY - Math.abs(dy);

        if (penX > 0 && penY > 0) {
          if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
            a.x -= reqX * 0.3;
            b.x += reqX * 0.3;
            continue;
          }
          if (penX / reqX < penY / reqY) {
            const push = penX * 0.52 * (dx >= 0 ? 1 : -1);
            a.x -= push;
            b.x += push;
          } else {
            const push = penY * 0.52 * (dy >= 0 ? 1 : -1);
            a.y -= push;
            b.y += push;
          }
        }
      }
    }

    for (const b of boxes) {
      enforceSafeAndBounds(b, safeRect, edgePadX, edgePadY);
    }
  }

  const orderedIndices = boxes
    .map((b) => ({ index: b.index, rank: b.depth * 100 + b.index }))
    .sort((a, c) => a.rank - c.rank);
  const orderMap = new Map<number, number>();
  orderedIndices.forEach((item, pos) => orderMap.set(item.index, pos));

  return boxes.map((b) => ({
    x: Number(b.x.toFixed(2)),
    y: Number(b.y.toFixed(2)),
    depth: b.depth,
    rot: b.rot,
    order: orderMap.get(b.index) ?? b.index,
  }));
}

export function computeDaysSince(startDate?: string, now = new Date()): number | null {
  if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate.trim())) return null;
  const parsed = Date.parse(`${startDate.trim()}T00:00:00Z`);
  if (Number.isNaN(parsed)) return null;
  const diffMs = now.getTime() - parsed;
  if (diffMs < 0) return 0;
  return Math.floor(diffMs / 86_400_000);
}
