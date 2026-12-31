import type Phaser from 'phaser';
import type { TrafficConfig, TrafficCrosswalkDef } from '@/core/Types';

export type VehicleKind = 'sedan' | 'van' | 'hover_cab';

export interface TrafficVehicle {
  id: number;
  laneIndex: number;
  kind: VehicleKind;
  axis: 'x' | 'y';
  dir: 1 | -1;
  laneStart: number;
  laneEnd: number;
  x: number;
  y: number;
  length: number;
  width: number;
  baseSpeed: number;
  speed: number;
  bodyColor: number;
  accentColor: number;
  braking: boolean;
  brakeHoldSec: number;
}

const DEFAULT_MAX_VEHICLES = 28;
const VEHICLES_PER_1000PX_AT_FULL = 4.5;
const SAFE_FOLLOW_GAP = 42;
const PLAYER_BRAKE_DIST = 110;
const MAX_HOLD_SEC = 1.6;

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
 * Pure helper generating deterministic traffic vehicles along configured lanes.
 */
export function generateTrafficVehicles(config: TrafficConfig, seed = 4099): TrafficVehicle[] {
  const density = Math.max(0, Math.min(1, config.density));
  if (density <= 0) return [];

  const rand = mulberry32(seed);
  const maxCount = Math.max(1, config.maxCount ?? DEFAULT_MAX_VEHICLES);
  const vehicles: TrafficVehicle[] = [];
  let nextId = 1;

  const sedanColors = [0x0f172a, 0x1e1b4b, 0x18181b, 0x172554, 0x1f2937];
  const accents = [0x00f0ff, 0xf43f8e, 0x38bdf8, 0xc084fc, 0xfbbf24];

  config.lanes.forEach((lane, laneIndex) => {
    const laneMin = Math.min(lane.start, lane.end);
    const laneMax = Math.max(lane.start, lane.end);
    const len = Math.max(0, laneMax - laneMin);
    const rawCount = Math.round((len / 1000) * VEHICLES_PER_1000PX_AT_FULL * density);
    const count = Math.max(1, rawCount);

    const minSpd = lane.minSpeed ?? 125;
    const maxSpd = lane.maxSpeed ?? 215;

    for (let i = 0; i < count && vehicles.length < maxCount; i++) {
      // Spread cars evenly across the lane with small jitter so they never spawn overlapping
      const slot = (i + 0.15 + rand() * 0.45) / count;
      const travelPos = laneMin + len * Math.min(0.96, slot);
      const roll = rand();
      const kind: VehicleKind = roll < 0.56 ? 'sedan' : roll < 0.84 ? 'van' : 'hover_cab';

      const length = kind === 'van' ? 76 : kind === 'hover_cab' ? 60 : 58;
      const width = kind === 'van' ? 30 : 26;
      const baseSpeed = minSpd + rand() * Math.max(1, maxSpd - minSpd);
      const bodyColor =
        kind === 'hover_cab' ? 0x1c1917 : sedanColors[Math.floor(rand() * sedanColors.length)];
      const accentColor =
        kind === 'hover_cab' ? 0xfbbf24 : accents[Math.floor(rand() * accents.length)];

      vehicles.push({
        id: nextId++,
        laneIndex,
        kind,
        axis: lane.axis,
        dir: lane.dir,
        laneStart: laneMin,
        laneEnd: laneMax,
        x: lane.axis === 'x' ? travelPos : lane.pos,
        y: lane.axis === 'x' ? lane.pos : travelPos,
        length,
        width,
        baseSpeed,
        speed: baseSpeed,
        bodyColor,
        accentColor,
        braking: false,
        brakeHoldSec: 0,
      });
    }
  });

  return vehicles;
}

/**
 * Pure simulation step for traffic vehicles: smooth braking for jaywalking player,
 * safe lane spacing behind stopped cars, and continuous wrapping at lane ends.
 */
export function stepTrafficVehicles(
  vehicles: TrafficVehicle[],
  dt: number,
  playerX: number,
  playerY: number,
): void {
  const clampedDt = Math.min(0.05, Math.max(0, dt));

  for (const v of vehicles) {
    let shouldBrake = false;

    // 1. Soft jaywalking check: brake smoothly if Pliskin steps in front of this car
    const halfW = v.width * 0.5 + 18;
    if (v.axis === 'x') {
      const inLaneBand = Math.abs(playerY - v.y) < halfW;
      const ahead = (playerX - v.x) * v.dir;
      if (inLaneBand && ahead > v.length * 0.4 && ahead < v.length * 0.5 + PLAYER_BRAKE_DIST) {
        if (v.brakeHoldSec < MAX_HOLD_SEC) {
          shouldBrake = true;
          v.brakeHoldSec += clampedDt;
        }
      } else {
        v.brakeHoldSec = Math.max(0, v.brakeHoldSec - clampedDt * 0.8);
      }
    } else {
      const inLaneBand = Math.abs(playerX - v.x) < halfW;
      const ahead = (playerY - v.y) * v.dir;
      if (inLaneBand && ahead > v.length * 0.4 && ahead < v.length * 0.5 + PLAYER_BRAKE_DIST) {
        if (v.brakeHoldSec < MAX_HOLD_SEC) {
          shouldBrake = true;
          v.brakeHoldSec += clampedDt;
        }
      } else {
        v.brakeHoldSec = Math.max(0, v.brakeHoldSec - clampedDt * 0.8);
      }
    }

    // 2. Keep safe distance behind vehicles ahead in the same lane
    for (const other of vehicles) {
      if (other.id === v.id || other.laneIndex !== v.laneIndex) continue;
      const gap =
        v.axis === 'x'
          ? (other.x - v.x) * v.dir - (other.length + v.length) * 0.5
          : (other.y - v.y) * v.dir - (other.length + v.length) * 0.5;
      if (gap > 0 && gap < SAFE_FOLLOW_GAP) {
        shouldBrake = true;
        break;
      }
    }

    v.braking = shouldBrake;
    const targetSpeed = shouldBrake ? 0 : v.baseSpeed;
    const accel = shouldBrake ? 380 : 190;
    if (v.speed < targetSpeed) {
      v.speed = Math.min(targetSpeed, v.speed + accel * clampedDt);
    } else if (v.speed > targetSpeed) {
      v.speed = Math.max(targetSpeed, v.speed - accel * clampedDt);
    }

    // 3. Advance & wrap smoothly off-screen
    if (v.axis === 'x') {
      v.x += v.dir * v.speed * clampedDt;
      if (v.dir === 1 && v.x > v.laneEnd + v.length) v.x = v.laneStart - v.length;
      if (v.dir === -1 && v.x < v.laneStart - v.length) v.x = v.laneEnd + v.length;
    } else {
      v.y += v.dir * v.speed * clampedDt;
      if (v.dir === 1 && v.y > v.laneEnd + v.length) v.y = v.laneStart - v.length;
      if (v.dir === -1 && v.y < v.laneStart - v.length) v.y = v.laneEnd + v.length;
    }
  }
}

export class TrafficSystem {
  private scene: Phaser.Scene;
  private crosswalkGfx: Phaser.GameObjects.Graphics | null = null;
  private carGfx: Phaser.GameObjects.Graphics | null = null;
  private config: TrafficConfig | null = null;
  private vehicles: TrafficVehicle[] = [];
  private seed = 4099;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  loadZone(config?: TrafficConfig, seed = 4099): void {
    this.clear();
    if (!config) return;
    this.config = { ...config };
    this.seed = seed;
    this.vehicles = generateTrafficVehicles(this.config, this.seed);
    this.crosswalkGfx = this.scene.add.graphics().setDepth(9);
    this.carGfx = this.scene.add.graphics().setDepth(17);
    this.drawCrosswalks(config.crosswalks ?? []);
    this.renderVehicles();
  }

  setDensity(density: number): void {
    if (!this.config) return;
    this.config = { ...this.config, density: Math.max(0, Math.min(1, density)) };
    this.vehicles = generateTrafficVehicles(this.config, this.seed);
    this.renderVehicles();
  }

  getCount(): number {
    return this.vehicles.length;
  }

  update(dt: number, playerX: number, playerY: number): void {
    if (!this.carGfx || this.vehicles.length === 0) return;
    stepTrafficVehicles(this.vehicles, dt, playerX, playerY);
    this.renderVehicles();
  }

  private drawCrosswalks(crosswalks: TrafficCrosswalkDef[]): void {
    const gfx = this.crosswalkGfx;
    if (!gfx) return;
    gfx.clear();
    for (const cw of crosswalks) {
      gfx.fillStyle(0xcbd5e1, 0.24);
      if (cw.axis === 'vertical') {
        const stripeH = 14;
        const gap = 14;
        for (let y = cw.y; y < cw.y + cw.height - 6; y += stripeH + gap) {
          gfx.fillRect(cw.x, y, cw.width, stripeH);
        }
      } else {
        const stripeW = 14;
        const gap = 14;
        for (let x = cw.x; x < cw.x + cw.width - 6; x += stripeW + gap) {
          gfx.fillRect(x, cw.y, stripeW, cw.height);
        }
      }
      gfx.lineStyle(1, 0x00f0ff, 0.16);
      gfx.strokeRect(cw.x, cw.y, cw.width, cw.height);
    }
  }

  private renderVehicles(): void {
    const gfx = this.carGfx;
    if (!gfx) return;
    gfx.clear();

    for (const v of this.vehicles) {
      const horiz = v.axis === 'x';
      const w = horiz ? v.length : v.width;
      const h = horiz ? v.width : v.length;
      const left = v.x - w * 0.5;
      const top = v.y - h * 0.5;

      // Soft headlight cones projected forward onto wet asphalt
      const frontX = horiz ? v.x + v.dir * (w * 0.5) : v.x;
      gfx.fillStyle(0xfef3c7, v.kind === 'hover_cab' ? 0.15 : 0.11);
      if (horiz) {
        const coneLen = 88;
        gfx.beginPath();
        gfx.moveTo(frontX, top + 3);
        gfx.lineTo(frontX + v.dir * coneLen, top - 16);
        gfx.lineTo(frontX + v.dir * coneLen, top + h + 16);
        gfx.lineTo(frontX, top + h - 3);
        gfx.closePath();
        gfx.fillPath();
      }

      // Ground contact shadow
      gfx.fillStyle(0x000000, 0.48);
      gfx.fillRect(left + 2, top + 4, w, h);

      // Chassis silhouette
      gfx.fillStyle(v.bodyColor, 0.96);
      gfx.fillRect(left, top, w, h);
      gfx.lineStyle(1.4, v.accentColor, v.kind === 'hover_cab' ? 0.72 : 0.36);
      gfx.strokeRect(left, top, w, h);

      // Windshield / roof cabin
      gfx.fillStyle(0x060b16, 0.9);
      if (horiz) {
        const cabW = v.kind === 'van' ? w * 0.58 : w * 0.44;
        const cabX = v.dir === 1 ? left + w * 0.2 : left + w * 0.8 - cabW;
        gfx.fillRect(cabX, top + 4, cabW, h - 8);
      } else {
        const cabH = v.kind === 'van' ? h * 0.58 : h * 0.44;
        const cabY = v.dir === 1 ? top + h * 0.2 : top + h * 0.8 - cabH;
        gfx.fillRect(left + 4, cabY, w - 8, cabH);
      }

      // Hover-cab glowing roof sign strip
      if (v.kind === 'hover_cab' && horiz) {
        gfx.fillStyle(0xfbbf24, 0.88);
        gfx.fillRect(v.x - 5, v.y - 4, 10, 8);
      }

      // Glowing headlights & red tail/brake lights
      if (horiz) {
        const hlX = v.dir === 1 ? left + w - 3 : left;
        const tlX = v.dir === 1 ? left : left + w - 3;
        gfx.fillStyle(0xfef3c7, 0.95);
        gfx.fillRect(hlX, top + 3, 3, 5);
        gfx.fillRect(hlX, top + h - 8, 3, 5);

        gfx.fillStyle(v.braking ? 0xff1e42 : 0xdc2626, v.braking ? 1 : 0.78);
        gfx.fillRect(tlX, top + 3, v.braking ? 4 : 3, 6);
        gfx.fillRect(tlX, top + h - 9, v.braking ? 4 : 3, 6);
        if (v.braking) {
          gfx.fillStyle(0xff2a4b, 0.24);
          gfx.fillCircle(tlX + 1.5, v.y, 18);
        }
      }
    }
  }

  clear(): void {
    this.crosswalkGfx?.destroy();
    this.crosswalkGfx = null;
    this.carGfx?.destroy();
    this.carGfx = null;
    this.config = null;
    this.vehicles = [];
  }

  destroy(): void {
    this.clear();
  }
}

export function estimateTrafficCount(config: TrafficConfig): number {
  return generateTrafficVehicles(config, 4099).length;
}
