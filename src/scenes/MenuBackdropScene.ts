import Phaser from 'phaser';
import { SUITES_LEVEL_DEFINITION } from '@/levels/suites/suitesMapData';

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

interface GlowEntry {
  sprite: Phaser.GameObjects.Image;
  baseAlpha: number;
  pulseSpeed: number;
  pulseAmount: number;
  flicker: boolean;
}

/**
 * Live atmospheric Parisian neon-rain street backdrop rendered behind the Main Menu.
 */
export class MenuBackdropScene extends Phaser.Scene {
  private rainDrops: RainDrop[] = [];
  private rainGfx!: Phaser.GameObjects.Graphics;
  private glows: GlowEntry[] = [];
  private timeAcc = 0;

  constructor() {
    super({ key: 'MenuBackdropScene' });
  }

  create(): void {
    const zone = SUITES_LEVEL_DEFINITION.zones.floor1_street_lobby;
    this.cameras.main.setBackgroundColor('#040511');

    // Render Floor 1 street & building ambience tinted cool midnight blue
    for (const fl of zone.floors) {
      const ts = this.add
        .tileSprite(fl.x + fl.w / 2, fl.y + fl.h / 2, fl.w, fl.h, fl.textureKey)
        .setDepth(5)
        .setTint(fl.tint ?? 0x8ea2e8);
      if (fl.alpha !== undefined) ts.setAlpha(fl.alpha);
    }

    const wallGfx = this.add.graphics().setDepth(14);
    for (const w of zone.walls) {
      const isGlass = w.kind === 'glass' || w.kind === 'door';
      wallGfx.fillStyle(isGlass ? 0xa855f7 : 0x161730, isGlass ? 0.28 : 0.96);
      wallGfx.fillRect(w.x, w.y, w.w, w.h);
      wallGfx.lineStyle(1.5, isGlass ? 0xc084fc : 0x3b4880, 0.9);
      wallGfx.strokeRect(w.x, w.y, w.w, w.h);
    }

    for (const pr of zone.props) {
      if (pr.showWhenFlag) continue;
      this.add.image(pr.x, pr.y, pr.textureKey).setDepth(pr.depth ?? 20).setRotation(pr.rotation ?? 0);
    }

    for (const sign of zone.signs) {
      this.add
        .text(sign.x, sign.y, sign.text, {
          fontFamily: 'Courier New, monospace',
          fontSize: `${sign.fontSize ?? 12}px`,
          fontStyle: 'bold',
          color: sign.color,
        })
        .setOrigin(0.5)
        .setDepth(26);
    }

    this.glows = [];
    for (const l of zone.lights) {
      // Shift backdrop neon pools to poster3.png electric purple/magenta + cool blue
      const posterColor = l.color === 0xff2a4b ? 0xd946ef : l.color === 0xffb000 ? 0x38bdf8 : 0x8b5cf6;
      const img = this.add
        .image(l.x, l.y, 'fx_glow')
        .setDisplaySize(l.radius * 2, l.radius * 2)
        .setTint(posterColor)
        .setAlpha(l.alpha)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(45);
      this.glows.push({
        sprite: img,
        baseAlpha: l.alpha,
        pulseSpeed: l.pulseSpeed ?? 0,
        pulseAmount: l.pulseAmount ?? 0,
        flicker: Boolean(l.flicker),
      });
    }

    // Screen-space rain overlay
    this.rainGfx = this.add.graphics().setScrollFactor(0).setDepth(70);
    this.initRain();
    this.scale.on('resize', this.initRain, this);

    this.cameras.main.setZoom(1.12);
    this.cameras.main.centerOn(510, 520);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.initRain, this);
    });
  }

  private initRain(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.rainDrops = [];
    for (let i = 0; i < 120; i++) {
      this.rainDrops.push({
        x: Math.random() * (w + 160),
        y: Math.random() * h,
        len: 14 + Math.random() * 16,
        speed: 480 + Math.random() * 260,
      });
    }
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.timeAcc += dt;

    // Gentle noir camera pan over the rainy Paris street
    const cx = 500 + Math.sin(this.timeAcc * 0.22) * 95;
    const cy = 510 + Math.cos(this.timeAcc * 0.16) * 42;
    this.cameras.main.centerOn(cx, cy);

    // Pulse & flicker neon lights
    for (const g of this.glows) {
      if (g.flicker) {
        const on = Math.sin(this.timeAcc * 18) > -0.78;
        g.sprite.setAlpha(on ? g.baseAlpha : g.baseAlpha * 0.28);
      } else if (g.pulseSpeed > 0) {
        g.sprite.setAlpha(
          g.baseAlpha + Math.sin(this.timeAcc * g.pulseSpeed) * g.pulseAmount,
        );
      }
    }

    // Rain streaks
    const w = this.scale.width;
    const h = this.scale.height;
    this.rainGfx.clear();
    this.rainGfx.lineStyle(1, 0xa8d8ff, 0.24);
    for (const r of this.rainDrops) {
      r.y += r.speed * dt;
      r.x -= r.speed * 0.17 * dt;
      if (r.y > h) {
        r.y = -24;
        r.x = Math.random() * (w + 160);
      }
      this.rainGfx.beginPath();
      this.rainGfx.moveTo(r.x, r.y);
      this.rainGfx.lineTo(r.x - 3, r.y + r.len);
      this.rainGfx.strokePath();
    }
  }
}
