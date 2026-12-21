import type { WallKind } from './Types';

export interface RectBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Full-height walls and closed doors always block reaching/interacting;
 * glass blocks unless `throughGlass` is true. Waist-high furniture
 * (`counter`, `cover`, `railing`) never blocks tabletop or across-table interactions.
 */
export function isInteractionBlocker(kind: WallKind, throughGlass = false): boolean {
  if (kind === 'wall' || kind === 'door') return true;
  if (kind === 'glass') return !throughGlass;
  return false;
}

export function pointInRect(px: number, py: number, r: RectBounds): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

/**
 * Liang-Barsky segment vs AABB intersection test.
 */
export function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r: RectBounds,
): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;

  const p = [-dx, dx, -dy, dy];
  const q = [x1 - r.x, r.x + r.w - x1, y1 - r.y, r.y + r.h - y1];

  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

export function hasClearLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rects: RectBounds[],
): boolean {
  for (const r of rects) {
    if (segmentIntersectsRect(x1, y1, x2, y2, r)) {
      return false;
    }
  }
  return true;
}
