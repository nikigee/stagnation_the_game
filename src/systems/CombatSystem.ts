import Phaser from 'phaser';
import type { CampaignState } from '@/core/CampaignState';
import type { SettingsManager } from '@/core/SettingsManager';
import type { RectBounds } from '@/core/Geometry';
import { pointInRect } from '@/core/Geometry';
import { WEAPONS } from '@/data/weapons';
import { ENEMIES } from '@/data/enemies';
import { eventBus } from '@/core/EventBus';
import type { Player } from '@/entities/Player';
import type { Enemy, EnemyAttackPayload } from '@/entities/Enemy';
import type { Turret } from '@/entities/Turret';

interface Projectile {
  gfx: Phaser.GameObjects.Arc;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  knockback: number;
  color: number;
  life: number;
  team: 'player' | 'ally' | 'enemy';
  pierceRemaining?: number;
  hitIds?: Set<string>;
  burstId?: number;
  hitInvulnSec?: number;
  allowSameBurst?: boolean;
}

export interface WorldPickup {
  id: string;
  type: 'ens_shotgun' | 'stim';
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
}

export class CombatSystem {
  private scene: Phaser.Scene;
  private state: CampaignState;
  private settings: SettingsManager;

  private projectiles: Projectile[] = [];
  private pickups: WorldPickup[] = [];
  private decals: Phaser.GameObjects.GameObject[] = [];
  private clearGen = 0;
  private nextBurstId = 1;
  hitstopTimer = 0;

  constructor(scene: Phaser.Scene, state: CampaignState, settings: SettingsManager) {
    this.scene = scene;
    this.state = state;
    this.settings = settings;
  }

  shake(intensity: number, durationMs = 110): void {
    if (!this.settings.get().screenShake) return;
    this.scene.cameras.main.shake(durationMs, intensity);
  }

  spawnFloatingText(x: number, y: number, text: string, color = '#00f0ff'): void {
    const label = this.scene.add
      .text(x, y, text, {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color,
        stroke: '#04060a',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(68);

    this.scene.tweens.add({
      targets: label,
      y: y - 34,
      alpha: 0,
      duration: 1250,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  spawnSparks(x: number, y: number, color: number, count = 8, speed = 150): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      const dot = this.scene.add
        .image(x, y, 'fx_particle')
        .setTint(color)
        .setScale(0.55 + Math.random() * 0.55)
        .setDepth(38);
      this.scene.tweens.add({
        targets: dot,
        x: x + Math.cos(a) * spd * 0.25,
        y: y + Math.sin(a) * spd * 0.25,
        alpha: 0,
        scale: 0.1,
        duration: 180 + Math.random() * 140,
        onComplete: () => dot.destroy(),
      });
    }
  }

  spawnDecal(x: number, y: number, key: 'fx_blood' | 'fx_scorch' | 'fx_shell', angle = 0): void {
    const decal = this.scene.add
      .image(x, y, key)
      .setRotation(angle || Math.random() * Math.PI * 2)
      .setDepth(12)
      .setAlpha(key === 'fx_shell' ? 0.85 : 0.72);
    this.decals.push(decal);
    // Keep decal count bounded for steady 60fps
    if (this.decals.length > 90) {
      const oldest = this.decals.shift();
      oldest?.destroy();
    }
  }

  spawnPickup(type: 'ens_shotgun' | 'stim', x: number, y: number): void {
    const key = type === 'ens_shotgun' ? 'prop_shotgun_pickup' : 'prop_stim_pickup';
    const text = type === 'ens_shotgun' ? 'ENS SHOTGUN [3]' : '+1 STIM';
    const col = type === 'ens_shotgun' ? '#ffb000' : '#33ff88';

    const sprite = this.scene.add.image(x, y, key).setDepth(24);
    const label = this.scene.add
      .text(x, y - 16, text, {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: col,
        backgroundColor: 'rgba(4,8,14,0.75)',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(42);

    this.scene.tweens.add({
      targets: sprite,
      y: y - 4,
      yoyo: true,
      repeat: -1,
      duration: 650,
      ease: 'Sine.easeInOut',
    });

    this.pickups.push({
      id: `${type}_${Date.now()}_${Math.random()}`,
      type,
      x,
      y,
      sprite,
      label,
    });
  }

  tryPlayerAttack(
    player: Player,
    enemies: Enemy[],
    turret: Turret | null,
    onEnemyKilled: (enemy: Enemy) => void,
    onTurretDestroyed: () => void,
  ): boolean {
    if (player.fireCd > 0 || player.reloadCd > 0) return false;
    const p = this.state.getPlayer();
    const spec = WEAPONS[p.weapon];

    if (spec.kind === 'melee') {
      player.fireCd = spec.fireRateSec;
      player.triggerKnifeSlash();
      eventBus.emit('audio:sfx', { name: spec.sfx });

      const hx = player.x + Math.cos(player.aimAngle) * 28;
      const hy = player.y + Math.sin(player.aimAngle) * 28;
      this.spawnSparks(hx, hy, 0x00f0ff, 6, 110);

      const startGen = this.clearGen;
      for (const e of [...enemies]) {
        if (!e.alive) continue;
        if (Phaser.Math.Distance.Between(hx, hy, e.x, e.y) <= spec.range) {
          this.hitEnemy(e, spec.damage, player.aimAngle, spec.knockback, onEnemyKilled);
          if (this.clearGen !== startGen) return true;
        }
      }
      if (turret && turret.alive && Phaser.Math.Distance.Between(hx, hy, turret.x, turret.y) <= spec.range + 8) {
        this.hitTurret(turret, spec.damage, onTurretDestroyed);
      }
      return true;
    }

    const ammo = p.ammo[p.weapon] ?? 0;
    if (ammo <= 0) {
      if (p.weapon === 'ens_shotgun') {
        p.weapon = 'pistol_9mm';
        player.syncWeaponTexture();
        this.spawnFloatingText(player.x, player.y - 26, 'OUT OF SHELLS — 9MM EQUIPPED', '#ffb000');
      } else if (player.tryReload()) {
        this.spawnFloatingText(player.x, player.y - 26, 'RELOADING...', '#ffb000');
      }
      return false;
    }

    p.ammo[p.weapon] = ammo - 1;
    player.fireCd = spec.fireRateSec;
    this.state.recordShot();
    eventBus.emit('audio:sfx', { name: spec.sfx });
    this.shake(spec.shake, 90);

    const muzzleX = player.x + Math.cos(player.aimAngle) * 18;
    const muzzleY = player.y + Math.sin(player.aimAngle) * 18;
    this.spawnSparks(muzzleX, muzzleY, 0xffb000, spec.pellets > 1 ? 10 : 4, 120);

    // Eject brass shell perpendicular to aim
    const ejectAngle = player.aimAngle + Math.PI / 2 + (Math.random() - 0.5) * 0.5;
    this.spawnDecal(
      player.x + Math.cos(ejectAngle) * (10 + Math.random() * 10),
      player.y + Math.sin(ejectAngle) * (10 + Math.random() * 10),
      'fx_shell',
      Math.random() * Math.PI,
    );

    const isRail = p.weapon === 'rail_carbine_m88';
    const half = (spec.pellets - 1) / 2;
    for (let i = 0; i < spec.pellets; i++) {
      const offset =
        spec.pellets > 1
          ? (i - half) * (spec.spreadRad / Math.max(1, half)) + (Math.random() - 0.5) * 0.04
          : (Math.random() - 0.5) * spec.spreadRad;
      const a = player.aimAngle + offset;
      this.spawnProjectile({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(a) * spec.projectileSpeed,
        vy: Math.sin(a) * spec.projectileSpeed,
        radius: isRail ? 4.5 : 3.5,
        damage: spec.damage,
        knockback: spec.knockback,
        color: spec.projectileColor,
        life: spec.projectileLifeSec,
        team: 'player',
        pierceRemaining: isRail ? 2 : 0,
        hitIds: isRail ? new Set<string>() : undefined,
      });
    }
    return true;
  }

  fireAllySupportShot(x: number, y: number, angle: number, color: number, damage: number): void {
    eventBus.emit('audio:sfx', { name: 'pistol' });
    this.spawnSparks(x, y, color, 3, 80);
    this.spawnProjectile({
      x,
      y,
      vx: Math.cos(angle) * 680,
      vy: Math.sin(angle) * 680,
      radius: 3,
      damage,
      knockback: 30,
      color,
      life: 0.9,
      team: 'ally',
    });
  }

  fireEnemyAttack(payload: EnemyAttackPayload): void {
    const { originX, originY, angle, spec, radialBurst, phase2 } = payload;
    const burstId = this.nextBurstId++;
    const isProtectedSetPiece =
      spec.type === 'c208_hunter' ||
      spec.type === 'bituitus_boss' ||
      spec.type === 'vercingetorix_boss';
    const hitInvulnSec = isProtectedSetPiece ? 0.18 : 0.05;

    if (
      spec.type === 'ens_psymage' ||
      spec.type === 'bituitus_boss' ||
      spec.type === 'vercingetorix_boss'
    ) {
      eventBus.emit('audio:sfx', {
        name: spec.type === 'bituitus_boss' && !radialBurst ? 'rifle' : 'psy_blast',
      });
      this.shake(
        spec.type === 'vercingetorix_boss'
          ? 0.01
          : spec.type === 'bituitus_boss'
            ? 0.008
            : 0.006,
        140,
      );
      if (radialBurst) {
        // Radial Shroud shockwave! (12-bolt Tempest for Vercingetorix, 10 for Bituitus, 8 for Psy-Mage)
        const boltCount =
          spec.type === 'vercingetorix_boss' ? 12 : spec.type === 'bituitus_boss' ? 10 : 8;
        const ringColor =
          spec.type === 'vercingetorix_boss' || spec.type === 'bituitus_boss'
            ? 0xfbbf24
            : 0xc84bff;
        const ring = this.scene.add.circle(originX, originY, 18, ringColor, 0.3).setDepth(35);
        ring.setStrokeStyle(3, 0xc84bff, 0.95);
        this.scene.tweens.add({
          targets: ring,
          scale: spec.type === 'vercingetorix_boss' ? 7.2 : 6.2,
          alpha: 0,
          duration: 420,
          onComplete: () => ring.destroy(),
        });
        for (let i = 0; i < boltCount; i++) {
          const a = angle + (i * Math.PI * 2) / boltCount;
          this.spawnProjectile({
            x: originX,
            y: originY,
            vx: Math.cos(a) * spec.projectileSpeed * (spec.type === 'vercingetorix_boss' ? 0.96 : 0.92),
            vy: Math.sin(a) * spec.projectileSpeed * (spec.type === 'vercingetorix_boss' ? 0.96 : 0.92),
            radius: spec.projectileRadius,
            damage: spec.damage,
            knockback: 130,
            color: i % 2 === 0 ? 0xc84bff : 0xfbbf24,
            life: 1.65,
            team: 'enemy',
            burstId,
            hitInvulnSec: 0.18,
            allowSameBurst: false,
          });
        }
        return;
      }
    } else if (spec.type === 'c208_hunter') {
      eventBus.emit('audio:sfx', { name: 'katana_slash' });
      this.shake(0.006, 95);
    } else if (spec.type === 'ens_breacher') {
      eventBus.emit('audio:sfx', { name: 'shotgun' });
    } else if (
      spec.type === 'pitt_supply_guard' ||
      spec.type === 'bituitus_guard' ||
      spec.type === 'ens_heavy'
    ) {
      eventBus.emit('audio:sfx', { name: 'rifle' });
    } else if (
      spec.type === 'cyber_psycho' ||
      spec.type === 'pitt_rave_enforcer' ||
      spec.type === 'ens_zealot'
    ) {
      eventBus.emit('audio:sfx', { name: 'smg' });
    } else {
      eventBus.emit('audio:sfx', { name: 'pistol' });
    }

    const pelletCount = spec.type === 'vercingetorix_boss' && phase2 ? 5 : spec.pellets;
    const allowSameBurst = !isProtectedSetPiece && pelletCount > 1;
    const half = (pelletCount - 1) / 2;
    for (let i = 0; i < pelletCount; i++) {
      const offset =
        pelletCount > 1
          ? (i - half) * spec.spreadRad
          : (Math.random() - 0.5) * spec.spreadRad;
      const a = angle + offset;
      this.spawnProjectile({
        x: originX,
        y: originY,
        vx: Math.cos(a) * spec.projectileSpeed,
        vy: Math.sin(a) * spec.projectileSpeed,
        radius: spec.projectileRadius,
        damage: spec.damage,
        knockback: 70,
        color:
          spec.type === 'c208_hunter' && i % 2 === 1
            ? 0xd946ef
            : spec.projectileColor,
        life: spec.type === 'c208_hunter' ? 0.55 : 1.45,
        team: 'enemy',
        burstId,
        hitInvulnSec,
        allowSameBurst,
      });
    }
  }

  fireTurretLaser(x: number, y: number, angle: number): void {
    const spec = ENEMIES.laser_turret;
    eventBus.emit('audio:sfx', { name: 'laser' });
    this.spawnProjectile({
      x,
      y,
      vx: Math.cos(angle) * spec.projectileSpeed,
      vy: Math.sin(angle) * spec.projectileSpeed,
      radius: spec.projectileRadius,
      damage: spec.damage,
      knockback: 50,
      color: spec.projectileColor,
      life: 1.0,
      team: 'enemy',
      burstId: this.nextBurstId++,
      hitInvulnSec: 0.08,
      allowSameBurst: false,
    });
  }

  private spawnProjectile(opts: Omit<Projectile, 'gfx'>): void {
    const gfx = this.scene.add
      .circle(opts.x, opts.y, opts.radius, opts.color, 1)
      .setDepth(36);
    gfx.setStrokeStyle(1.2, 0xffffff, 0.8);
    this.projectiles.push({ ...opts, gfx });
  }

  private hitEnemy(
    enemy: Enemy,
    damage: number,
    hitAngle: number,
    knockback: number,
    onEnemyKilled: (enemy: Enemy) => void,
  ): void {
    // Unstoppable C208 effortlessly deflects incoming rounds & blades with twin mono-katanas!
    if (enemy.spec.type === 'c208_hunter') {
      eventBus.emit('audio:sfx', { name: 'ricochet' });
      eventBus.emit('audio:sfx', { name: 'katana_slash' });
      this.spawnSparks(enemy.x, enemy.y, 0x00f0ff, 10, 210);
      this.spawnSparks(enemy.x, enemy.y, 0xd946ef, 6, 175);
      this.spawnFloatingText(enemy.x, enemy.y - 30, 'DEFLECTED!', '#00f0ff');
      return;
    }

    this.hitstopTimer = Math.max(this.hitstopTimer, 0.028);
    this.shake(0.0045, 80);
    this.spawnSparks(enemy.x, enemy.y, enemy.spec.accentHex, 8, 170);

    const killed = enemy.applyDamage(damage, hitAngle, knockback);
    if (killed) {
      this.hitstopTimer = 0.045;
      this.shake(0.009, 130);
      eventBus.emit('audio:sfx', { name: 'impact' });
      this.spawnSparks(enemy.x, enemy.y, 0xff2a4b, 16, 230);
      this.spawnDecal(
        enemy.x,
        enemy.y,
        enemy.spec.type === 'ens_psymage' || enemy.spec.type === 'vercingetorix_boss'
          ? 'fx_scorch'
          : 'fx_blood',
      );
      if (enemy.spec.dropPickup) {
        this.spawnPickup(enemy.spec.dropPickup, enemy.x, enemy.y);
      }
      this.state.recordKill();
      onEnemyKilled(enemy);
    }
  }

  private hitTurret(turret: Turret, damage: number, onTurretDestroyed: () => void): void {
    this.spawnSparks(turret.x, turret.y, 0xff2a4b, 8, 150);
    const destroyed = turret.applyDamage(damage);
    if (destroyed) {
      this.shake(0.009, 140);
      this.spawnDecal(turret.x, turret.y, 'fx_scorch');
      this.spawnSparks(turret.x, turret.y, 0xffb000, 18, 220);
      this.spawnFloatingText(turret.x, turret.y - 24, 'LASER TURRET DESTROYED', '#33ff88');
      onTurretDestroyed();
    }
  }

  update(
    dt: number,
    player: Player,
    enemies: Enemy[],
    turret: Turret | null,
    bulletBlockingRects: RectBounds[],
    onPlayerDamaged: (appliedDamage: number) => void,
    onEnemyKilled: (enemy: Enemy) => void,
    onTurretDestroyed: () => void,
    onPickupCollected: (type: 'ens_shotgun' | 'stim') => void,
  ): void {
    const startGen = this.clearGen;

    // Check world pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      if (this.clearGen !== startGen) return;
      const pk = this.pickups[i];
      if (!pk) continue;
      if (Phaser.Math.Distance.Between(player.x, player.y, pk.x, pk.y) <= 32) {
        pk.sprite.destroy();
        pk.label.destroy();
        this.pickups.splice(i, 1);
        onPickupCollected(pk.type);
        if (this.clearGen !== startGen) return;
      }
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      if (this.clearGen !== startGen) return;
      const pr = this.projectiles[i];
      if (!pr) continue;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      pr.gfx.setPosition(pr.x, pr.y);

      let remove = pr.life <= 0;

      // Wall impact
      if (!remove) {
        for (const r of bulletBlockingRects) {
          if (pointInRect(pr.x, pr.y, r)) {
            remove = true;
            this.spawnSparks(pr.x, pr.y, pr.color, 5, 110);
            if (pr.color === 0xc84bff) {
              this.spawnDecal(pr.x, pr.y, 'fx_scorch');
            }
            if (Math.random() < 0.35) {
              eventBus.emit('audio:sfx', { name: 'ricochet' });
            }
            break;
          }
        }
      }

      // Entity hit checks
      if (!remove && (pr.team === 'player' || pr.team === 'ally')) {
        for (const e of [...enemies]) {
          if (!e.alive) continue;
          if (pr.hitIds?.has(e.id)) continue;
          if (Phaser.Math.Distance.Between(pr.x, pr.y, e.x, e.y) <= e.spec.radius + pr.radius) {
            const hitAngle = Math.atan2(pr.vy, pr.vx);
            this.hitEnemy(e, pr.damage, hitAngle, pr.knockback, onEnemyKilled);
            if (this.clearGen !== startGen) return;
            if (e.spec.type === 'c208_hunter' || !pr.pierceRemaining || pr.pierceRemaining <= 0) {
              remove = true;
              break;
            }
            pr.hitIds?.add(e.id);
            pr.pierceRemaining--;
          }
        }
        if (!remove && pr.team === 'player' && turret && turret.alive) {
          if (Phaser.Math.Distance.Between(pr.x, pr.y, turret.x, turret.y) <= turret.radius + pr.radius) {
            this.hitTurret(turret, pr.damage, onTurretDestroyed);
            if (this.clearGen !== startGen) return;
            remove = true;
          }
        }
      } else if (!remove && pr.team === 'enemy') {
        if (Phaser.Math.Distance.Between(pr.x, pr.y, player.x, player.y) <= player.radius + pr.radius) {
          const hitRes = player.takeDamage(pr.damage, {
            burstId: pr.burstId,
            invulnSec: pr.hitInvulnSec,
            allowSameBurst: pr.allowSameBurst,
          });
          if (hitRes.hit) {
            const heavy = hitRes.applied >= 25;
            if (heavy) {
              this.hitstopTimer = Math.max(this.hitstopTimer, 0.042);
              this.shake(0.013, 160);
              this.spawnDecal(player.x, player.y, 'fx_blood');
              eventBus.emit('audio:sfx', { name: 'hurt_heavy' });
            } else {
              this.shake(0.0085, 120);
              eventBus.emit('audio:sfx', { name: 'impact' });
            }
            this.spawnSparks(player.x, player.y, 0xff2a4b, heavy ? 14 : 10, heavy ? 205 : 165);
            onPlayerDamaged(hitRes.applied);
            if (this.clearGen !== startGen) return;
          }
          remove = true;
        }
      }

      if (remove) {
        pr.gfx.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  clearTransient(): void {
    this.clearGen++;
    for (const pr of this.projectiles) pr.gfx.destroy();
    this.projectiles = [];
    for (const pk of this.pickups) {
      pk.sprite.destroy();
      pk.label.destroy();
    }
    this.pickups = [];
  }

  clearAll(): void {
    this.clearTransient();
    for (const d of this.decals) d.destroy();
    this.decals = [];
  }
}
