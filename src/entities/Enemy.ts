import Phaser from 'phaser';
import type { EnemySpec, EnemyType } from '@/core/Types';
import type { RectBounds } from '@/core/Geometry';
import { hasClearCorridor } from '@/core/Geometry';
import type { AllyPosition, NavigationGrid, Vec2 } from '@/systems/NavigationGrid';
import { ENEMIES } from '@/data/enemies';
import { eventBus } from '@/core/EventBus';

export interface EnemyAttackPayload {
  originX: number;
  originY: number;
  angle: number;
  spec: EnemySpec;
  radialBurst?: boolean;
  phase2?: boolean;
}

export interface EnemyUpdateContext {
  targetX: number;
  targetY: number;
  hasSight: boolean;
  hasClearShot: boolean;
  navGrid: NavigationGrid | null;
  solidWalls: RectBounds[];
  bulletBlockRects: RectBounds[];
  allies: ReadonlyArray<AllyPosition>;
}

const MUZZLE_OFFSET = 14;

export class Enemy {
  readonly id: string;
  readonly spec: EnemySpec;
  readonly sprite: Phaser.Physics.Arcade.Sprite;

  private scene: Phaser.Scene;
  private hpBarBg: Phaser.GameObjects.Rectangle;
  private hpBarFill: Phaser.GameObjects.Rectangle;
  private nameLabel: Phaser.GameObjects.Text;
  private telegraphGfx: Phaser.GameObjects.Graphics;

  hp: number;
  maxHp: number;
  alive = true;

  private fireCd: number;
  private telegraphTimer = 0;
  private telegraphElapsed = 0;
  private telegraphRadial = false;
  private strafeDir: -1 | 1;
  private strafeTimer = 0;
  private staggerTimer = 0;
  private attackCount = 0;
  private afterimageTimer = 0;
  private speedScale = 1;
  private cooldownScale = 1;

  // Tactical navigation & perception state
  private path: Vec2[] = [];
  private pathIndex = 0;
  private repathTimer: number;
  private hadClearShot = false;
  private lastSeenX: number | null = null;
  private lastSeenY: number | null = null;
  private lkpMemoryTimer = 0;

  // Micro-stuck detector state
  private stuckCheckTimer = 0.35;
  private stuckLastX: number;
  private stuckLastY: number;
  private unstuckTimer = 0;
  private unstuckVx = 0;
  private unstuckVy = 0;
  private intendedToMove = false;

  constructor(scene: Phaser.Scene, id: string, type: EnemyType, x: number, y: number) {
    this.scene = scene;
    this.id = id;
    this.spec = ENEMIES[type];
    this.hp = this.spec.maxHp;
    this.maxHp = this.spec.maxHp;
    this.fireCd = 0.55 + Math.random() * 0.45;
    this.strafeDir = Math.random() < 0.5 ? -1 : 1;
    this.strafeTimer =
      type === 'cyber_psycho'
        ? 0.45 + Math.random() * 0.5
        : 1.2 + Math.random() * 1.1;
    this.repathTimer = Math.random() * 0.22;
    this.stuckLastX = x;
    this.stuckLastY = y;

    this.sprite = scene.physics.add.sprite(x, y, this.spec.textureKey).setDepth(31);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setCircle(this.spec.radius, 20 - this.spec.radius, 20 - this.spec.radius);
    body.setCollideWorldBounds(true);

    this.hpBarBg = scene.add
      .rectangle(x, y - 24, 34, 4, 0x090d14, 0.9)
      .setDepth(41);
    this.hpBarFill = scene.add
      .rectangle(x - 17, y - 24, 34, 4, this.spec.accentHex, 1)
      .setOrigin(0, 0.5)
      .setDepth(42);
    this.nameLabel = scene.add
      .text(x, y - 34, this.spec.name.toUpperCase(), {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: this.spec.accentColor,
        backgroundColor: 'rgba(6, 9, 14, 0.72)',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(42);

    this.telegraphGfx = scene.add.graphics().setDepth(28);
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  setPursuitTuning(speedScale: number, cooldownScale = 1): void {
    this.speedScale = Math.max(0.1, speedScale);
    this.cooldownScale = Math.max(0.25, cooldownScale);
  }

  invalidatePath(): void {
    this.path = [];
    this.pathIndex = 0;
    this.repathTimer = 0;
  }

  applyDamage(dmg: number, knockAngle: number, knockForce: number): boolean {
    if (!this.alive) return false;
    if (this.spec.type === 'c208_hunter') {
      return false;
    }
    this.hp -= dmg;
    this.staggerTimer = 0.08;

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(Math.cos(knockAngle) * knockForce, Math.sin(knockAngle) * knockForce);

    this.sprite.setTint(0xffffff);
    this.scene.time.delayedCall(70, () => {
      if (this.alive && this.sprite.active) this.sprite.clearTint();
    });

    const ratio = Math.max(0, this.hp / this.maxHp);
    this.hpBarFill.width = 34 * ratio;

    if (this.hp <= 0) {
      this.alive = false;
      this.destroy();
      return true;
    }
    return false;
  }

  update(
    dt: number,
    ctx: EnemyUpdateContext,
    onAttack: (payload: EnemyAttackPayload) => void,
  ): void {
    if (!this.alive) return;

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const dx = ctx.targetX - this.x;
    const dy = ctx.targetY - this.y;
    const dist = Math.hypot(dx, dy);
    const angleToTarget = Math.atan2(dy, dx);

    this.hpBarBg.setPosition(this.x, this.y - 24);
    this.hpBarFill.setPosition(this.x - 17, this.y - 24);
    this.nameLabel.setPosition(this.x, this.y - 34);
    this.telegraphGfx.clear();

    // Update perception & last-known-position memory
    if (ctx.hasSight) {
      this.lastSeenX = ctx.targetX;
      this.lastSeenY = ctx.targetY;
      this.lkpMemoryTimer = 6.5;
    } else if (this.lkpMemoryTimer > 0) {
      this.lkpMemoryTimer = Math.max(0, this.lkpMemoryTimer - dt);
    }

    // Brief peek / re-acquire beat whenever transitioning from blocked -> clear firing lane
    if (!this.hadClearShot && ctx.hasClearShot) {
      const role = this.spec.aiRole;
      const reacquireBeat =
        role === 'hunter' ? 0.16 : role === 'boss' || role === 'kiter' ? 0.22 : 0.28;
      this.fireCd = Math.max(this.fireCd, reacquireBeat);
    }
    this.hadClearShot = ctx.hasClearShot;

    if (this.staggerTimer > 0) {
      this.staggerTimer -= dt;
      this.sprite.setRotation(angleToTarget);
      return;
    }

    this.strafeTimer -= dt;
    if (this.strafeTimer <= 0) {
      this.strafeDir = this.strafeDir === 1 ? -1 : 1;
      this.strafeTimer =
        this.spec.type === 'cyber_psycho'
          ? 0.45 + Math.random() * 0.5
          : 1.1 + Math.random() * 1.2;
    }

    // Active telegraph windup before releasing attack
    if (this.telegraphTimer > 0) {
      this.telegraphTimer -= dt;
      this.telegraphElapsed += dt;
      body.setVelocity(0, 0);
      this.intendedToMove = false;
      this.sprite.setRotation(angleToTarget);

      // Early abort on long windups (>= 0.40s) if target breaks clear shot in first half
      if (
        !this.telegraphRadial &&
        this.spec.telegraphSec >= 0.4 &&
        this.telegraphElapsed <= this.spec.telegraphSec * 0.5 &&
        !ctx.hasClearShot
      ) {
        this.telegraphTimer = 0;
        this.telegraphElapsed = 0;
        this.fireCd = Math.max(this.fireCd, 0.25);
        this.invalidatePath();
        return;
      }

      const progress = 1 - Math.max(0, this.telegraphTimer / this.spec.telegraphSec);
      this.drawTelegraph(angleToTarget, progress);

      if (this.telegraphTimer <= 0) {
        const isVercPhase2 =
          this.spec.type === 'vercingetorix_boss' && this.hp <= this.maxHp * 0.6;
        onAttack({
          originX: this.x + Math.cos(angleToTarget) * MUZZLE_OFFSET,
          originY: this.y + Math.sin(angleToTarget) * MUZZLE_OFFSET,
          angle: angleToTarget,
          spec: this.spec,
          radialBurst: this.telegraphRadial,
          phase2: isVercPhase2,
        });
        this.attackCount++;
        this.fireCd =
          this.spec.fireCooldownSec *
          this.cooldownScale *
          (isVercPhase2 ? 0.78 : 0.88 + Math.random() * 0.25);
        this.telegraphRadial = false;
        this.telegraphElapsed = 0;
      }
      return;
    }

    // Micro-stuck detection & brief tangential recovery nudge
    this.updateStuckRecovery(dt, ctx);

    const role = this.spec.aiRole;
    this.repathTimer -= dt;
    this.fireCd -= dt;

    // ---- ROLE: UNSTOPPABLE HUNTER (C208) ----
    if (role === 'hunter') {
      this.updateHunterAI(dt, ctx, body, dist, angleToTarget);
      return;
    }

    // ---- TACTICAL MOVEMENT BY ROLE ----
    const moveSpeed = this.spec.speed * this.speedScale;
    this.updateTacticalMovement(ctx, body, moveSpeed, dist, angleToTarget);

    // ---- ATTACK DECISION (ONLY WITH VALIDATED CLEAR SHOT!) ----
    this.tryInitiateAttack(ctx, dist);
  }

  private updateHunterAI(
    dt: number,
    ctx: EnemyUpdateContext,
    body: Phaser.Physics.Arcade.Body,
    dist: number,
    angleToTarget: number,
  ): void {
    const spd = this.spec.speed * this.speedScale;

    if (this.unstuckTimer > 0) {
      body.setVelocity(this.unstuckVx * spd, this.unstuckVy * spd);
      this.intendedToMove = true;
    } else if (ctx.navGrid) {
      if (this.repathTimer <= 0 || this.pathIndex >= this.path.length) {
        this.path = ctx.navGrid.findPath(
          this.x,
          this.y,
          ctx.targetX,
          ctx.targetY,
          this.spec.radius,
        );
        this.pathIndex = 0;
        this.repathTimer = 0.22;
      }
      this.followPathOrDirect(body, spd, ctx, ctx.targetX, ctx.targetY, false);
    } else {
      const len = Math.max(1, dist);
      body.setVelocity(((ctx.targetX - this.x) / len) * spd, ((ctx.targetY - this.y) / len) * spd);
      this.intendedToMove = true;
    }

    // Face movement direction around corners, or lock eyes on Pliskin once in sight
    if (ctx.hasSight || dist < 160) {
      this.sprite.setRotation(angleToTarget);
    } else if (Math.hypot(body.velocity.x, body.velocity.y) > 15) {
      this.sprite.setRotation(Math.atan2(body.velocity.y, body.velocity.x));
    }

    // Cyan/magenta speed afterimages
    this.afterimageTimer -= dt;
    if (this.afterimageTimer <= 0) {
      this.afterimageTimer = 0.068;
      const tint = Math.random() < 0.5 ? 0x00f0ff : 0xd946ef;
      const ghost = this.scene.add
        .image(this.x, this.y, this.sprite.texture.key)
        .setRotation(this.sprite.rotation)
        .setTint(tint)
        .setAlpha(0.48)
        .setDepth(29);
      this.scene.tweens.add({
        targets: ghost,
        alpha: 0,
        scale: 0.84,
        duration: 210,
        onComplete: () => ghost.destroy(),
      });
    }

    if (ctx.hasClearShot && dist <= 195 && this.fireCd <= 0) {
      this.telegraphTimer = this.spec.telegraphSec;
      this.telegraphElapsed = 0;
      this.telegraphRadial = false;
    }
  }

  private updateTacticalMovement(
    ctx: EnemyUpdateContext,
    body: Phaser.Physics.Arcade.Body,
    speed: number,
    dist: number,
    angleToTarget: number,
  ): void {
    const role = this.spec.aiRole;
    const nav = ctx.navGrid;

    if (this.unstuckTimer > 0) {
      body.setVelocity(this.unstuckVx * speed, this.unstuckVy * speed);
      this.intendedToMove = true;
      this.sprite.setRotation(ctx.hasSight ? angleToTarget : Math.atan2(this.unstuckVy, this.unstuckVx));
      return;
    }

    // Determine pursuit anchor: last-known position briefly after losing sight, then real target
    let chaseX = ctx.targetX;
    let chaseY = ctx.targetY;
    if (!ctx.hasSight && this.lastSeenX !== null && this.lastSeenY !== null && this.lkpMemoryTimer > 0) {
      const distToLkp = Math.hypot(this.lastSeenX - this.x, this.lastSeenY - this.y);
      if (distToLkp > 32) {
        chaseX = this.lastSeenX;
        chaseY = this.lastSeenY;
      } else {
        // Reached corner & didn't re-spot Pliskin -> continue sweeping toward active target
        this.lastSeenX = null;
        this.lastSeenY = null;
      }
    }

    // 1) KITER ROLE (Psy-Mage, Nomad Tech): retreat cleanly along open navigable lanes when rushed
    if (role === 'kiter' && ctx.hasSight && dist < this.spec.preferredRange * 0.72 && nav) {
      const kitePt = nav.findKiteStep(
        this.x,
        this.y,
        ctx.targetX,
        ctx.targetY,
        ctx.bulletBlockRects,
        this.spec.radius,
        this.spec.projectileRadius,
        MUZZLE_OFFSET,
      );
      if (kitePt) {
        const kdx = kitePt.x - this.x;
        const kdy = kitePt.y - this.y;
        const klen = Math.max(1, Math.hypot(kdx, kdy));
        this.applyVelocityWithSeparation(body, (kdx / klen) * speed * 0.92, (kdy / klen) * speed * 0.92, ctx);
        this.intendedToMove = true;
        this.sprite.setRotation(angleToTarget);
        return;
      }
    }

    // 2) BLOCKED FIRING LANE OR OUT OF ENGAGEMENT RANGE -> NAVIGATE VIA A* / TACTICAL POSITIONING!
    const needsCloseIn = dist > this.spec.preferredRange + 30;
    const blockedShot = !ctx.hasClearShot;

    if (blockedShot || needsCloseIn) {
      if (nav) {
        if (this.repathTimer <= 0 || this.pathIndex >= this.path.length) {
          const goal = this.chooseNavigationGoal(ctx, chaseX, chaseY);
          this.path = nav.findPath(this.x, this.y, goal.x, goal.y, this.spec.radius);
          this.pathIndex = 0;
          this.repathTimer = 0.28 + Math.random() * 0.16;
        }
        this.followPathOrDirect(body, speed, ctx, chaseX, chaseY, true);
      } else {
        const len = Math.max(1, Math.hypot(chaseX - this.x, chaseY - this.y));
        this.applyVelocityWithSeparation(
          body,
          ((chaseX - this.x) / len) * speed,
          ((chaseY - this.y) / len) * speed,
          ctx,
        );
        this.intendedToMove = true;
      }

      // Face Pliskin when in sight, or face corner path when wrapping around rooms
      if (ctx.hasSight) {
        this.sprite.setRotation(angleToTarget);
      } else if (Math.hypot(body.velocity.x, body.velocity.y) > 15) {
        this.sprite.setRotation(Math.atan2(body.velocity.y, body.velocity.x));
      }
      return;
    }

    // 3) IN RANGE WITH CLEAR SHOT -> WALL-AWARE ROLE STRAFING!
    this.path = [];
    this.pathIndex = 0;
    this.sprite.setRotation(angleToTarget);

    const strafeScale =
      role === 'heavy'
        ? 0.36
        : this.spec.type === 'cyber_psycho'
          ? 0.98
          : role === 'flanker'
            ? 0.82
            : 0.68;

    const clearance = Math.max(11, this.spec.radius - 2);
    const feelerDist = 46;

    const tryStrafeAngle = (dir: -1 | 1): Vec2 | null => {
      const a = angleToTarget + (Math.PI / 2) * dir;
      const fx = this.x + Math.cos(a) * feelerDist;
      const fy = this.y + Math.sin(a) * feelerDist;
      if (hasClearCorridor(this.x, this.y, fx, fy, clearance, ctx.solidWalls)) {
        return { x: Math.cos(a) * speed * strafeScale, y: Math.sin(a) * speed * strafeScale };
      }
      return null;
    };

    let strafeVel = tryStrafeAngle(this.strafeDir);
    if (!strafeVel) {
      const flipped: -1 | 1 = this.strafeDir === 1 ? -1 : 1;
      const altVel = tryStrafeAngle(flipped);
      if (altVel) {
        this.strafeDir = flipped;
        this.strafeTimer = 0.9 + Math.random() * 0.9;
        strafeVel = altVel;
      }
    }

    if (strafeVel) {
      this.applyVelocityWithSeparation(body, strafeVel.x, strafeVel.y, ctx);
      this.intendedToMove = true;
    } else {
      // Both sides tight (e.g., doorway frame): hold steady firing stance instead of grinding a wall
      body.setVelocity(0, 0);
      this.intendedToMove = false;
    }
  }

  private chooseNavigationGoal(
    ctx: EnemyUpdateContext,
    chaseX: number,
    chaseY: number,
  ): Vec2 {
    const nav = ctx.navGrid;
    if (!nav) return { x: chaseX, y: chaseY };

    const role = this.spec.aiRole;

    // Flankers actively try to pinch around cover on the opposite wing from allies
    if (role === 'flanker' && ctx.hasSight) {
      const flankPt = nav.findFlankTarget(this.x, this.y, ctx.targetX, ctx.targetY, {
        bulletBlockRects: ctx.bulletBlockRects,
        preferredRange: this.spec.preferredRange,
        visionRange: this.spec.visionRange,
        projectileRadius: this.spec.projectileRadius,
        muzzleOffset: MUZZLE_OFFSET,
        bodyRadius: this.spec.radius,
        selfId: this.id,
        allies: ctx.allies,
        preferredSide: this.strafeDir,
      });
      if (flankPt) return flankPt;
    }

    // Riflemen, Heavies, Kiters & Bosses seek the closest clean firing lane when waist-high cover/glass blocks shots!
    if (!ctx.hasClearShot && (ctx.hasSight || role === 'boss')) {
      const peekPt = nav.findFiringPosition(this.x, this.y, ctx.targetX, ctx.targetY, {
        bulletBlockRects: ctx.bulletBlockRects,
        preferredRange: this.spec.preferredRange,
        visionRange: this.spec.visionRange,
        projectileRadius: this.spec.projectileRadius,
        muzzleOffset: MUZZLE_OFFSET,
        bodyRadius: this.spec.radius,
        selfId: this.id,
        allies: ctx.allies,
        searchRadius: role === 'boss' ? 320 : 260,
        flankSide: role === 'flanker' ? this.strafeDir : 0,
      });
      if (peekPt) return peekPt;
    }

    return { x: chaseX, y: chaseY };
  }

  private followPathOrDirect(
    body: Phaser.Physics.Arcade.Body,
    speed: number,
    ctx: EnemyUpdateContext,
    fallbackX: number,
    fallbackY: number,
    useSeparation: boolean,
  ): void {
    while (this.pathIndex < this.path.length) {
      const wp = this.path[this.pathIndex];
      const reach = this.pathIndex === this.path.length - 1 ? 14 : 20;
      if (Math.hypot(wp.x - this.x, wp.y - this.y) <= reach) {
        this.pathIndex++;
      } else {
        break;
      }
    }

    if (this.pathIndex < this.path.length) {
      const wp = this.path[this.pathIndex];
      const wx = wp.x - this.x;
      const wy = wp.y - this.y;
      const wlen = Math.max(1, Math.hypot(wx, wy));
      const vx = (wx / wlen) * speed;
      const vy = (wy / wlen) * speed;
      if (useSeparation) {
        this.applyVelocityWithSeparation(body, vx, vy, ctx);
      } else {
        body.setVelocity(vx, vy);
      }
      this.intendedToMove = true;
      return;
    }

    // Fallback if path exhausted/empty (e.g., locked door): avoid grinding blindly into closed walls
    const fdx = fallbackX - this.x;
    const fdy = fallbackY - this.y;
    const flen = Math.hypot(fdx, fdy);
    if (
      flen > 20 &&
      hasClearCorridor(
        this.x,
        this.y,
        this.x + (fdx / flen) * 34,
        this.y + (fdy / flen) * 34,
        Math.max(10, this.spec.radius - 3),
        ctx.solidWalls,
      )
    ) {
      const vx = (fdx / flen) * speed;
      const vy = (fdy / flen) * speed;
      if (useSeparation) {
        this.applyVelocityWithSeparation(body, vx, vy, ctx);
      } else {
        body.setVelocity(vx, vy);
      }
      this.intendedToMove = true;
    } else {
      body.setVelocity(0, 0);
      this.intendedToMove = false;
    }
  }

  private applyVelocityWithSeparation(
    body: Phaser.Physics.Arcade.Body,
    desiredVx: number,
    desiredVy: number,
    ctx: EnemyUpdateContext,
  ): void {
    const baseSpeed = Math.hypot(desiredVx, desiredVy);
    if (baseSpeed < 1) {
      body.setVelocity(0, 0);
      return;
    }

    let sepX = 0;
    let sepY = 0;
    const minSep = 44;

    for (const ally of ctx.allies) {
      if (ally.id === this.id) continue;
      const ox = this.x - ally.x;
      const oy = this.y - ally.y;
      const d = Math.hypot(ox, oy);
      if (d > 0.01 && d < minSep) {
        const push = (minSep - d) / minSep;
        sepX += (ox / d) * push;
        sepY += (oy / d) * push;
      }
    }

    if (sepX === 0 && sepY === 0) {
      body.setVelocity(desiredVx, desiredVy);
      return;
    }

    // Soften separation near tight walls/doorways so squads flow cleanly single-file through doors
    const nearWall = ctx.navGrid ? ctx.navGrid.getWallComfortCost(this.x, this.y) > 1.5 : false;
    const weight = nearWall ? 0.14 : 0.42;

    const combX = desiredVx + sepX * baseSpeed * weight;
    const combY = desiredVy + sepY * baseSpeed * weight;
    const combLen = Math.max(1, Math.hypot(combX, combY));
    body.setVelocity((combX / combLen) * baseSpeed, (combY / combLen) * baseSpeed);
  }

  /** Halts arcade physics velocity immediately (used during dialogue, pause, cutscenes, and hitstop). */
  stop(): void {
    const body = this.sprite?.body as Phaser.Physics.Arcade.Body | undefined;
    if (body) body.setVelocity(0, 0);
    this.intendedToMove = false;
  }

  private updateStuckRecovery(dt: number, ctx: EnemyUpdateContext): void {
    if (this.unstuckTimer > 0) {
      this.unstuckTimer = Math.max(0, this.unstuckTimer - dt);
      return;
    }

    this.stuckCheckTimer -= dt;
    if (this.stuckCheckTimer > 0) return;
    this.stuckCheckTimer = 0.35;

    const moved = Math.hypot(this.x - this.stuckLastX, this.y - this.stuckLastY);
    this.stuckLastX = this.x;
    this.stuckLastY = this.y;

    if (!this.intendedToMove || moved >= 6) return;

    // Enemy tried to move for 0.35s and made < 6px progress -> repath + tangential corner nudge!
    this.invalidatePath();
    this.strafeDir = this.strafeDir === 1 ? -1 : 1;

    const toTarget = Math.atan2(ctx.targetY - this.y, ctx.targetX - this.x);
    const clearance = Math.max(10, this.spec.radius - 3);
    const tryAngles = [
      toTarget + (Math.PI / 2) * this.strafeDir,
      toTarget - (Math.PI / 2) * this.strafeDir,
      toTarget + Math.PI,
    ];

    for (const a of tryAngles) {
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      if (
        hasClearCorridor(
          this.x,
          this.y,
          this.x + ux * 34,
          this.y + uy * 34,
          clearance,
          ctx.solidWalls,
        )
      ) {
        this.unstuckVx = ux;
        this.unstuckVy = uy;
        this.unstuckTimer = 0.22;
        break;
      }
    }
  }

  private tryInitiateAttack(ctx: EnemyUpdateContext, dist: number): void {
    if (this.fireCd > 0 || dist > this.spec.visionRange) return;

    const isBituitusPhase2 = this.spec.type === 'bituitus_boss' && this.hp <= this.maxHp * 0.5;
    const isVercPhase2 = this.spec.type === 'vercingetorix_boss' && this.hp <= this.maxHp * 0.6;
    const nextIsRadial =
      (this.spec.type === 'ens_psymage' && this.attackCount > 0 && this.attackCount % 3 === 2) ||
      (isBituitusPhase2 && this.attackCount > 0 && this.attackCount % 3 === 1) ||
      (this.spec.type === 'vercingetorix_boss' &&
        this.attackCount > 0 &&
        (isVercPhase2 ? this.attackCount % 2 === 1 : this.attackCount % 3 === 2));

    // Standard shots STRICTLY require bullet-validated clear shot; radial shockwaves require close sight
    const canFire = nextIsRadial ? ctx.hasSight && dist <= 280 : ctx.hasClearShot;
    if (!canFire) return;

    this.telegraphTimer = this.spec.telegraphSec;
    this.telegraphElapsed = 0;
    this.telegraphRadial = nextIsRadial;

    if (
      this.spec.type === 'ens_psymage' ||
      (this.spec.type === 'bituitus_boss' && this.telegraphRadial) ||
      this.spec.type === 'vercingetorix_boss'
    ) {
      eventBus.emit('audio:sfx', { name: 'psy_charge' });
    } else if (
      this.spec.type === 'cyber_psycho' &&
      (this.attackCount === 0 || Math.random() < 0.45)
    ) {
      eventBus.emit('audio:sfx', { name: 'psycho_laugh' });
    }
  }

  private drawTelegraph(angle: number, progress: number): void {
    if (
      this.spec.type === 'ens_psymage' ||
      this.spec.type === 'bituitus_boss' ||
      this.spec.type === 'vercingetorix_boss'
    ) {
      const isVerc = this.spec.type === 'vercingetorix_boss';
      const col =
        this.spec.type === 'bituitus_boss' && !this.telegraphRadial
          ? 0xffb000
          : isVerc && this.telegraphRadial
            ? 0xfbbf24
            : 0xc84bff;
      if (this.telegraphRadial) {
        this.telegraphGfx.lineStyle(isVerc ? 3 : 2.5, col, 0.4 + progress * 0.6);
        this.telegraphGfx.strokeCircle(this.x, this.y, 18 + progress * (isVerc ? 94 : 76));
        this.telegraphGfx.fillStyle(0xc84bff, 0.12 + progress * 0.16);
        this.telegraphGfx.fillCircle(this.x, this.y, 18 + progress * (isVerc ? 68 : 54));
      } else {
        const halfFan = isVerc && this.hp <= this.maxHp * 0.6 ? 2 : 1;
        this.telegraphGfx.lineStyle(2, col, 0.3 + progress * 0.6);
        for (let i = -halfFan; i <= halfFan; i++) {
          const a = angle + i * this.spec.spreadRad;
          this.telegraphGfx.beginPath();
          this.telegraphGfx.moveTo(this.x, this.y);
          this.telegraphGfx.lineTo(this.x + Math.cos(a) * 168, this.y + Math.sin(a) * 168);
          this.telegraphGfx.strokePath();
        }
        this.telegraphGfx.fillStyle(col, 0.22 + progress * 0.34);
        this.telegraphGfx.fillCircle(this.x, this.y, 16 + progress * 7);
      }
    } else if (this.spec.type === 'c208_hunter') {
      this.telegraphGfx.lineStyle(3, 0x00f0ff, 0.45 + progress * 0.55);
      this.telegraphGfx.beginPath();
      this.telegraphGfx.arc(this.x, this.y, 30 + progress * 14, angle - 0.8, angle + 0.8);
      this.telegraphGfx.strokePath();
      this.telegraphGfx.lineStyle(2, 0xd946ef, 0.35 + progress * 0.55);
      this.telegraphGfx.beginPath();
      this.telegraphGfx.arc(this.x, this.y, 24 + progress * 10, angle - 0.6, angle + 0.6);
      this.telegraphGfx.strokePath();
    } else if (this.spec.type === 'cyber_psycho' || this.spec.type === 'ens_heavy') {
      this.telegraphGfx.lineStyle(1.8, 0xff2a4b, 0.32 + progress * 0.6);
      for (const offset of [-this.spec.spreadRad, 0, this.spec.spreadRad]) {
        const a = angle + offset;
        this.telegraphGfx.beginPath();
        this.telegraphGfx.moveTo(this.x, this.y);
        this.telegraphGfx.lineTo(this.x + Math.cos(a) * 135, this.y + Math.sin(a) * 135);
        this.telegraphGfx.strokePath();
      }
    } else if (this.spec.type === 'ens_breacher') {
      this.telegraphGfx.lineStyle(1.5, 0xffb000, 0.28 + progress * 0.55);
      for (const offset of [-this.spec.spreadRad, 0, this.spec.spreadRad]) {
        const a = angle + offset;
        this.telegraphGfx.beginPath();
        this.telegraphGfx.moveTo(this.x, this.y);
        this.telegraphGfx.lineTo(this.x + Math.cos(a) * 95, this.y + Math.sin(a) * 95);
        this.telegraphGfx.strokePath();
      }
    } else {
      this.telegraphGfx.lineStyle(1.2, this.spec.accentHex, 0.25 + progress * 0.65);
      this.telegraphGfx.beginPath();
      this.telegraphGfx.moveTo(this.x, this.y);
      this.telegraphGfx.lineTo(this.x + Math.cos(angle) * 165, this.y + Math.sin(angle) * 165);
      this.telegraphGfx.strokePath();
    }
  }

  destroy(): void {
    this.sprite.destroy();
    this.hpBarBg.destroy();
    this.hpBarFill.destroy();
    this.nameLabel.destroy();
    this.telegraphGfx.destroy();
  }
}
