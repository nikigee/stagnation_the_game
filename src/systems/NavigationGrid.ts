import type { RectBounds } from '@/core/Geometry';
import { hasClearCorridor, hasClearLine, hasClearShot, inflateRect, pointInRect } from '@/core/Geometry';

export interface Vec2 {
  x: number;
  y: number;
}

export interface AllyPosition {
  id: string;
  x: number;
  y: number;
}

export interface FiringPositionOptions {
  bulletBlockRects: RectBounds[];
  preferredRange: number;
  visionRange: number;
  projectileRadius: number;
  muzzleOffset: number;
  bodyRadius: number;
  selfId: string;
  allies: ReadonlyArray<AllyPosition>;
  searchRadius?: number;
  flankSide?: -1 | 0 | 1;
}

export interface FlankTargetOptions {
  bulletBlockRects: RectBounds[];
  preferredRange: number;
  visionRange: number;
  projectileRadius: number;
  muzzleOffset: number;
  bodyRadius: number;
  selfId: string;
  allies: ReadonlyArray<AllyPosition>;
  preferredSide: -1 | 1;
}

const SQRT2 = Math.SQRT2;
const DIRS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, SQRT2],
  [1, -1, SQRT2],
  [-1, 1, SQRT2],
  [-1, -1, SQRT2],
];

/**
 * Pure TypeScript 2D A* Navigation Grid & Tactical Spatial Solver.
 *
 * Uses 20px cells with 14px hard obstacle inflation (guaranteeing open walkable
 * centers through all narrowest 58px–75px aisles/doorways across Episodes 1–7)
 * plus a 28px soft wall-proximity cost buffer so units glide down doorway
 * centers rather than scraping wall corners.
 */
export class NavigationGrid {
  readonly width: number;
  readonly height: number;
  readonly cellSize: number;
  readonly cols: number;
  readonly rows: number;
  readonly solidRects: RectBounds[];

  private readonly blocked: Uint8Array;
  private readonly cellCost: Float32Array;

  // Reusable zero-GC A* scratch buffers
  private readonly gScore: Float32Array;
  private readonly parent: Int32Array;
  private readonly openStamp: Uint32Array;
  private readonly closedStamp: Uint32Array;
  private readonly heapIdx: Int32Array;
  private readonly heapF: Float32Array;
  private stamp = 0;

  constructor(
    width: number,
    height: number,
    solidRects: RectBounds[],
    cellSize = 20,
    obstaclePad = 14,
    softWallPad = 28,
  ) {
    this.width = width;
    this.height = height;
    this.cellSize = cellSize;
    this.cols = Math.max(1, Math.ceil(width / cellSize));
    this.rows = Math.max(1, Math.ceil(height / cellSize));
    this.solidRects = solidRects;

    const total = this.cols * this.rows;
    this.blocked = new Uint8Array(total);
    this.cellCost = new Float32Array(total);
    this.cellCost.fill(1.0);

    this.gScore = new Float32Array(total);
    this.parent = new Int32Array(total);
    this.openStamp = new Uint32Array(total);
    this.closedStamp = new Uint32Array(total);
    this.heapIdx = new Int32Array(total);
    this.heapF = new Float32Array(total);

    this.bakeObstacles(obstaclePad, softWallPad);
  }

  private bakeObstacles(obstaclePad: number, softWallPad: number): void {
    const cs = this.cellSize;
    const cols = this.cols;
    const rows = this.rows;

    // 1) Soft wall-proximity cost penalty so A* naturally prefers hallway/doorway centers
    for (const r of this.solidRects) {
      const soft = inflateRect(r, softWallPad);
      const minC = Math.max(0, Math.floor(soft.x / cs));
      const maxC = Math.min(cols - 1, Math.floor((soft.x + soft.w) / cs));
      const minR = Math.max(0, Math.floor(soft.y / cs));
      const maxR = Math.min(rows - 1, Math.floor((soft.y + soft.h) / cs));
      for (let row = minR; row <= maxR; row++) {
        const cy = (row + 0.5) * cs;
        const rowOff = row * cols;
        for (let col = minC; col <= maxC; col++) {
          const cx = (col + 0.5) * cs;
          if (pointInRect(cx, cy, soft)) {
            this.cellCost[rowOff + col] = Math.max(this.cellCost[rowOff + col], 2.35);
          }
        }
      }
    }

    // 2) Hard obstacle blocking inflated by entity clearance radius
    for (const r of this.solidRects) {
      const hard = inflateRect(r, obstaclePad);
      const minC = Math.max(0, Math.floor(hard.x / cs));
      const maxC = Math.min(cols - 1, Math.floor((hard.x + hard.w) / cs));
      const minR = Math.max(0, Math.floor(hard.y / cs));
      const maxR = Math.min(rows - 1, Math.floor((hard.y + hard.h) / cs));
      for (let row = minR; row <= maxR; row++) {
        const cy = (row + 0.5) * cs;
        const rowOff = row * cols;
        for (let col = minC; col <= maxC; col++) {
          const cx = (col + 0.5) * cs;
          if (pointInRect(cx, cy, hard)) {
            this.blocked[rowOff + col] = 1;
          }
        }
      }
    }
  }

  worldToCell(x: number, y: number): { col: number; row: number } {
    return {
      col: Math.max(0, Math.min(this.cols - 1, Math.floor(x / this.cellSize))),
      row: Math.max(0, Math.min(this.rows - 1, Math.floor(y / this.cellSize))),
    };
  }

  cellToWorld(col: number, row: number): Vec2 {
    return {
      x: (col + 0.5) * this.cellSize,
      y: (row + 0.5) * this.cellSize,
    };
  }

  isWalkableCell(col: number, row: number): boolean {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return false;
    return this.blocked[row * this.cols + col] === 0;
  }

  isWalkableWorld(x: number, y: number): boolean {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return false;
    const { col, row } = this.worldToCell(x, y);
    return this.isWalkableCell(col, row);
  }

  getWallComfortCost(x: number, y: number): number {
    const { col, row } = this.worldToCell(x, y);
    return this.cellCost[row * this.cols + col];
  }

  findNearestWalkableCell(
    startCol: number,
    startRow: number,
    maxRadius = 8,
    worldX?: number,
    worldY?: number,
  ): { col: number; row: number } | null {
    if (this.isWalkableCell(startCol, startRow)) {
      return { col: startCol, row: startRow };
    }

    const originX = worldX ?? (startCol + 0.5) * this.cellSize;
    const originY = worldY ?? (startRow + 0.5) * this.cellSize;

    // Pass 1: Strictly prefer a walkable cell on the SAME side of any solid wall/partition
    let bestSameCol = -1;
    let bestSameRow = -1;
    let bestSameD2 = Infinity;

    // Pass 2 fallback: nearest Euclidean walkable cell if origin is inside a wall
    let bestAnyCol = -1;
    let bestAnyRow = -1;
    let bestAnyD2 = Infinity;

    for (let rad = 1; rad <= maxRadius; rad++) {
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
          const c = startCol + dc;
          const r = startRow + dr;
          if (!this.isWalkableCell(c, r)) continue;
          const pt = this.cellToWorld(c, r);
          const d2 = (pt.x - originX) ** 2 + (pt.y - originY) ** 2;

          if (d2 < bestAnyD2) {
            bestAnyD2 = d2;
            bestAnyCol = c;
            bestAnyRow = r;
          }

          if (d2 < bestSameD2 && hasClearLine(originX, originY, pt.x, pt.y, this.solidRects)) {
            bestSameD2 = d2;
            bestSameCol = c;
            bestSameRow = r;
          }
        }
      }
      if (bestSameCol !== -1) {
        return { col: bestSameCol, row: bestSameRow };
      }
    }

    if (bestAnyCol !== -1) {
      return { col: bestAnyCol, row: bestAnyRow };
    }
    return null;
  }

  /**
   * Computes a smooth, obstacle-free corner waypoint list from (startX, startY) to (goalX, goalY).
   * Returns an empty array if the goal is completely unreachable (e.g., behind a locked door).
   */
  findPath(
    startX: number,
    startY: number,
    goalX: number,
    goalY: number,
    bodyRadius = 14,
    maxExpansions = 4500,
  ): Vec2[] {
    const smoothRadius = Math.max(11, bodyRadius - 1);

    // Fast-path: unobstructed direct corridor straight to goal!
    if (hasClearCorridor(startX, startY, goalX, goalY, smoothRadius, this.solidRects)) {
      return [{ x: goalX, y: goalY }];
    }

    const scRaw = this.worldToCell(startX, startY);
    const gcRaw = this.worldToCell(goalX, goalY);
    const startCell = this.findNearestWalkableCell(scRaw.col, scRaw.row, 8, startX, startY);
    const goalCell = this.findNearestWalkableCell(gcRaw.col, gcRaw.row, 8, goalX, goalY);
    if (!startCell || !goalCell) return [];

    const cols = this.cols;
    const startIdx = startCell.row * cols + startCell.col;
    const goalIdx = goalCell.row * cols + goalCell.col;

    if (startIdx === goalIdx) {
      return [this.cellToWorld(goalCell.col, goalCell.row)];
    }

    // Increment stamp for O(1) buffer reset (wrap protection at 2^31)
    this.stamp++;
    if (this.stamp >= 0x7ffffff0) {
      this.openStamp.fill(0);
      this.closedStamp.fill(0);
      this.stamp = 1;
    }
    const stamp = this.stamp;

    let heapSize = 0;
    const pushHeap = (idx: number, fVal: number): void => {
      let i = heapSize++;
      this.heapIdx[i] = idx;
      this.heapF[i] = fVal;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (this.heapF[p] <= this.heapF[i]) break;
        const tmpIdx = this.heapIdx[p];
        const tmpF = this.heapF[p];
        this.heapIdx[p] = this.heapIdx[i];
        this.heapF[p] = this.heapF[i];
        this.heapIdx[i] = tmpIdx;
        this.heapF[i] = tmpF;
        i = p;
      }
    };

    const popHeap = (): number => {
      const top = this.heapIdx[0];
      heapSize--;
      if (heapSize > 0) {
        this.heapIdx[0] = this.heapIdx[heapSize];
        this.heapF[0] = this.heapF[heapSize];
        let i = 0;
        while (true) {
          const l = (i << 1) + 1;
          const r = l + 1;
          let smallest = i;
          if (l < heapSize && this.heapF[l] < this.heapF[smallest]) smallest = l;
          if (r < heapSize && this.heapF[r] < this.heapF[smallest]) smallest = r;
          if (smallest === i) break;
          const tmpIdx = this.heapIdx[i];
          const tmpF = this.heapF[i];
          this.heapIdx[i] = this.heapIdx[smallest];
          this.heapF[i] = this.heapF[smallest];
          this.heapIdx[smallest] = tmpIdx;
          this.heapF[smallest] = tmpF;
          i = smallest;
        }
      }
      return top;
    };

    const octile = (c1: number, r1: number, c2: number, r2: number): number => {
      const dx = Math.abs(c1 - c2);
      const dy = Math.abs(r1 - r2);
      return dx + dy + (SQRT2 - 2) * Math.min(dx, dy);
    };

    this.gScore[startIdx] = 0;
    this.parent[startIdx] = -1;
    this.openStamp[startIdx] = stamp;
    pushHeap(startIdx, octile(startCell.col, startCell.row, goalCell.col, goalCell.row));

    let found = false;
    let expansions = 0;

    while (heapSize > 0 && expansions < maxExpansions) {
      const curIdx = popHeap();
      if (this.closedStamp[curIdx] === stamp) continue;
      this.closedStamp[curIdx] = stamp;
      expansions++;

      if (curIdx === goalIdx) {
        found = true;
        break;
      }

      const curCol = curIdx % cols;
      const curRow = (curIdx - curCol) / cols;
      const curG = this.gScore[curIdx];

      for (let d = 0; d < DIRS.length; d++) {
        const dc = DIRS[d][0];
        const dr = DIRS[d][1];
        const stepDist = DIRS[d][2];
        const nc = curCol + dc;
        const nr = curRow + dr;

        if (!this.isWalkableCell(nc, nr)) continue;

        // Strict no-corner-cutting: diagonal step requires both orthogonal neighbors walkable!
        if (dc !== 0 && dr !== 0) {
          if (!this.isWalkableCell(curCol + dc, curRow) || !this.isWalkableCell(curCol, curRow + dr)) {
            continue;
          }
        }

        const nIdx = nr * cols + nc;
        if (this.closedStamp[nIdx] === stamp) continue;

        const tentativeG = curG + stepDist * this.cellCost[nIdx];
        if (this.openStamp[nIdx] !== stamp || tentativeG < this.gScore[nIdx]) {
          this.gScore[nIdx] = tentativeG;
          this.parent[nIdx] = curIdx;
          this.openStamp[nIdx] = stamp;
          const f = tentativeG + octile(nc, nr, goalCell.col, goalCell.row);
          pushHeap(nIdx, f);
        }
      }
    }

    if (!found) return [];

    // Reconstruct cell centers from start -> goal
    const raw: Vec2[] = [];
    let cur = goalIdx;
    while (cur !== -1) {
      const c = cur % cols;
      const r = (cur - c) / cols;
      raw.push(this.cellToWorld(c, r));
      cur = this.parent[cur];
    }
    raw.reverse();

    // Replace first point with actual start for smoothing anchor, and snap tail to exact goal if clear
    raw[0] = { x: startX, y: startY };
    const lastCellPt = raw[raw.length - 1];
    if (
      hasClearCorridor(lastCellPt.x, lastCellPt.y, goalX, goalY, smoothRadius, this.solidRects)
    ) {
      raw[raw.length - 1] = { x: goalX, y: goalY };
    }

    return this.smoothPath(raw, smoothRadius);
  }

  /**
   * Greedy corridor string-pulling: turns a dense grid staircase into minimal corner turns.
   */
  private smoothPath(raw: Vec2[], clearanceRadius: number): Vec2[] {
    if (raw.length <= 2) {
      return raw.length === 2 ? [raw[1]] : [];
    }

    const smoothed: Vec2[] = [];
    let anchor = 0;

    while (anchor < raw.length - 1) {
      let furthest = anchor + 1;
      for (let probe = raw.length - 1; probe > anchor + 1; probe--) {
        if (
          hasClearCorridor(
            raw[anchor].x,
            raw[anchor].y,
            raw[probe].x,
            raw[probe].y,
            clearanceRadius,
            this.solidRects,
          )
        ) {
          furthest = probe;
          break;
        }
      }
      smoothed.push(raw[furthest]);
      anchor = furthest;
    }

    return smoothed;
  }

  /**
   * Finds the best nearby walkable position that has an unobstructed projectile firing lane
   * (`hasClearShot`) to `(targetX, targetY)`, balancing quick peeking, preferred engagement range,
   * squad separation, and optional flanking preference.
   */
  findFiringPosition(
    enemyX: number,
    enemyY: number,
    targetX: number,
    targetY: number,
    opts: FiringPositionOptions,
  ): Vec2 | null {
    const searchRadius = opts.searchRadius ?? 260;
    const cs = this.cellSize;
    const maxCells = Math.ceil(searchRadius / cs);
    const center = this.worldToCell(enemyX, enemyY);

    const toTargetAngle = Math.atan2(targetY - enemyY, targetX - enemyX);
    const sideX = -Math.sin(toTargetAngle);
    const sideY = Math.cos(toTargetAngle);

    const maxShotRange = Math.max(opts.preferredRange + 90, opts.visionRange - 25);
    const minShotRange = Math.min(72, opts.preferredRange * 0.45);

    const candidates: Array<{ x: number; y: number; score: number }> = [];

    for (let dr = -maxCells; dr <= maxCells; dr++) {
      const r = center.row + dr;
      if (r < 0 || r >= this.rows) continue;
      for (let dc = -maxCells; dc <= maxCells; dc++) {
        // Sample every cell nearby, every 2nd cell farther out for low latency
        const manhattan = Math.abs(dr) + Math.abs(dc);
        if (manhattan > 6 && (Math.abs(dr) % 2 === 1 || Math.abs(dc) % 2 === 1)) continue;

        const c = center.col + dc;
        if (!this.isWalkableCell(c, r)) continue;

        const pt = this.cellToWorld(c, r);
        const moveDist = Math.hypot(pt.x - enemyX, pt.y - enemyY);
        if (moveDist > searchRadius || moveDist < 16) continue;

        const targetDist = Math.hypot(targetX - pt.x, targetY - pt.y);
        if (targetDist < minShotRange || targetDist > maxShotRange) continue;

        if (
          !hasClearShot(
            pt.x,
            pt.y,
            targetX,
            targetY,
            opts.muzzleOffset,
            opts.projectileRadius,
            opts.bulletBlockRects,
          )
        ) {
          continue;
        }

        // Score candidate: lower is better
        let score = moveDist * 1.15;
        score += Math.abs(targetDist - opts.preferredRange) * 0.55;
        score += (this.cellCost[r * this.cols + c] - 1.0) * 42;

        // Avoid stacking on top of living squadmates
        for (const ally of opts.allies) {
          if (ally.id === opts.selfId) continue;
          const ad = Math.hypot(pt.x - ally.x, pt.y - ally.y);
          if (ad < 58) {
            score += (58 - ad) * 2.4;
          }
        }

        // Optional lateral flank bias
        if (opts.flankSide) {
          const lateralDot = (pt.x - enemyX) * sideX + (pt.y - enemyY) * sideY;
          score -= lateralDot * opts.flankSide * 0.35;
        }

        candidates.push({ x: pt.x, y: pt.y, score });
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.score - b.score);

    // Verify true reachability for the top few candidates so we never pick behind a locked wall
    const limit = Math.min(4, candidates.length);
    for (let i = 0; i < limit; i++) {
      const cand = candidates[i];
      const path = this.findPath(enemyX, enemyY, cand.x, cand.y, opts.bodyRadius, 1200);
      if (path.length > 0) {
        return { x: cand.x, y: cand.y };
      }
    }

    return null;
  }

  /**
   * Selects an aggressive lateral flanking destination around `(targetX, targetY)` for flanker
   * archetypes (Breachers, Cyber-Psychos, Scrappers, Zealots), automatically favoring the wing
   * opposite existing squadmates to pinch Pliskin out of cover.
   */
  findFlankTarget(
    enemyX: number,
    enemyY: number,
    targetX: number,
    targetY: number,
    opts: FlankTargetOptions,
  ): Vec2 | null {
    const baseAngle = Math.atan2(enemyY - targetY, enemyX - targetX);
    const flankDist = Math.max(88, Math.min(185, opts.preferredRange * 0.95));

    // Count allies on left (+1) vs right (-1) wing to encourage pincer splits
    let leftAllies = 0;
    let rightAllies = 0;
    const fx = Math.cos(baseAngle);
    const fy = Math.sin(baseAngle);
    for (const ally of opts.allies) {
      if (ally.id === opts.selfId) continue;
      const ax = ally.x - targetX;
      const ay = ally.y - targetY;
      const cross = fx * ay - fy * ax;
      if (cross >= 0) leftAllies++;
      else rightAllies++;
    }

    const primarySide: -1 | 1 =
      leftAllies > rightAllies ? -1 : rightAllies > leftAllies ? 1 : opts.preferredSide;

    const candidateAngles = [
      baseAngle + primarySide * 0.95,
      baseAngle + primarySide * 1.45,
      baseAngle - primarySide * 0.95,
      baseAngle - primarySide * 1.45,
    ];

    let best: { x: number; y: number; score: number } | null = null;

    for (const a of candidateAngles) {
      const rawX = targetX + Math.cos(a) * flankDist;
      const rawY = targetY + Math.sin(a) * flankDist;
      const cell = this.worldToCell(rawX, rawY);
      const walkable = this.findNearestWalkableCell(cell.col, cell.row, 4, rawX, rawY);
      if (!walkable) continue;
      const pt = this.cellToWorld(walkable.col, walkable.row);

      if (
        !hasClearShot(
          pt.x,
          pt.y,
          targetX,
          targetY,
          opts.muzzleOffset,
          opts.projectileRadius,
          opts.bulletBlockRects,
        )
      ) {
        continue;
      }

      const path = this.findPath(enemyX, enemyY, pt.x, pt.y, opts.bodyRadius, 1800);
      if (path.length === 0) continue;

      let pathLen = 0;
      let px = enemyX;
      let py = enemyY;
      for (const wp of path) {
        pathLen += Math.hypot(wp.x - px, wp.y - py);
        px = wp.x;
        py = wp.y;
      }

      let score = pathLen;
      for (const ally of opts.allies) {
        if (ally.id === opts.selfId) continue;
        const ad = Math.hypot(pt.x - ally.x, pt.y - ally.y);
        if (ad < 72) score += (72 - ad) * 3.0;
      }

      if (!best || score < best.score) {
        best = { x: pt.x, y: pt.y, score };
      }
    }

    return best ? { x: best.x, y: best.y } : null;
  }

  /**
   * Computes an open, wall-safe retreat/orbit destination for `kiter` archetypes (Psy-Mage,
   * Nomad Tech) when Pliskin closes in—preventing them from backing blindly into walls or corners.
   */
  findKiteStep(
    enemyX: number,
    enemyY: number,
    targetX: number,
    targetY: number,
    bulletBlockRects: RectBounds[],
    bodyRadius: number,
    projectileRadius: number,
    muzzleOffset: number,
  ): Vec2 | null {
    const awayAngle = Math.atan2(enemyY - targetY, enemyX - targetX);
    const curDist = Math.hypot(enemyX - targetX, enemyY - targetY);
    const clearance = Math.max(11, bodyRadius - 2);

    const offsets = [0, 0.55, -0.55, 1.1, -1.1, 1.65, -1.65, 2.15, -2.15];
    const probeDists = [108, 70];

    let best: { x: number; y: number; score: number } | null = null;

    for (const d of probeDists) {
      for (const off of offsets) {
        const a = awayAngle + off;
        const px = enemyX + Math.cos(a) * d;
        const py = enemyY + Math.sin(a) * d;
        if (!this.isWalkableWorld(px, py)) continue;
        if (!hasClearCorridor(enemyX, enemyY, px, py, clearance, this.solidRects)) continue;

        const newDist = Math.hypot(px - targetX, py - targetY);
        const distGain = newDist - curDist;
        const wallCost = this.getWallComfortCost(px, py);
        const keepsShot = hasClearShot(
          px,
          py,
          targetX,
          targetY,
          muzzleOffset,
          projectileRadius,
          bulletBlockRects,
        );

        // Higher score is better
        let score = distGain * 1.35 + d * 0.25 - (wallCost - 1.0) * 34;
        if (keepsShot) score += 28;
        score -= Math.abs(off) * 10;

        if (!best || score > best.score) {
          best = { x: px, y: py, score };
        }
      }
    }

    return best ? { x: best.x, y: best.y } : null;
  }
}
