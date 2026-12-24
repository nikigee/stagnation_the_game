import Phaser from 'phaser';
import type { EnemySpec, EnemyType } from '@/core/Types';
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
  private telegraphRadial = false;
  private strafeDir: number;
  private strafeTimer = 0;
  private staggerTimer = 0;
  private attackCount = 0;
  private afterimageTimer = 0;
  private speedScale = 1;
  private cooldownScale = 1;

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
    targetX: number,
    targetY: number,
    hasLOS: boolean,
    onAttack: (payload: EnemyAttackPayload) => void,
  ): void {
    if (!this.alive) return;

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    this.sprite.setRotation(angle);

    this.hpBarBg.setPosition(this.x, this.y - 24);
    this.hpBarFill.setPosition(this.x - 17, this.y - 24);
    this.nameLabel.setPosition(this.x, this.y - 34);
    this.telegraphGfx.clear();

    if (this.staggerTimer > 0) {
      this.staggerTimer -= dt;
      return;
    }

    this.strafeTimer -= dt;
    if (this.strafeTimer <= 0) {
      this.strafeDir *= -1;
      this.strafeTimer =
        this.spec.type === 'cyber_psycho'
          ? 0.45 + Math.random() * 0.5
          : 1.1 + Math.random() * 1.2;
    }

    // Active telegraph windup before releasing attack
    if (this.telegraphTimer > 0) {
      this.telegraphTimer -= dt;
      body.setVelocity(0, 0);
      const progress = 1 - Math.max(0, this.telegraphTimer / this.spec.telegraphSec);
      this.drawTelegraph(angle, progress);

      if (this.telegraphTimer <= 0) {
        const isVercPhase2 =
          this.spec.type === 'vercingetorix_boss' && this.hp <= this.maxHp * 0.6;
        onAttack({
          originX: this.x + Math.cos(angle) * 14,
          originY: this.y + Math.sin(angle) * 14,
          angle,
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
      }
      return;
    }

    // C208 unstoppable pursuit: sprints relentlessly with cyan/magenta afterimages
    if (this.spec.type === 'c208_hunter') {
      const spd = this.spec.speed * this.speedScale;
      const moveX = (dx / Math.max(1, dist)) * spd;
      const moveY = (dy / Math.max(1, dist)) * spd;
      body.setVelocity(moveX, moveY);

      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = 0.068;
        const tint = Math.random() < 0.5 ? 0x00f0ff : 0xd946ef;
        const ghost = this.scene.add
          .image(this.x, this.y, this.sprite.texture.key)
          .setRotation(angle)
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

      this.fireCd -= dt;
      if (hasLOS && dist <= 195 && this.fireCd <= 0) {
        this.telegraphTimer = this.spec.telegraphSec;
        this.telegraphRadial = false;
      }
      return;
    }

    // Movement AI: chase when out of range or without LOS, strafe smoothly when in range
    if (!hasLOS || dist > this.spec.preferredRange + 30) {
      const moveX = (dx / Math.max(1, dist)) * this.spec.speed;
      const moveY = (dy / Math.max(1, dist)) * this.spec.speed;
      body.setVelocity(moveX, moveY);
    } else if (dist < this.spec.preferredRange * 0.65 && this.spec.type === 'ens_psymage') {
      // Psy-Mage kites backwards while strafing
      const perpAngle = angle + (Math.PI / 2) * this.strafeDir;
      const vx = (-dx / Math.max(1, dist)) * this.spec.speed * 0.7 + Math.cos(perpAngle) * this.spec.speed * 0.55;
      const vy = (-dy / Math.max(1, dist)) * this.spec.speed * 0.7 + Math.sin(perpAngle) * this.spec.speed * 0.55;
      body.setVelocity(vx, vy);
    } else {
      const perpAngle = angle + (Math.PI / 2) * this.strafeDir;
      const strafeScale = this.spec.type === 'cyber_psycho' ? 1.0 : 0.68;
      body.setVelocity(
        Math.cos(perpAngle) * this.spec.speed * strafeScale,
        Math.sin(perpAngle) * this.spec.speed * strafeScale,
      );
    }

    // Attack decision
    this.fireCd -= dt;
    if (hasLOS && dist <= this.spec.visionRange && this.fireCd <= 0) {
      this.telegraphTimer = this.spec.telegraphSec;
      const isBituitusPhase2 = this.spec.type === 'bituitus_boss' && this.hp <= this.maxHp * 0.5;
      const isVercPhase2 = this.spec.type === 'vercingetorix_boss' && this.hp <= this.maxHp * 0.6;
      this.telegraphRadial =
        (this.spec.type === 'ens_psymage' && this.attackCount > 0 && this.attackCount % 3 === 2) ||
        (isBituitusPhase2 && this.attackCount > 0 && this.attackCount % 3 === 1) ||
        (this.spec.type === 'vercingetorix_boss' &&
          this.attackCount > 0 &&
          (isVercPhase2 ? this.attackCount % 2 === 1 : this.attackCount % 3 === 2));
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
        // Expanding Shroud shockwave ring warning
        this.telegraphGfx.lineStyle(isVerc ? 3 : 2.5, col, 0.4 + progress * 0.6);
        this.telegraphGfx.strokeCircle(this.x, this.y, 18 + progress * (isVerc ? 94 : 76));
        this.telegraphGfx.fillStyle(0xc84bff, 0.12 + progress * 0.16);
        this.telegraphGfx.fillCircle(this.x, this.y, 18 + progress * (isVerc ? 68 : 54));
      } else {
        // Shroud bolt fan preview (5-bolt in Vercingetorix Phase 2)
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
      // Twin mono-katana cyan-magenta slash arc telegraph
      this.telegraphGfx.lineStyle(3, 0x00f0ff, 0.45 + progress * 0.55);
      this.telegraphGfx.beginPath();
      this.telegraphGfx.arc(this.x, this.y, 30 + progress * 14, angle - 0.8, angle + 0.8);
      this.telegraphGfx.strokePath();
      this.telegraphGfx.lineStyle(2, 0xd946ef, 0.35 + progress * 0.55);
      this.telegraphGfx.beginPath();
      this.telegraphGfx.arc(this.x, this.y, 24 + progress * 10, angle - 0.6, angle + 0.6);
      this.telegraphGfx.strokePath();
    } else if (this.spec.type === 'cyber_psycho' || this.spec.type === 'ens_heavy') {
      // Crimson 3-line pop-out wrist gun burst fan
      this.telegraphGfx.lineStyle(1.8, 0xff2a4b, 0.32 + progress * 0.6);
      for (const offset of [-this.spec.spreadRad, 0, this.spec.spreadRad]) {
        const a = angle + offset;
        this.telegraphGfx.beginPath();
        this.telegraphGfx.moveTo(this.x, this.y);
        this.telegraphGfx.lineTo(this.x + Math.cos(a) * 135, this.y + Math.sin(a) * 135);
        this.telegraphGfx.strokePath();
      }
    } else if (this.spec.type === 'ens_breacher') {
      // Amber shotgun cone warning
      this.telegraphGfx.lineStyle(1.5, 0xffb000, 0.28 + progress * 0.55);
      for (const offset of [-this.spec.spreadRad, 0, this.spec.spreadRad]) {
        const a = angle + offset;
        this.telegraphGfx.beginPath();
        this.telegraphGfx.moveTo(this.x, this.y);
        this.telegraphGfx.lineTo(this.x + Math.cos(a) * 95, this.y + Math.sin(a) * 95);
        this.telegraphGfx.strokePath();
      }
    } else {
      // Crisp red laser sight flash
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
