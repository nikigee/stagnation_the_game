import Phaser from 'phaser';
import type { CampaignState } from '@/core/CampaignState';
import type { WeaponId } from '@/core/Types';
import { WEAPONS } from '@/data/weapons';
import { eventBus } from '@/core/EventBus';

export class Player {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  private scene: Phaser.Scene;
  private state: CampaignState;
  private label: Phaser.GameObjects.Text;
  private slashGfx: Phaser.GameObjects.Graphics;

  readonly radius = 13;
  readonly moveSpeed = 235;
  readonly dashSpeed = 590;
  readonly dashDuration = 0.17;
  readonly dashCooldownMax = 0.65;
  readonly stimCooldownMax = 2.5;

  private speedMultiplier = 1;
  private dashSpeedMultiplier = 1;
  private dashCooldownMultiplier = 1;
  private draggingHouston = false;

  aimAngle = -Math.PI / 2;
  fireCd = 0;
  reloadCd = 0;
  dashCd = 0;
  stimCd = 0;
  dashTimer = 0;
  dashVx = 0;
  dashVy = 0;
  private dashInvulnTimer = 0;
  private hitInvulnTimer = 0;
  private lastHitBurstId = -1;
  private sameBurstHits = 0;
  knifeAnimTimer = 0;
  private afterimageTimer = 0;

  constructor(scene: Phaser.Scene, state: CampaignState, x: number, y: number) {
    this.scene = scene;
    this.state = state;

    this.sprite = scene.physics.add
      .sprite(x, y, this.getTextureForWeapon(state.getPlayer().weapon))
      .setDepth(32);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setCircle(this.radius, 20 - this.radius, 20 - this.radius);
    body.setCollideWorldBounds(true);
    body.setDrag(0, 0);

    this.label = scene.add
      .text(x, y - 26, 'PLISKIN', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#00f0ff',
        backgroundColor: 'rgba(4, 8, 14, 0.72)',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(42);

    this.slashGfx = scene.add.graphics().setDepth(35);
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  setPosition(x: number, y: number): void {
    this.sprite.setPosition(x, y);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.label.setPosition(x, y - 26);
  }

  setDragMode(dragging: boolean): void {
    this.draggingHouston = dragging;
    this.speedMultiplier = dragging ? 0.5 : 1;
    this.dashSpeedMultiplier = dragging ? 0.55 : 1;
    this.dashCooldownMultiplier = dragging ? 1.6 : 1;
    if (this.label && this.label.scene && this.label.active) {
      this.label.setText(dragging ? 'PLISKIN [DRAGGING HOUSTON]' : 'PLISKIN');
      this.label.setColor(dragging ? '#fbbf24' : '#00f0ff');
    }
  }

  isDragging(): boolean {
    return this.draggingHouston;
  }

  private getTextureForWeapon(weapon: WeaponId): string {
    if (weapon === 'combat_knife') return 'char_pliskin_knife';
    if (weapon === 'ens_shotgun') return 'char_pliskin_shotgun';
    if (weapon === 'smg_tech_assault') return 'char_pliskin_smg';
    if (weapon === 'rifle_fn_ral') return 'char_pliskin_rifle';
    if (weapon === 'rail_carbine_m88') return 'char_pliskin_rail';
    return 'char_pliskin';
  }

  syncWeaponTexture(): void {
    const w = this.state.getPlayer().weapon;
    const key = this.getTextureForWeapon(w);
    if (this.sprite.texture.key !== key) {
      this.sprite.setTexture(key);
    }
  }

  switchWeapon(weaponId: WeaponId): { ok: boolean; message: string } {
    const p = this.state.getPlayer();
    if (!p.unlockedWeapons.includes(weaponId)) {
      return { ok: false, message: 'WEAPON NOT LOOTED YET' };
    }
    if (weaponId === 'ens_shotgun' && (p.ammo.ens_shotgun ?? 0) <= 0) {
      return { ok: false, message: 'OUT OF SHOTGUN SHELLS' };
    }
    p.weapon = weaponId;
    this.reloadCd = 0;
    this.syncWeaponTexture();
    eventBus.emit('audio:sfx', { name: 'ui_click' });
    return { ok: true, message: `EQUIPPED: ${WEAPONS[weaponId].name}` };
  }

  tryReload(): boolean {
    const p = this.state.getPlayer();
    const spec = WEAPONS[p.weapon];
    if (spec.kind !== 'ranged' || spec.reloadSec <= 0) return false;
    if (this.reloadCd > 0) return false;
    if ((p.ammo[p.weapon] ?? 0) >= spec.magSize) return false;
    this.reloadCd = spec.reloadSec;
    eventBus.emit('audio:sfx', { name: 'reload' });
    return true;
  }

  tryStim(): { ok: boolean; healed: number; cooldownSec?: number } {
    const p = this.state.getPlayer();
    if (p.stims <= 0 || p.hp >= p.maxHp) return { ok: false, healed: 0 };
    if (this.stimCd > 0) {
      return { ok: false, healed: 0, cooldownSec: this.stimCd };
    }
    const before = p.hp;
    p.stims--;
    p.hp = Math.min(p.maxHp, p.hp + 45);
    this.stimCd = this.stimCooldownMax;
    eventBus.emit('audio:sfx', { name: 'stim' });

    // Brief green nano-heal ring VFX
    const ring = this.scene.add.circle(this.x, this.y, 10, 0x33ff88, 0.22).setDepth(36);
    ring.setStrokeStyle(2, 0x33ff88, 0.9);
    this.scene.tweens.add({
      targets: ring,
      scale: 2.8,
      alpha: 0,
      duration: 320,
      onComplete: () => ring.destroy(),
    });

    return { ok: true, healed: Math.round(p.hp - before) };
  }

  resetCombatCooldowns(): void {
    this.stimCd = 0;
    this.hitInvulnTimer = 0;
    this.dashInvulnTimer = 0;
    this.lastHitBurstId = -1;
    this.sameBurstHits = 0;
  }

  tryDash(moveX: number, moveY: number): boolean {
    if (this.dashCd > 0) return false;
    let dx = moveX;
    let dy = moveY;
    if (dx === 0 && dy === 0) {
      dx = Math.cos(this.aimAngle);
      dy = Math.sin(this.aimAngle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }
    this.dashVx = dx * this.dashSpeed * this.dashSpeedMultiplier;
    this.dashVy = dy * this.dashSpeed * this.dashSpeedMultiplier;
    this.dashTimer = this.dashDuration;
    this.dashCd = this.dashCooldownMax * this.dashCooldownMultiplier;
    this.dashInvulnTimer = Math.max(this.dashInvulnTimer, this.dashDuration + 0.08);
    this.afterimageTimer = 0;
    eventBus.emit('audio:sfx', { name: 'dash' });
    return true;
  }

  getDashReadyRatio(): number {
    if (this.dashCd <= 0) return 1;
    const maxCd = this.dashCooldownMax * this.dashCooldownMultiplier;
    return Math.max(0, 1 - this.dashCd / maxCd);
  }

  takeDamage(
    amount: number,
    opts?: { burstId?: number; invulnSec?: number; allowSameBurst?: boolean },
  ): { hit: boolean; applied: number } {
    // Active dash dodge cleanly avoids ALL incoming bullets & pellets
    if (this.dashInvulnTimer > 0) return { hit: false, applied: 0 };

    let applied = amount;
    const isSameBurst =
      Boolean(opts?.allowSameBurst) &&
      opts?.burstId !== undefined &&
      opts.burstId === this.lastHitBurstId &&
      this.sameBurstHits < 3;

    if (isSameBurst) {
      // Secondary point-blank shotgun/burst pellets connect at 0.6x diminishing damage
      applied = Math.max(1, Math.round(amount * 0.6));
      this.sameBurstHits++;
    } else {
      if (this.hitInvulnTimer > 0) return { hit: false, applied: 0 };
      this.lastHitBurstId = opts?.burstId ?? -1;
      this.sameBurstHits = 1;
      this.hitInvulnTimer = opts?.invulnSec ?? 0.05;
    }

    const p = this.state.getPlayer();
    p.hp = Math.max(0, p.hp - applied);
    this.sprite.setTint(0xff3355);
    this.scene.time.delayedCall(95, () => {
      if (this.sprite.active) this.sprite.clearTint();
    });
    return { hit: true, applied };
  }

  triggerKnifeSlash(): void {
    this.knifeAnimTimer = 0.16;
  }

  stop(): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
  }

  update(dt: number, moveX: number, moveY: number, aimWorldX: number, aimWorldY: number): void {
    if (this.fireCd > 0) this.fireCd = Math.max(0, this.fireCd - dt);
    if (this.dashCd > 0) this.dashCd = Math.max(0, this.dashCd - dt);
    if (this.stimCd > 0) this.stimCd = Math.max(0, this.stimCd - dt);
    if (this.dashInvulnTimer > 0) this.dashInvulnTimer = Math.max(0, this.dashInvulnTimer - dt);
    if (this.hitInvulnTimer > 0) this.hitInvulnTimer = Math.max(0, this.hitInvulnTimer - dt);

    if (this.reloadCd > 0) {
      this.reloadCd -= dt;
      if (this.reloadCd <= 0) {
        this.reloadCd = 0;
        const p = this.state.getPlayer();
        const spec = WEAPONS[p.weapon];
        if (spec.magSize > 0) {
          p.ammo[p.weapon] = spec.magSize;
        }
      }
    }

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      body.setVelocity(this.dashVx, this.dashVy);
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = 0.032;
        const ghost = this.scene.add
          .image(this.x, this.y, this.sprite.texture.key)
          .setRotation(this.aimAngle)
          .setTint(0x00f0ff)
          .setAlpha(0.45)
          .setDepth(30);
        this.scene.tweens.add({
          targets: ghost,
          alpha: 0,
          scale: 0.85,
          duration: 180,
          onComplete: () => ghost.destroy(),
        });
      }
    } else if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      const speed = this.moveSpeed * this.speedMultiplier;
      body.setVelocity((moveX / len) * speed, (moveY / len) * speed);
    } else {
      body.setVelocity(0, 0);
    }

    this.aimAngle = Math.atan2(aimWorldY - this.y, aimWorldX - this.x);
    this.sprite.setRotation(this.aimAngle);
    this.label.setPosition(this.x, this.y - 26);

    // Draw knife slash cleave arc
    this.slashGfx.clear();
    if (this.knifeAnimTimer > 0) {
      this.knifeAnimTimer = Math.max(0, this.knifeAnimTimer - dt);
      const alpha = this.knifeAnimTimer / 0.16;
      this.slashGfx.lineStyle(4, 0x00f0ff, alpha);
      this.slashGfx.beginPath();
      this.slashGfx.arc(this.x, this.y, 36, this.aimAngle - 0.85, this.aimAngle + 0.85);
      this.slashGfx.strokePath();
    }
  }

  destroy(): void {
    this.sprite.destroy();
    this.label.destroy();
    this.slashGfx.destroy();
  }
}
