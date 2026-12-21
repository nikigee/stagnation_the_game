import Phaser from 'phaser';
import { ENEMIES } from '@/data/enemies';
import { eventBus } from '@/core/EventBus';

export class Turret {
  readonly x: number;
  readonly y: number;
  readonly radius = 15;

  private scene: Phaser.Scene;
  private baseSprite: Phaser.GameObjects.Image;
  private headSprite: Phaser.GameObjects.Image;
  private laserGfx: Phaser.GameObjects.Graphics;
  private hpBarBg: Phaser.GameObjects.Rectangle;
  private hpBarFill: Phaser.GameObjects.Rectangle;

  hp: number;
  maxHp: number;
  alive = true;
  triggered = false;

  private aimAngle = Math.PI / 2;
  private sweepPhase = 0;
  private lockTimer = 0;
  private fireCd = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, alive = true) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    const spec = ENEMIES.laser_turret;
    this.hp = spec.maxHp;
    this.maxHp = spec.maxHp;
    this.alive = alive;

    this.baseSprite = scene.add.image(x, y, 'prop_turret_base').setDepth(27);
    this.headSprite = scene.add.image(x, y, 'prop_turret_head').setDepth(29).setRotation(this.aimAngle);
    this.laserGfx = scene.add.graphics().setDepth(28);
    this.hpBarBg = scene.add.rectangle(x, y - 22, 32, 4, 0x090d14, 0.9).setDepth(41);
    this.hpBarFill = scene.add.rectangle(x - 16, y - 22, 32, 4, 0xff2a4b, 1).setOrigin(0, 0.5).setDepth(42);

    if (!alive) {
      this.setDestroyedVisual();
    }
  }

  applyDamage(dmg: number): boolean {
    if (!this.alive) return false;
    this.hp -= dmg;
    this.headSprite.setTint(0xffffff);
    this.scene.time.delayedCall(70, () => {
      if (this.alive && this.headSprite.active) this.headSprite.clearTint();
    });
    this.hpBarFill.width = 32 * Math.max(0, this.hp / this.maxHp);

    if (this.hp <= 0) {
      this.alive = false;
      this.setDestroyedVisual();
      eventBus.emit('audio:sfx', { name: 'impact' });
      return true;
    }
    return false;
  }

  private setDestroyedVisual(): void {
    this.laserGfx.clear();
    this.headSprite.setVisible(false);
    this.hpBarBg.setVisible(false);
    this.hpBarFill.setVisible(false);
    this.baseSprite.setTint(0x334155).setAlpha(0.65);
  }

  update(
    dt: number,
    playerX: number,
    playerY: number,
    hasLOS: boolean,
    onFirstTrigger: () => void,
    onFire: (x: number, y: number, angle: number) => void,
  ): void {
    this.laserGfx.clear();
    if (!this.alive) return;

    const spec = ENEMIES.laser_turret;
    const dist = Phaser.Math.Distance.Between(this.x, this.y, playerX, playerY);

    if (!this.triggered) {
      // Idle slow laser scan pointing toward kitchen doorway
      this.sweepPhase += dt * 1.8;
      this.aimAngle = Math.PI / 2 + Math.sin(this.sweepPhase) * 0.45;
      this.headSprite.setRotation(this.aimAngle);
      this.laserGfx.lineStyle(1.5, 0xff2a4b, 0.25);
      this.laserGfx.beginPath();
      this.laserGfx.moveTo(this.x, this.y);
      this.laserGfx.lineTo(
        this.x + Math.cos(this.aimAngle) * 140,
        this.y + Math.sin(this.aimAngle) * 140,
      );
      this.laserGfx.strokePath();

      if (dist < 225 && hasLOS) {
        this.triggered = true;
        this.lockTimer = spec.telegraphSec;
        eventBus.emit('audio:sfx', { name: 'laser_lock' });
        onFirstTrigger();
      }
      return;
    }

    if (hasLOS && dist < spec.visionRange) {
      this.aimAngle = Math.atan2(playerY - this.y, playerX - this.x);
      this.headSprite.setRotation(this.aimAngle);

      // Draw active red targeting laser right onto Pliskin
      const alpha = this.lockTimer > 0 ? 0.85 : 0.55;
      this.laserGfx.lineStyle(this.lockTimer > 0 ? 2.5 : 1.5, 0xff2a4b, alpha);
      this.laserGfx.beginPath();
      this.laserGfx.moveTo(this.x, this.y);
      this.laserGfx.lineTo(playerX, playerY);
      this.laserGfx.strokePath();

      if (this.lockTimer > 0) {
        this.lockTimer -= dt;
        return;
      }

      this.fireCd -= dt;
      if (this.fireCd <= 0) {
        this.fireCd = spec.fireCooldownSec;
        onFire(
          this.x + Math.cos(this.aimAngle) * 16,
          this.y + Math.sin(this.aimAngle) * 16,
          this.aimAngle,
        );
      }
    } else {
      // Lost sight: brief red search glow
      this.sweepPhase += dt * 3;
      this.aimAngle = Math.PI / 2 + Math.sin(this.sweepPhase) * 0.6;
      this.headSprite.setRotation(this.aimAngle);
    }
  }

  destroy(): void {
    this.baseSprite.destroy();
    this.headSprite.destroy();
    this.laserGfx.destroy();
    this.hpBarBg.destroy();
    this.hpBarFill.destroy();
  }
}
