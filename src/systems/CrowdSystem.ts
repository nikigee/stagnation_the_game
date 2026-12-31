import type Phaser from 'phaser';
import type { CrowdClusterDef, CrowdConfig } from '@/core/Types';

export interface CrowdAgent {
  id: number;
  kind: 'walker' | 'cluster';
  x: number;
  y: number;
  /** Home/anchor position for cluster agents */
  homeX: number;
  homeY: number;
  /** Base travel direction & speed for lane walkers */
  axis: 'x' | 'y';
  dir: 1 | -1;
  laneStart: number;
  laneEnd: number;
  laneBandCenter: number;
  speed: number;
  /** Current soft-parting / scatter offset */
  offsetX: number;
  offsetY: number;
  scatterVx: number;
  scatterVy: number;
  /** Visual properties */
  radius: number;
  angle: number;
  hasUmbrella: boolean;
  rimColor: number;
  bobPhase: number;
  alpha: number;
  scattering: boolean;
}

const DEFAULT_MAX_COUNT = 140;
const WALKERS_PER_100PX_AT_FULL = 2.6;
const PART_RADIUS = 56;
const PART_MAX_OFFSET = 28;
const SCATTER_RADIUS = 280;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pure helper that builds crowd agents deterministically from a CrowdConfig.
 * Exported so unit tests can verify density scaling, lanes, clusters, and umbrellas headlessly.
 */
export function generateCrowdAgents(config: CrowdConfig, seed = 2083): CrowdAgent[] {
  const density = Math.max(0, Math.min(1, config.density));
  if (density <= 0) return [];

  const rand = mulberry32(seed);
  const maxCount = Math.max(1, config.maxCount ?? DEFAULT_MAX_COUNT);
  const umbrellaRatio = Math.max(0, Math.min(1, config.umbrellaRatio ?? 0.4));
  const rimA = config.rimColor ?? 0x38bdf8;
  const rimB = config.secondaryRimColor ?? 0xc084fc;

  const agents: CrowdAgent[] = [];
  let nextId = 1;

  // Populate two-way sidewalk lanes
  for (const lane of config.lanes) {
    const length = Math.max(0, Math.abs(lane.end - lane.start));
    const weight = lane.weight ?? 1;
    const rawCount = Math.round((length / 100) * WALKERS_PER_100PX_AT_FULL * weight * density);
    const count = Math.max(density > 0 ? 1 : 0, rawCount);

    for (let i = 0; i < count && agents.length < maxCount; i++) {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const t = rand();
      const bandFrac = dir === 1 ? 0.16 + rand() * 0.34 : 0.5 + rand() * 0.34;
      const bandPos = lane.bandMin + (lane.bandMax - lane.bandMin) * bandFrac;
      const travelPos = lane.start + (lane.end - lane.start) * t;
      const minSpd = lane.minSpeed ?? 36;
      const maxSpd = lane.maxSpeed ?? 78;
      const speed = minSpd + rand() * Math.max(1, maxSpd - minSpd);

      const x = lane.axis === 'x' ? travelPos : bandPos;
      const y = lane.axis === 'x' ? bandPos : travelPos;
      const angle =
        lane.axis === 'x'
          ? dir === 1
            ? 0
            : Math.PI
          : dir === 1
            ? Math.PI / 2
            : -Math.PI / 2;

      agents.push({
        id: nextId++,
        kind: 'walker',
        x,
        y,
        homeX: x,
        homeY: y,
        axis: lane.axis,
        dir,
        laneStart: Math.min(lane.start, lane.end),
        laneEnd: Math.max(lane.start, lane.end),
        laneBandCenter: bandPos,
        speed,
        offsetX: 0,
        offsetY: 0,
        scatterVx: 0,
        scatterVy: 0,
        radius: 9 + rand() * 3,
        angle,
        hasUmbrella: rand() < umbrellaRatio,
        rimColor: rand() < 0.65 ? rimA : rimB,
        bobPhase: rand() * Math.PI * 2,
        alpha: 0.72 + rand() * 0.18,
        scattering: false,
      });
    }
  }

  // Populate static / gently swaying landmark clusters
  const clusters: CrowdClusterDef[] = config.clusters ?? [];
  for (const cl of clusters) {
    const count = Math.max(0, Math.round(cl.maxAgents * density));
    for (let i = 0; i < count && agents.length < maxCount; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * cl.radius;
      const x = cl.x + Math.cos(a) * dist;
      const y = cl.y + Math.sin(a) * dist;

      agents.push({
        id: nextId++,
        kind: 'cluster',
        x,
        y,
        homeX: x,
        homeY: y,
        axis: 'x',
        dir: 1,
        laneStart: x,
        laneEnd: x,
        laneBandCenter: y,
        speed: 0,
        offsetX: 0,
        offsetY: 0,
        scatterVx: 0,
        scatterVy: 0,
        radius: 9 + rand() * 2.5,
        angle: rand() * Math.PI * 2,
        hasUmbrella: rand() < umbrellaRatio * 0.9,
        rimColor: rand() < 0.55 ? rimA : rimB,
        bobPhase: rand() * Math.PI * 2,
        alpha: 0.74 + rand() * 0.16,
        scattering: false,
      });
    }
  }

  return agents;
}

/**
 * Pure simulation tick for a single list of crowd agents.
 * Exported so unit tests can assert lane wrapping, soft-parting, and scatter behavior headlessly.
 */
export function stepCrowdAgents(
  agents: CrowdAgent[],
  dt: number,
  playerX: number,
  playerY: number,
  elapsedSec: number,
): void {
  const clampedDt = Math.min(0.05, Math.max(0, dt));

  for (const a of agents) {
    // 1. Scattering outward after confrontation / gunfire
    if (a.scattering) {
      a.x += a.scatterVx * clampedDt;
      a.y += a.scatterVy * clampedDt;
      a.alpha = Math.max(0, a.alpha - clampedDt * 0.36);
      continue;
    }

    // 2. Normal two-way lane travel or gentle cluster sway
    if (a.kind === 'walker') {
      if (a.axis === 'x') {
        a.x += a.dir * a.speed * clampedDt;
        if (a.dir === 1 && a.x > a.laneEnd + 28) a.x = a.laneStart - 28;
        if (a.dir === -1 && a.x < a.laneStart - 28) a.x = a.laneEnd + 28;
      } else {
        a.y += a.dir * a.speed * clampedDt;
        if (a.dir === 1 && a.y > a.laneEnd + 28) a.y = a.laneStart - 28;
        if (a.dir === -1 && a.y < a.laneStart - 28) a.y = a.laneEnd + 28;
      }
    } else {
      a.x = a.homeX + Math.sin(elapsedSec * 0.8 + a.bobPhase) * 2.2;
      a.y = a.homeY + Math.cos(elapsedSec * 0.7 + a.bobPhase) * 1.6;
    }

    // 3. Soft-parting nudge away from player (never blocks movement)
    const dx = a.x + a.offsetX - playerX;
    const dy = a.y + a.offsetY - playerY;
    const dist = Math.hypot(dx, dy);

    let targetOx = 0;
    let targetOy = 0;
    let targetAlpha = a.kind === 'walker' ? 0.78 : 0.8;

    if (dist < PART_RADIUS) {
      const push = (1 - dist / PART_RADIUS) * PART_MAX_OFFSET;
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : 1;
      targetOx = nx * push;
      targetOy = ny * push;
      targetAlpha = 0.42 + (dist / PART_RADIUS) * 0.36;
    }

    const lerp = Math.min(1, clampedDt * 8);
    a.offsetX += (targetOx - a.offsetX) * lerp;
    a.offsetY += (targetOy - a.offsetY) * lerp;
    a.alpha += (targetAlpha - a.alpha) * lerp;
  }
}

export class CrowdSystem {
  private scene: Phaser.Scene;
  private gfx: Phaser.GameObjects.Graphics | null = null;
  private config: CrowdConfig | null = null;
  private agents: CrowdAgent[] = [];
  private elapsedSec = 0;
  private seed = 2083;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  loadZone(config?: CrowdConfig, seed = 2083): void {
    this.clear();
    if (!config) return;
    this.config = { ...config };
    this.seed = seed;
    this.elapsedSec = 0;
    this.agents = generateCrowdAgents(this.config, this.seed);
    this.gfx = this.scene.add.graphics().setDepth(16);
    this.render();
  }

  setDensity(density: number): void {
    if (!this.config) return;
    this.config = { ...this.config, density: Math.max(0, Math.min(1, density)) };
    this.agents = generateCrowdAgents(this.config, this.seed);
    this.render();
  }

  getCount(): number {
    return this.agents.length;
  }

  getAgents(): readonly CrowdAgent[] {
    return this.agents;
  }

  /**
   * Pushes nearby silhouettes outward in a panicked scatter away from (originX, originY).
   */
  triggerScatter(originX: number, originY: number, radius = SCATTER_RADIUS): void {
    for (const a of this.agents) {
      if (a.scattering) continue;
      const dx = a.x + a.offsetX - originX;
      const dy = a.y + a.offsetY - originY;
      const dist = Math.hypot(dx, dy);
      if (dist > radius) continue;
      const nx = dist > 0.001 ? dx / dist : Math.cos(a.bobPhase);
      const ny = dist > 0.001 ? dy / dist : Math.sin(a.bobPhase);
      const speed = 160 + (1 - dist / radius) * 140;
      a.scattering = true;
      a.scatterVx = nx * speed;
      a.scatterVy = ny * speed;
      a.angle = Math.atan2(ny, nx);
    }
  }

  update(dt: number, playerX: number, playerY: number): void {
    if (!this.gfx || this.agents.length === 0) return;
    this.elapsedSec += dt;
    stepCrowdAgents(this.agents, dt, playerX, playerY, this.elapsedSec);
    this.render();
  }

  private render(): void {
    const gfx = this.gfx;
    if (!gfx) return;
    gfx.clear();

    for (const a of this.agents) {
      if (a.alpha <= 0.02) continue;

      const bob =
        a.kind === 'walker' ? Math.sin(this.elapsedSec * 7 + a.bobPhase) * 1.1 : 0;
      const rx = a.x + a.offsetX;
      const ry = a.y + a.offsetY + bob;

      // Ground contact shadow
      gfx.fillStyle(0x000000, a.alpha * 0.42);
      gfx.fillEllipse(rx, ry + 3, a.radius * 2.1, a.radius * 1.6);

      if (a.hasUmbrella) {
        // Dark monochrome umbrella dome with subtle neon rim edge
        const ur = a.radius + 5.5;
        gfx.fillStyle(0x090d16, a.alpha * 0.92);
        gfx.fillCircle(rx, ry, ur);
        gfx.lineStyle(1.4, a.rimColor, a.alpha * 0.38);
        gfx.strokeCircle(rx, ry, ur);
        // Inner spoke sheen
        gfx.lineStyle(1, 0x334155, a.alpha * 0.35);
        gfx.beginPath();
        gfx.moveTo(rx - ur * 0.72, ry);
        gfx.lineTo(rx + ur * 0.72, ry);
        gfx.moveTo(rx, ry - ur * 0.72);
        gfx.lineTo(rx, ry + ur * 0.72);
        gfx.strokePath();
      } else {
        // Matte near-black shoulders/torso silhouette
        const cos = Math.cos(a.angle);
        const sin = Math.sin(a.angle);
        const sx = rx - sin * (a.radius * 0.65);
        const sy = ry + cos * (a.radius * 0.65);
        const sx2 = rx + sin * (a.radius * 0.65);
        const sy2 = ry - cos * (a.radius * 0.65);

        gfx.fillStyle(0x070a12, a.alpha * 0.92);
        gfx.fillCircle(sx, sy, a.radius * 0.72);
        gfx.fillCircle(sx2, sy2, a.radius * 0.72);
        gfx.fillCircle(rx, ry, a.radius * 0.95);

        // Faint neon rim highlight on head silhouette
        gfx.lineStyle(1.2, a.rimColor, a.alpha * 0.32);
        gfx.strokeCircle(rx, ry, a.radius * 0.95);
      }
    }
  }

  clear(): void {
    this.gfx?.destroy();
    this.gfx = null;
    this.config = null;
    this.agents = [];
  }

  destroy(): void {
    this.clear();
  }
}

/** Helper to compute total expected pedestrian count for a config (useful in tests/debug). */
export function estimateCrowdCount(config: CrowdConfig): number {
  return generateCrowdAgents(config, 2083).length;
}
