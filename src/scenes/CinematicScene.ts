import Phaser from 'phaser';
import type { LevelId } from '@/core/Types';
import { getAppServices } from '@/core/AppContext';
import { eventBus } from '@/core/EventBus';
import {
  buildOpeningCinematicBeats,
  flattenOpeningCinematicNodes,
  type CinematicBeat,
  type CinematicStageId,
} from '@/data/dialogues/openingCinematicData';

export interface CinematicSceneInitData {
  cinematicId?: 'ch1_intro';
  nextLevelId?: LevelId;
}

interface StreakParticle {
  x: number;
  y: number;
  len: number;
  speed: number;
  color: number;
  alpha: number;
}

interface BokehSpot {
  xNorm: number;
  yNorm: number;
  phase: number;
  color: number;
}

/**
 * MGS / Kojima-inspired opening cutscene rendered across 5 procedural visual stages
 * plus a final ACT I // CHAPTER 01 title card, driven by DialogueSystem beats.
 */
export class CinematicScene extends Phaser.Scene {
  private nextLevelId: LevelId = 'act1_halo_grotto';
  private currentStage: CinematicStageId = 'era_optimism_decline';
  private currentCue = 'optimism';
  private finished = false;

  private totalTime = 0;
  private stageTime = 0;
  private currentAltitudeFt = 18500;

  private stageGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;

  // Reusable stage label objects (hidden when inactive)
  private mapLabels: Phaser.GameObjects.Text[] = [];
  private corpLabels: Phaser.GameObjects.Text[] = [];
  private haloAltimeterText!: Phaser.GameObjects.Text;
  private haloStatusText!: Phaser.GameObjects.Text;
  private memoryHeaderText!: Phaser.GameObjects.Text;
  private memoryDossierTexts: Phaser.GameObjects.Text[] = [];

  private titleKickerText!: Phaser.GameObjects.Text;
  private titleMainText!: Phaser.GameObjects.Text;
  private titleSubText!: Phaser.GameObjects.Text;

  private streaks: StreakParticle[] = [];
  private rainDrops: StreakParticle[] = [];
  private bokehSpots: BokehSpot[] = [];
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super({ key: 'CinematicScene' });
  }

  init(data?: CinematicSceneInitData): void {
    this.nextLevelId = data?.nextLevelId ?? 'act1_halo_grotto';
    this.currentStage = 'era_optimism_decline';
    this.currentCue = 'optimism';
    this.finished = false;
    this.totalTime = 0;
    this.stageTime = 0;
    this.currentAltitudeFt = 18500;
  }

  create(): void {
    const services = getAppServices();
    services.dialogue.clear();
    eventBus.emit('modal:close', {});
    eventBus.emit('hud:visible', { visible: false });
    eventBus.emit('cutscene:active', { active: true });
    eventBus.emit('audio:mode', { mode: 'cinematic' });
    eventBus.emit('audio:rain', { level: 0.03 });

    this.cameras.main.setBackgroundColor('#03050a');
    this.stageGfx = this.add.graphics().setDepth(10);
    this.overlayGfx = this.add.graphics().setDepth(20);

    this.initParticles();
    this.createStageLabels();
    this.layoutLabels();

    this.unsubscribers.push(
      eventBus.on('cinematic:skip', () => {
        this.skipCinematic();
      }),
    );

    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());

    const beats = buildOpeningCinematicBeats();
    const nodes = flattenOpeningCinematicNodes(beats, {
      onStageChange: (beat) => this.applyBeat(beat),
      onComplete: () => this.finishCinematic(),
    });
    services.dialogue.enqueue(nodes);
  }

  private createStageLabels(): void {
    const mono = 'Courier New, monospace';

    // Stage 1: Global vector map faction/flashpoint tags
    const mapSpecs = [
      { text: 'US & ALLIES', color: '#00f0ff' },
      { text: 'EUROPEAN UNION (2035)', color: '#ffb000' },
      { text: 'SINO-RUSSIAN CONFEDERACY', color: '#ff4d6d' },
      { text: 'ARCTIC PASSAGE', color: '#7dd3fc' },
      { text: 'SCOTLAND (2058–2061)', color: '#ff2a4b' },
      { text: 'SOLOMON IS. [SUBMERGED]', color: '#94a3b8' },
    ];
    this.mapLabels = mapSpecs.map((spec) =>
      this.add
        .text(0, 0, spec.text, {
          fontFamily: mono,
          fontSize: '11px',
          fontStyle: 'bold',
          color: spec.color,
          backgroundColor: 'rgba(4, 8, 16, 0.72)',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(25)
        .setVisible(false),
    );

    // Stage 2: Megacorp monolith emblems + flatline index caption
    const corpSpecs = [
      { text: 'NANODIGITAL\n[US // NANOTECH]', color: '#00f0ff' },
      { text: 'ZHENGIO\n[CN // ROBOTICS]', color: '#ffb000' },
      { text: 'FOREIGNLEGION\n[EU // PMC]', color: '#ff4d6d' },
      { text: 'TECH GROWTH INDEX 2063–2083: +0.0% [STAGNANT]', color: '#c84bff' },
    ];
    this.corpLabels = corpSpecs.map((spec, idx) =>
      this.add
        .text(0, 0, spec.text, {
          fontFamily: mono,
          fontSize: idx === 3 ? '12px' : '11px',
          fontStyle: 'bold',
          color: spec.color,
          align: 'center',
          backgroundColor: 'rgba(6, 9, 16, 0.78)',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(25)
        .setVisible(false),
    );

    // Stage 4: HALO Altimeter & telemetry text
    this.haloAltimeterText = this.add
      .text(0, 0, 'ALT 18,500 FT', {
        fontFamily: mono,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#00f0ff',
        backgroundColor: 'rgba(4, 10, 18, 0.82)',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    this.haloStatusText = this.add
      .text(0, 0, 'FREEFALL // PARIS NIGHTSCAPE', {
        fontFamily: mono,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffb000',
        backgroundColor: 'rgba(4, 10, 18, 0.75)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    // Stage 5: Memory dossier & Net-Phone header
    this.memoryHeaderText = this.add
      .text(0, 0, 'INCOMING NET-PHONE // MITCH', {
        fontFamily: mono,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#33ff88',
        backgroundColor: 'rgba(4, 16, 12, 0.82)',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    const dossierItems = [
      'ENGLAND // UN PEACEKEEPERS',
      'MOROCCO // MARINES',
      'WASHINGTON DC // COVERT OPS',
      'NYPD // 10 YEARS // MARIA',
    ];
    this.memoryDossierTexts = dossierItems.map((line) =>
      this.add
        .text(0, 0, line, {
          fontFamily: mono,
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#cbd5e1',
          backgroundColor: 'rgba(8, 14, 24, 0.78)',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(25)
        .setVisible(false),
    );

    // Stage 6: Kojima-style Title Card
    this.titleKickerText = this.add
      .text(0, 0, 'ACT I // EPISODE 01', {
        fontFamily: mono,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#00f0ff',
        letterSpacing: 6,
      })
      .setOrigin(0.5)
      .setDepth(28)
      .setVisible(false);

    this.titleMainText = this.add
      .text(0, 0, 'THE GRIZZLY GROTTO', {
        fontFamily: mono,
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#ff2a4b',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(28)
      .setVisible(false);

    this.titleSubText = this.add
      .text(0, 0, 'PARIS, 2083 — TUESDAY, 6:21 PM', {
        fontFamily: mono,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffb000',
        letterSpacing: 3,
      })
      .setOrigin(0.5)
      .setDepth(28)
      .setVisible(false);
  }

  private getStageCenter(): { cx: number; cy: number; w: number; h: number } {
    const w = this.scale.width;
    const h = this.scale.height;
    // Keep visual centerpiece safely between top cinematic HUD (~90px) and bottom DialogueBox (~215px)
    const topPad = 92;
    const botPad = 218;
    const usableH = Math.max(220, h - topPad - botPad);
    return {
      cx: w * 0.5,
      cy: topPad + usableH * 0.5,
      w,
      h,
    };
  }

  private layoutLabels(): void {
    const { cx, cy, w } = this.getStageCenter();
    const mapW = Math.min(680, w * 0.78);
    const mapH = 230;

    if (this.mapLabels.length >= 6) {
      this.mapLabels[0].setPosition(cx - mapW * 0.28, cy - mapH * 0.06); // US & Allies
      this.mapLabels[1].setPosition(cx + mapW * 0.04, cy - mapH * 0.14); // EU
      this.mapLabels[2].setPosition(cx + mapW * 0.29, cy - mapH * 0.08); // Sino-Russian
      this.mapLabels[3].setPosition(cx, cy - mapH * 0.42); // Arctic Passage
      this.mapLabels[4].setPosition(cx - mapW * 0.03, cy - mapH * 0.27); // Scotland
      this.mapLabels[5].setPosition(cx + mapW * 0.31, cy + mapH * 0.28); // Solomon Is.
    }

    if (this.corpLabels.length >= 4) {
      const spread = Math.min(220, w * 0.24);
      this.corpLabels[0].setPosition(cx - spread, cy - 28);
      this.corpLabels[1].setPosition(cx, cy - 42);
      this.corpLabels[2].setPosition(cx + spread, cy - 28);
      this.corpLabels[3].setPosition(cx, cy + 102);
    }

    this.haloAltimeterText.setPosition(cx, cy - 58);
    this.haloStatusText.setPosition(cx, cy - 22);

    this.memoryHeaderText.setPosition(cx, cy - 82);
    this.memoryDossierTexts.forEach((txt, i) => {
      txt.setPosition(cx + 120, cy - 26 + i * 30);
    });

    this.titleKickerText.setPosition(cx, cy - 56);
    this.titleMainText.setFontSize(w < 680 ? '26px' : '40px');
    this.titleMainText.setPosition(cx, cy - 10);
    this.titleSubText.setPosition(cx, cy + 40);
  }

  private initParticles(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.streaks = [];
    for (let i = 0; i < 65; i++) {
      this.streaks.push({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 28 + Math.random() * 64,
        speed: 420 + Math.random() * 520,
        color: i % 3 === 0 ? 0xff2a4b : i % 2 === 0 ? 0x00f0ff : 0xffb000,
        alpha: 0.22 + Math.random() * 0.42,
      });
    }

    this.rainDrops = [];
    for (let i = 0; i < 95; i++) {
      this.rainDrops.push({
        x: Math.random() * (w + 180),
        y: Math.random() * h,
        len: 14 + Math.random() * 20,
        speed: 480 + Math.random() * 260,
        color: 0xa8d8ff,
        alpha: 0.24,
      });
    }

    this.bokehSpots = [
      { xNorm: 0.22, yNorm: 0.48, phase: 0.2, color: 0xffffff },
      { xNorm: 0.34, yNorm: 0.56, phase: 1.5, color: 0x00f0ff },
      { xNorm: 0.66, yNorm: 0.54, phase: 2.8, color: 0xffffff },
      { xNorm: 0.77, yNorm: 0.46, phase: 4.1, color: 0xffb000 },
      { xNorm: 0.45, yNorm: 0.62, phase: 5.0, color: 0x00f0ff },
    ];
  }

  private handleResize(): void {
    this.initParticles();
    this.layoutLabels();
  }

  private applyBeat(beat: CinematicBeat): void {
    this.currentStage = beat.stage;
    this.currentCue = beat.cue ?? '';
    this.stageTime = 0;

    if (beat.stage === 'halo_jump') {
      if (this.currentCue === 'freefall') {
        this.currentAltitudeFt = 18500;
      } else if (this.currentCue === 'course_correct') {
        this.currentAltitudeFt = Math.min(this.currentAltitudeFt, 7600);
      } else if (this.currentCue === 'chute_open') {
        this.currentAltitudeFt = 2000;
      } else if (this.currentCue === 'landing') {
        this.currentAltitudeFt = 0;
      }
    }

    if (beat.sfx) {
      eventBus.emit('audio:sfx', { name: beat.sfx });
    }
    if (beat.rainLevel !== undefined) {
      eventBus.emit('audio:rain', { level: beat.rainLevel });
    }

    eventBus.emit('cinematic:hud', {
      visible: true,
      kicker: beat.hud.kicker,
      title: beat.hud.title,
      subtitle: beat.hud.subtitle,
      telemetry: beat.hud.telemetry,
      canSkip: true,
    });

    this.syncStageLabelVisibility();
  }

  private syncStageLabelVisibility(): void {
    const showMap = this.currentStage === 'era_optimism_decline';
    const isDecline = this.currentCue === 'decline';
    this.mapLabels.forEach((lbl, idx) => {
      if (!showMap) {
        lbl.setVisible(false);
        return;
      }
      // Show Arctic/Scotland/Solomon flashpoints clearly during decline, and superpowers throughout
      if (idx >= 3) {
        lbl.setVisible(isDecline);
      } else {
        lbl.setVisible(true);
      }
    });

    const showCorp = this.currentStage === 'era_incursion_stagnation';
    const isStagnation = this.currentCue === 'stagnation';
    this.corpLabels.forEach((lbl, idx) => {
      if (!showCorp) {
        lbl.setVisible(false);
        return;
      }
      lbl.setVisible(idx < 3 ? isStagnation : true);
    });

    const showHalo = this.currentStage === 'halo_jump';
    this.haloAltimeterText.setVisible(showHalo);
    this.haloStatusText.setVisible(showHalo);

    const showMemory = this.currentStage === 'memory_mitch';
    this.memoryHeaderText.setVisible(showMemory);
    this.memoryDossierTexts.forEach((lbl) =>
      lbl.setVisible(showMemory && this.currentCue === 'dossier'),
    );

    const showTitle = this.currentStage === 'title_card';
    this.titleKickerText.setVisible(showTitle);
    this.titleMainText.setVisible(showTitle);
    this.titleSubText.setVisible(showTitle);
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.totalTime += dt;
    this.stageTime += dt;

    this.stageGfx.clear();
    this.overlayGfx.clear();

    switch (this.currentStage) {
      case 'era_optimism_decline':
        this.renderEraOptimismDecline();
        break;
      case 'era_incursion_stagnation':
        this.renderEraIncursionStagnation();
        break;
      case 'vtol_paris':
        this.renderVtolParis(dt);
        break;
      case 'halo_jump':
        this.renderHaloJump(dt);
        break;
      case 'memory_mitch':
        this.renderMemoryMitch(dt);
        break;
      case 'title_card':
        this.renderTitleCard();
        break;
    }
  }

  private renderEraOptimismDecline(): void {
    const { cx, cy, w, h } = this.getStageCenter();
    const mapW = Math.min(680, w * 0.78);
    const mapH = 230;
    const left = cx - mapW * 0.5;
    const top = cy - mapH * 0.5;
    const isDecline = this.currentCue === 'decline';

    // Tactical grid backdrop
    this.stageGfx.lineStyle(1, isDecline ? 0xff4d6d : 0x00f0ff, 0.08);
    for (let x = 0; x < w; x += 48) {
      this.stageGfx.lineBetween(x, 0, x, h);
    }
    for (let y = 0; y < h; y += 48) {
      this.stageGfx.lineBetween(0, y, w, y);
    }

    // Map frame
    this.stageGfx.fillStyle(0x060d18, 0.85);
    this.stageGfx.fillRect(left, top, mapW, mapH);
    this.stageGfx.lineStyle(1.5, isDecline ? 0xff2a4b : 0x00f0ff, 0.48);
    this.stageGfx.strokeRect(left, top, mapW, mapH);

    // Stylized continents (North America, Europe, Eurasia/China, Pacific/Solomon)
    this.stageGfx.fillStyle(0x0e2438, 0.9);
    this.stageGfx.lineStyle(1, 0x00f0ff, 0.45);
    // North America
    this.stageGfx.fillRect(left + mapW * 0.08, top + mapH * 0.25, mapW * 0.24, mapH * 0.42);
    this.stageGfx.strokeRect(left + mapW * 0.08, top + mapH * 0.25, mapW * 0.24, mapH * 0.42);
    // Europe (EU Federation)
    this.stageGfx.fillStyle(0x1f2214, 0.9);
    this.stageGfx.lineStyle(1, 0xffb000, 0.55);
    this.stageGfx.fillRect(left + mapW * 0.44, top + mapH * 0.22, mapW * 0.17, mapH * 0.34);
    this.stageGfx.strokeRect(left + mapW * 0.44, top + mapH * 0.22, mapW * 0.17, mapH * 0.34);
    // Sino-Russian Confederacy
    this.stageGfx.fillStyle(0x28121e, 0.9);
    this.stageGfx.lineStyle(1, 0xff2a4b, 0.55);
    this.stageGfx.fillRect(left + mapW * 0.65, top + mapH * 0.2, mapW * 0.27, mapH * 0.44);
    this.stageGfx.strokeRect(left + mapW * 0.65, top + mapH * 0.2, mapW * 0.27, mapH * 0.44);

    if (!isDecline) {
      // Mars trajectory arc & orbital optimism pulse
      const pulse = 0.5 + 0.5 * Math.sin(this.totalTime * 2.5);
      this.overlayGfx.lineStyle(1.5, 0x33ff88, 0.55);
      this.overlayGfx.strokeCircle(cx, cy - mapH * 0.22, 26 + pulse * 14);
      this.overlayGfx.fillStyle(0x33ff88, 0.75);
      this.overlayGfx.fillCircle(left + mapW * 0.2, top + mapH * 0.45, 5);
      this.overlayGfx.fillCircle(left + mapW * 0.52, top + mapH * 0.38, 5);
      this.overlayGfx.fillCircle(left + mapW * 0.78, top + mapH * 0.42, 5);
    } else {
      // Melting Arctic trade shortcut arc across top
      const arcPulse = 0.45 + 0.45 * Math.sin(this.totalTime * 4);
      this.overlayGfx.lineStyle(2, 0x7dd3fc, arcPulse);
      this.overlayGfx.lineBetween(
        left + mapW * 0.2,
        top + mapH * 0.14,
        left + mapW * 0.82,
        top + mapH * 0.14,
      );

      // Scottish Proxy War flashpoint pulse
      const flashR = 10 + Math.abs(Math.sin(this.totalTime * 4.5)) * 16;
      this.overlayGfx.lineStyle(2, 0xff2a4b, 0.85);
      this.overlayGfx.strokeCircle(left + mapW * 0.47, top + mapH * 0.22, flashR);
      this.overlayGfx.fillStyle(0xff2a4b, 0.9);
      this.overlayGfx.fillCircle(left + mapW * 0.47, top + mapH * 0.22, 4);

      // Rising sea-level telemetry bars on right edge
      const barX = left + mapW - 26;
      const barBottom = top + mapH - 18;
      const fillH = 38 + Math.sin(this.totalTime * 1.8) * 6;
      this.overlayGfx.fillStyle(0x00f0ff, 0.28);
      this.overlayGfx.fillRect(barX, barBottom - 70, 12, 70);
      this.overlayGfx.fillStyle(0xff2a4b, 0.8);
      this.overlayGfx.fillRect(barX, barBottom - fillH, 12, fillH);
    }
  }

  private renderEraIncursionStagnation(): void {
    const { cx, cy, w, h } = this.getStageCenter();
    const isStagnation = this.currentCue === 'stagnation';

    // Shroud violet interference grid
    this.stageGfx.lineStyle(1, 0xc84bff, 0.12);
    for (let y = 20; y < h - 20; y += 22) {
      const jitter = Math.sin(this.totalTime * 6 + y * 0.15) * (isStagnation ? 4 : 12);
      this.stageGfx.lineBetween(0, y, w + jitter, y);
    }

    // Pulsing Shroud psionic rings
    for (let i = 0; i < 3; i++) {
      const r = 45 + ((this.totalTime * 48 + i * 55) % 165);
      const alpha = Math.max(0, 0.55 - r / 300);
      this.stageGfx.lineStyle(2, 0xc84bff, alpha);
      this.stageGfx.strokeCircle(cx, cy - 30, r);
    }

    if (isStagnation) {
      // Three megacorp monolith silhouettes
      const spread = Math.min(220, w * 0.24);
      const colors = [0x00f0ff, 0xffb000, 0xff4d6d];
      const xs = [cx - spread, cx, cx + spread];
      xs.forEach((bx, idx) => {
        const bh = idx === 1 ? 112 : 92;
        this.stageGfx.fillStyle(0x09111d, 0.92);
        this.stageGfx.fillRect(bx - 56, cy - bh + 20, 112, bh);
        this.stageGfx.lineStyle(1.5, colors[idx], 0.72);
        this.stageGfx.strokeRect(bx - 56, cy - bh + 20, 112, bh);
      });
    }

    // Tech Growth Index Oscilloscope (spike -> drop -> flatline 2063-2083)
    const chartW = Math.min(540, w * 0.72);
    const chartH = 72;
    const x0 = cx - chartW * 0.5;
    const y0 = cy + 36;
    this.overlayGfx.fillStyle(0x050912, 0.88);
    this.overlayGfx.fillRect(x0, y0, chartW, chartH);
    this.overlayGfx.lineStyle(1, 0xc84bff, 0.45);
    this.overlayGfx.strokeRect(x0, y0, chartW, chartH);

    // Draw line: rise 2020-2039, dip 2040s, Incursion crash 2060, flatline 2063-2083
    this.overlayGfx.lineStyle(2.5, 0x00f0ff, 0.95);
    this.overlayGfx.beginPath();
    this.overlayGfx.moveTo(x0 + 14, y0 + chartH - 16);
    this.overlayGfx.lineTo(x0 + chartW * 0.25, y0 + 16);
    this.overlayGfx.lineTo(x0 + chartW * 0.42, y0 + chartH - 22);
    this.overlayGfx.lineTo(x0 + chartW * 0.52, y0 + chartH * 0.52);
    this.overlayGfx.lineTo(x0 + chartW - 14, y0 + chartH * 0.52);
    this.overlayGfx.strokePath();

    // Flatline pulse dot
    const scanX = x0 + chartW * 0.52 + ((this.totalTime * 95) % (chartW * 0.45));
    this.overlayGfx.fillStyle(0xff2a4b, 0.95);
    this.overlayGfx.fillCircle(scanX, y0 + chartH * 0.52, 4);
  }

  private renderVtolParis(dt: number): void {
    const { cx, cy, w, h } = this.getStageCenter();
    const rampOpen = this.currentCue === 'ramp_open';
    const alarmActive = this.currentCue === 'cabin_alarm';

    // Night sky gradient & distant Paris skyline silhouette
    this.stageGfx.fillStyle(0x070d1a, 0.95);
    this.stageGfx.fillRect(0, 0, w, h);

    // Distant city towers along lower stage edge
    const baseLine = cy + 125;
    this.stageGfx.fillStyle(0x0c1626, 0.95);
    for (let x = 20; x < w - 20; x += 42) {
      const th = 28 + ((x * 37) % 68);
      this.stageGfx.fillRect(x, baseLine - th, 30, th);
      this.stageGfx.fillStyle(x % 84 === 20 ? 0xff2a4b : 0x00f0ff, 0.38);
      this.stageGfx.fillRect(x + 6, baseLine - th + 8, 6, 4);
      this.stageGfx.fillStyle(0x0c1626, 0.95);
    }

    // Parallax slipstream clouds / wind streaks
    for (const s of this.streaks) {
      const spd = rampOpen ? s.speed * 1.45 : s.speed * 0.7;
      s.x -= spd * dt;
      if (s.x < -s.len) {
        s.x = w + 30;
        s.y = Math.random() * h;
      }
      this.stageGfx.lineStyle(1.5, rampOpen ? 0xa8d8ff : 0x334155, rampOpen ? 0.45 : 0.25);
      this.stageGfx.lineBetween(s.x, s.y, s.x + s.len, s.y);
    }

    // VTOL twin-jet silhouette bobbing gently
    const bobY = Math.sin(this.totalTime * 2.2) * 7;
    const vx = cx;
    const vy = cy - 18 + bobY;

    // Fuselage
    this.stageGfx.fillStyle(0x1e293b, 1);
    this.stageGfx.lineStyle(2, 0x64748b, 0.9);
    this.stageGfx.fillRect(vx - 110, vy - 24, 210, 48);
    this.stageGfx.strokeRect(vx - 110, vy - 24, 210, 48);

    // Nose cone & cockpit
    this.stageGfx.fillStyle(0x334155, 1);
    this.stageGfx.fillTriangle(vx + 100, vy - 24, vx + 150, vy + 4, vx + 100, vy + 24);
    this.stageGfx.fillStyle(0x00f0ff, 0.55);
    this.stageGfx.fillTriangle(vx + 104, vy - 16, vx + 132, vy - 2, vx + 104, vy - 2);

    // Twin tilted jet engine nacelles
    this.stageGfx.fillStyle(0x0f172a, 1);
    this.stageGfx.lineStyle(2, 0x94a3b8, 0.9);
    this.stageGfx.fillRect(vx - 30, vy - 56, 54, 26);
    this.stageGfx.strokeRect(vx - 30, vy - 56, 54, 26);
    this.stageGfx.fillRect(vx - 10, vy + 18, 48, 24);
    this.stageGfx.strokeRect(vx - 10, vy + 18, 48, 24);

    // Thruster flame glow
    const flicker = 16 + Math.sin(this.totalTime * 35) * 6;
    this.overlayGfx.fillStyle(0x00f0ff, 0.72);
    this.overlayGfx.fillTriangle(vx - 30, vy - 48, vx - 30 - flicker, vy - 43, vx - 30, vy - 38);
    this.overlayGfx.fillTriangle(vx - 10, vy + 25, vx - 10 - flicker, vy + 30, vx - 10, vy + 35);

    // Restricted airspace red alarm pulse
    if (alarmActive) {
      const pulse = 0.25 + 0.65 * Math.abs(Math.sin(this.totalTime * 5.5));
      this.overlayGfx.fillStyle(0xff2a4b, pulse);
      this.overlayGfx.fillCircle(vx + 20, vy, 12);
      this.overlayGfx.lineStyle(2, 0xff2a4b, pulse * 0.8);
      this.overlayGfx.strokeRect(vx - 114, vy - 28, 224, 56);
    }

    // Open rear cargo ramp & amber bay light
    if (rampOpen) {
      this.overlayGfx.fillStyle(0xffb000, 0.26);
      this.overlayGfx.fillTriangle(vx - 110, vy - 18, vx - 165, vy + 52, vx - 110, vy + 24);
      this.overlayGfx.lineStyle(3, 0xffb000, 0.95);
      this.overlayGfx.lineBetween(vx - 110, vy + 24, vx - 162, vy + 52);
    }
  }

  private renderHaloJump(dt: number): void {
    const { cx, cy, w, h } = this.getStageCenter();
    const cue = this.currentCue;

    // Update altitude readout smoothly per cue
    if (cue === 'freefall') {
      this.currentAltitudeFt = Math.max(9200, this.currentAltitudeFt - 1400 * dt);
      this.haloStatusText.setText('FREEFALL // GPS POCKET STUCK').setColor('#00f0ff');
    } else if (cue === 'course_correct') {
      this.currentAltitudeFt = Math.max(2600, this.currentAltitudeFt - 1250 * dt);
      this.haloStatusText.setText('DRIFT: +3 CLICKS LEFT // CORRECTING').setColor('#ffb000');
    } else if (cue === 'chute_open') {
      this.currentAltitudeFt = Math.max(350, this.currentAltitudeFt - 320 * dt);
      this.haloStatusText.setText('2,000 FT // AUTO-CHUTE DEPLOYED').setColor('#33ff88');
    } else if (cue === 'landing') {
      this.currentAltitudeFt = 0;
      this.haloStatusText.setText('CORPORATE ZONE // HOLO-CAM WITNESSES').setColor('#00f0ff');
    }

    this.haloAltimeterText.setText(`ALT ${Math.round(this.currentAltitudeFt).toLocaleString()} FT`);

    if (cue !== 'landing') {
      // Vertical neon skyscraper streaks rushing upward
      const mult = cue === 'chute_open' ? 0.25 : 1.15;
      for (const s of this.streaks) {
        s.y -= s.speed * mult * dt;
        if (s.y < -s.len) {
          s.y = h + 20;
          s.x = Math.random() * w;
        }
        this.stageGfx.lineStyle(2, s.color, s.alpha);
        this.stageGfx.lineBetween(s.x, s.y, s.x, s.y + s.len);
      }

      // Falling silhouette
      const swayX = cue === 'course_correct' ? Math.sin(this.totalTime * 6) * 28 : Math.sin(this.totalTime * 2) * 8;
      const px = cx + swayX;
      const py = cy + 40;

      if (cue === 'chute_open') {
        // Deployed parachute canopy & suspension lines
        this.overlayGfx.fillStyle(0x00f0ff, 0.28);
        this.overlayGfx.lineStyle(2, 0x33ff88, 0.9);
        this.overlayGfx.fillEllipse(px, py - 52, 110, 34);
        this.overlayGfx.strokeEllipse(px, py - 52, 110, 34);
        this.overlayGfx.lineStyle(1, 0x94a3b8, 0.7);
        this.overlayGfx.lineBetween(px - 46, py - 46, px - 6, py);
        this.overlayGfx.lineBetween(px + 46, py - 46, px + 6, py);
      }

      // Diver marker
      this.overlayGfx.fillStyle(0xe2e8f0, 0.95);
      this.overlayGfx.fillCircle(px, py, 7);
      this.overlayGfx.lineStyle(2, 0x00f0ff, 0.85);
      this.overlayGfx.strokeCircle(px, py, 16);

      if (cue === 'course_correct') {
        // Urgent course-correction chevron
        this.overlayGfx.lineStyle(2.5, 0xffb000, 0.9);
        this.overlayGfx.lineBetween(px + 28, py, px + 56, py);
        this.overlayGfx.lineBetween(px + 48, py - 8, px + 56, py);
        this.overlayGfx.lineBetween(px + 48, py + 8, px + 56, py);
      }
    } else {
      // Landing: wet Corporate Zone plaza & camera flash bokeh
      this.stageGfx.fillStyle(0x091322, 0.9);
      this.stageGfx.fillRect(0, cy + 45, w, h - (cy + 45));
      this.stageGfx.lineStyle(2, 0x00f0ff, 0.4);
      this.stageGfx.lineBetween(0, cy + 45, w, cy + 45);

      for (const b of this.bokehSpots) {
        const flash = Math.max(0, Math.sin(this.totalTime * 4.2 + b.phase));
        const r = 10 + flash * 18;
        this.overlayGfx.fillStyle(b.color, flash * 0.45);
        this.overlayGfx.fillCircle(w * b.xNorm, h * b.yNorm, r);
      }
    }
  }

  private renderMemoryMitch(dt: number): void {
    const { cx, cy, w, h } = this.getStageCenter();

    // Dim rainy apartment window silhouette on left-center
    const winX = cx - 180;
    const winY = cy - 48;
    const winW = 190;
    const winH = 140;

    this.stageGfx.fillStyle(0x06101c, 0.95);
    this.stageGfx.fillRect(winX, winY, winW, winH);
    this.stageGfx.lineStyle(2, 0x334155, 0.95);
    this.stageGfx.strokeRect(winX, winY, winW, winH);
    this.stageGfx.lineBetween(winX + winW * 0.5, winY, winX + winW * 0.5, winY + winH);
    this.stageGfx.lineBetween(winX, winY + winH * 0.5, winX + winW, winY + winH * 0.5);

    // Rain streaks across whole screen
    this.overlayGfx.lineStyle(1, 0xa8d8ff, 0.25);
    for (const r of this.rainDrops) {
      r.y += r.speed * dt;
      r.x -= r.speed * 0.18 * dt;
      if (r.y > h) {
        r.y = -24;
        r.x = Math.random() * (w + 180);
      }
      this.overlayGfx.lineBetween(r.x, r.y, r.x - 4, r.y + r.len);
    }

    // Pulsing green Net-Phone call ring indicator
    const pulse = 18 + Math.abs(Math.sin(this.totalTime * 4.2)) * 22;
    this.overlayGfx.lineStyle(2, 0x33ff88, 0.8);
    this.overlayGfx.strokeCircle(cx - 85, cy + 22, pulse);
    this.overlayGfx.fillStyle(0x33ff88, 0.9);
    this.overlayGfx.fillCircle(cx - 85, cy + 22, 6);
  }

  private renderTitleCard(): void {
    const { cx, cy, w } = this.getStageCenter();
    const fade = Math.min(1, this.stageTime * 1.4);

    this.titleKickerText.setAlpha(fade);
    this.titleMainText.setAlpha(fade);
    this.titleSubText.setAlpha(fade);

    const lineW = Math.min(540, w * 0.72) * fade;
    this.overlayGfx.lineStyle(1.5, 0x00f0ff, 0.65 * fade);
    this.overlayGfx.lineBetween(cx - lineW * 0.5, cy - 38, cx + lineW * 0.5, cy - 38);
    this.overlayGfx.lineStyle(1.5, 0xff2a4b, 0.65 * fade);
    this.overlayGfx.lineBetween(cx - lineW * 0.5, cy + 20, cx + lineW * 0.5, cy + 20);
  }

  private skipCinematic(): void {
    this.finishCinematic();
  }

  private finishCinematic(): void {
    if (this.finished) return;
    this.finished = true;

    const services = getAppServices();
    services.dialogue.clear();
    eventBus.emit('cinematic:hud', { visible: false });
    eventBus.emit('cutscene:active', { active: false });
    this.scene.start('LevelScene', { levelId: this.nextLevelId, fromSave: false });
  }

  private cleanup(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    this.scale.off('resize', this.handleResize, this);
    eventBus.emit('cinematic:hud', { visible: false });
    eventBus.emit('cutscene:active', { active: false });
  }
}
