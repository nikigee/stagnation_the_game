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

export function inflateRect(r: RectBounds, pad: number): RectBounds {
  return {
    x: r.x - pad,
    y: r.y - pad,
    w: r.w + pad * 2,
    h: r.h + pad * 2,
  };
}

/**
 * Tests whether a circle of `radius` can travel cleanly from (x1, y1) to (x2, y2)
 * without intersecting any obstacle rect (center ray + two parallel offset edge rays,
 * plus endpoint clearance checks so corners cannot be clipped).
 */
export function hasClearCorridor(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  radius: number,
  rects: RectBounds[],
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.001) {
    if (radius <= 0) return true;
    for (const r of rects) {
      if (pointInRect(x1, y1, inflateRect(r, radius))) return false;
    }
    return true;
  }

  if (!hasClearLine(x1, y1, x2, y2, rects)) return false;
  if (radius <= 0) return true;

  const nx = (-dy / len) * radius;
  const ny = (dx / len) * radius;
  return (
    hasClearLine(x1 + nx, y1 + ny, x2 + nx, y2 + ny, rects) &&
    hasClearLine(x1 - nx, y1 - ny, x2 - nx, y2 - ny, rects)
  );
}

/**
 * Verifies a ranged projectile fired from an actor's muzzle won't immediately impact
 * waist-high cover, counters, bulletproof glass, or wall corners.
 */
export function hasClearShot(
  originX: number,
  originY: number,
  targetX: number,
  targetY: number,
  muzzleOffset: number,
  projectileRadius: number,
  bulletBlockRects: RectBounds[],
): boolean {
  const dx = targetX - originX;
  const dy = targetY - originY;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return true;

  const ux = dx / dist;
  const uy = dy / dist;
  const muzzleDist = Math.min(muzzleOffset, Math.max(0, dist - 2));
  const mx = originX + ux * muzzleDist;
  const my = originY + uy * muzzleDist;

  for (const r of bulletBlockRects) {
    if (pointInRect(mx, my, r)) return false;
  }

  const clearance = Math.max(2, projectileRadius - 1);
  return hasClearCorridor(originX, originY, targetX, targetY, clearance, bulletBlockRects);
}
