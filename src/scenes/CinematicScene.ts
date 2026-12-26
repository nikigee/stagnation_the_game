import Phaser from 'phaser';
import type { LevelId, VictorySummaryData } from '@/core/Types';
import { getAppServices } from '@/core/AppContext';
import { eventBus } from '@/core/EventBus';
import {
  buildOpeningCinematicBeats,
  flattenOpeningCinematicNodes,
  type CinematicBeat,
  type CinematicStageId,
} from '@/data/dialogues/openingCinematicData';
import {
  buildMitchDiscoveryBeats,
  flattenMitchDiscoveryNodes,
  type MitchDiscoveryBeat,
  type MitchDiscoveryStageId,
} from '@/data/dialogues/mitchDiscoveryCinematicData';
import {
  buildStateOfEmergencyBeats,
  flattenStateOfEmergencyNodes,
  type StateOfEmergencyBeat,
  type StateOfEmergencyStageId,
} from '@/data/dialogues/stateOfEmergencyCinematicData';
import {
  buildRiverbedEpilogueBeats,
  flattenRiverbedEpilogueNodes,
  type RiverbedEpilogueBeat,
  type RiverbedEpilogueStageId,
} from '@/data/dialogues/riverbedEpilogueCinematicData';
import {
  buildAct1FinaleBeats,
  flattenAct1FinaleNodes,
  type Act1FinaleBeat,
  type Act1FinaleStageId,
} from '@/data/dialogues/act1FinaleCinematicData';

export interface CinematicSceneInitData {
  cinematicId?:
    | 'ch1_intro'
    | 'ep3_mitch_discovery'
    | 'ep4_state_of_emergency'
    | 'ep5_riverbed_rayner'
    | 'ep7_act1_finale';
  nextLevelId?: LevelId;
  victoryData?: VictorySummaryData;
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
 * MGS / Kojima-inspired cutscenes rendered across procedural visual stages
 * and driven by DialogueSystem beats ('ch1_intro', 'ep3_mitch_discovery', & 'ep4_state_of_emergency').
 */
export class CinematicScene extends Phaser.Scene {
  private cinematicId:
    | 'ch1_intro'
    | 'ep3_mitch_discovery'
    | 'ep4_state_of_emergency'
    | 'ep5_riverbed_rayner'
    | 'ep7_act1_finale' = 'ch1_intro';
  private nextLevelId: LevelId = 'act1_halo_grotto';
  private currentStage:
    | CinematicStageId
    | MitchDiscoveryStageId
    | StateOfEmergencyStageId
    | RiverbedEpilogueStageId
    | Act1FinaleStageId = 'era_optimism_decline';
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

  // Episode 3 Mitch Discovery stage labels
  private ep3DgsiLabels: Phaser.GameObjects.Text[] = [];
  private ep3MariaHeaderText!: Phaser.GameObjects.Text;
  private ep3AthenaTagText!: Phaser.GameObjects.Text;
  private ep3TransferBadgeText!: Phaser.GameObjects.Text;

  // Episode 4 State of Emergency stage labels
  private ep4MediaHeaderText!: Phaser.GameObjects.Text;
  private ep4MediaTickers: Phaser.GameObjects.Text[] = [];
  private ep4MayorBannerText!: Phaser.GameObjects.Text;
  private ep4MayorCurfewText!: Phaser.GameObjects.Text;
  private ep4MayorHotlineText!: Phaser.GameObjects.Text;

  // Episode 5 Riverbed & ForeignLegion Rayner stage labels
  private ep5RiverHeaderText!: Phaser.GameObjects.Text;
  private ep5RiverIntelTags: Phaser.GameObjects.Text[] = [];
  private ep5RaynerHeaderText!: Phaser.GameObjects.Text;
  private ep5RaynerConvoyText!: Phaser.GameObjects.Text;
  private ep5RaynerDestText!: Phaser.GameObjects.Text;

  // Episode 7 Act I Finale Epilogue stage labels
  private ep7AftermathHeaderText!: Phaser.GameObjects.Text;
  private ep7CodecDeadText!: Phaser.GameObjects.Text;
  private ep7HadesHeaderText!: Phaser.GameObjects.Text;
  private ep7HadesDestText!: Phaser.GameObjects.Text;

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
    this.cinematicId = data?.cinematicId ?? 'ch1_intro';
    this.nextLevelId =
      data?.nextLevelId ??
      (this.cinematicId === 'ep3_mitch_discovery'
        ? 'act1_oxxo'
        : this.cinematicId === 'ep4_state_of_emergency'
          ? 'act1_combat_zone'
          : this.cinematicId === 'ep5_riverbed_rayner'
            ? 'act1_la_pitt'
            : this.cinematicId === 'ep7_act1_finale'
              ? 'act1_notre_dame'
              : 'act1_halo_grotto');
    this.currentStage =
      this.cinematicId === 'ep3_mitch_discovery'
        ? 'mitch_dgsi_mystery'
        : this.cinematicId === 'ep4_state_of_emergency'
          ? 'ep4_media_barrage'
          : this.cinematicId === 'ep5_riverbed_rayner'
            ? 'ep5_riverbed_recap'
            : this.cinematicId === 'ep7_act1_finale'
              ? 'ep7_paris_aftermath'
              : 'era_optimism_decline';
    this.currentCue =
      this.cinematicId === 'ep3_mitch_discovery'
        ? 'dgsi_mystery'
        : this.cinematicId === 'ep4_state_of_emergency'
          ? 'media_barrage'
          : this.cinematicId === 'ep5_riverbed_rayner'
            ? 'riverbed_recap'
            : this.cinematicId === 'ep7_act1_finale'
              ? 'paris_aftermath'
              : 'optimism';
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
    eventBus.emit('audio:rain', {
      level:
        this.cinematicId === 'ep3_mitch_discovery' ||
        this.cinematicId === 'ep4_state_of_emergency'
          ? 0.055
          : 0.03,
    });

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

    if (this.cinematicId === 'ep3_mitch_discovery') {
      const beats = buildMitchDiscoveryBeats();
      const nodes = flattenMitchDiscoveryNodes(beats, {
        onStageChange: (beat) => this.applyBeat(beat),
        onGrantTransfer: () => this.grantMitchTransfer(),
        onComplete: () => this.finishCinematic(),
      });
      services.dialogue.enqueue(nodes);
    } else if (this.cinematicId === 'ep4_state_of_emergency') {
      const beats = buildStateOfEmergencyBeats();
      const nodes = flattenStateOfEmergencyNodes(beats, {
        onStageChange: (beat) => this.applyBeat(beat),
        onComplete: () => this.finishCinematic(),
      });
      services.dialogue.enqueue(nodes);
    } else if (this.cinematicId === 'ep5_riverbed_rayner') {
      const beats = buildRiverbedEpilogueBeats();
      const nodes = flattenRiverbedEpilogueNodes(beats, {
        onStageChange: (beat) => this.applyBeat(beat),
        onComplete: () => this.finishCinematic(),
      });
      services.dialogue.enqueue(nodes);
    } else if (this.cinematicId === 'ep7_act1_finale') {
      const beats = buildAct1FinaleBeats(services.state);
      const nodes = flattenAct1FinaleNodes(beats, {
        onStageChange: (beat) => this.applyBeat(beat),
        onComplete: () => this.finishCinematic(),
      });
      services.dialogue.enqueue(nodes);
    } else {
      const beats = buildOpeningCinematicBeats();
      const nodes = flattenOpeningCinematicNodes(beats, {
        onStageChange: (beat) => this.applyBeat(beat),
        onComplete: () => this.finishCinematic(),
      });
      services.dialogue.enqueue(nodes);
    }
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

    // Episode 3: Mitch's Discovery labels
    const ep3Specs = [
      { text: 'OXXO // 奥克索 [BACK ALLEY]', color: '#ff4fd8' },
      { text: 'DGSI ANOMALY // UNCHECKED GROWTH', color: '#00f0ff' },
      { text: 'ENS NETWORK [FRANCE]', color: '#ff2a4b' },
      { text: 'PROTECTOR // [REDACTED]', color: '#ffb000' },
    ];
    this.ep3DgsiLabels = ep3Specs.map((spec) =>
      this.add
        .text(0, 0, spec.text, {
          fontFamily: mono,
          fontSize: '11px',
          fontStyle: 'bold',
          color: spec.color,
          backgroundColor: 'rgba(6, 9, 16, 0.82)',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(26)
        .setVisible(false),
    );

    this.ep3MariaHeaderText = this.add
      .text(0, 0, 'NYPD ARCHIVE // MARIA & UNBORN SON', {
        fontFamily: mono,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#c84bff',
        backgroundColor: 'rgba(8, 10, 18, 0.84)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    this.ep3AthenaTagText = this.add
      .text(0, 0, 'SHARED LINK // PROJECT: ATHENA', {
        fontFamily: mono,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#00f0ff',
        backgroundColor: 'rgba(6, 12, 20, 0.82)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    this.ep3TransferBadgeText = this.add
      .text(0, 0, '+€2,000 CREDITS TRANSFERRED', {
        fontFamily: mono,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#33ff88',
        backgroundColor: 'rgba(4, 18, 12, 0.9)',
        padding: { x: 14, y: 6 },
      })
      .setOrigin(0.5)
      .setDepth(28)
      .setVisible(false);

    // Episode 4: State of Emergency stage labels
    this.ep4MediaHeaderText = this.add
      .text(0, 0, 'PARIS NET-FEED // EMERGENCY PUSH [14 UNREAD]', {
        fontFamily: mono,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ff2a4b',
        backgroundColor: 'rgba(18, 4, 10, 0.88)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    const ep4TickerSpecs = [
      { text: 'BREAKING // EDEN CLUB -> ENS', color: '#ff2a4b' },
      { text: 'JOY DE BOLLE CASE // TERROR PROBE', color: '#ffb000' },
      { text: 'MAYOR DELANOË PRESS BRIEFING // 30M AGO', color: '#00f0ff' },
      { text: 'EU PRIORITY ALERT // SECURITY GRID ARMED', color: '#33ff88' },
    ];
    this.ep4MediaTickers = ep4TickerSpecs.map((spec) =>
      this.add
        .text(0, 0, spec.text, {
          fontFamily: mono,
          fontSize: '11px',
          fontStyle: 'bold',
          color: spec.color,
          backgroundColor: 'rgba(6, 9, 16, 0.86)',
          padding: { x: 7, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(26)
        .setVisible(false),
    );

    this.ep4MayorBannerText = this.add
      .text(0, 0, 'HÔTEL DE VILLE // MAYOR JEAN DELANOË', {
        fontFamily: mono,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#00f0ff',
        backgroundColor: 'rgba(4, 12, 22, 0.88)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    this.ep4MayorCurfewText = this.add
      .text(0, 0, '10:00 PM CURFEW // MILITARY GARRISON IN CHARGE', {
        fontFamily: mono,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ff2a4b',
        backgroundColor: 'rgba(18, 4, 10, 0.86)',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    this.ep4MayorHotlineText = this.add
      .text(0, 0, 'NATIONAL SECURITY HOTLINE // ACTIVE', {
        fontFamily: mono,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffb000',
        backgroundColor: 'rgba(12, 10, 4, 0.84)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    // Episode 5: Seine Riverbed & ForeignLegion Rayner stage labels
    this.ep5RiverHeaderText = this.add
      .text(0, 0, 'SEINE EMBANKMENT // BITUITUS PENTHOUSE DESTROYED', {
        fontFamily: mono,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#38bdf8',
        backgroundColor: 'rgba(4, 10, 18, 0.86)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    const ep5IntelSpecs = [
      { text: 'BACKER: NANODIGITAL', color: '#00f0ff' },
      { text: 'WEAPON: PROJECT ATHENA (SUPER AI)', color: '#c084fc' },
      { text: 'TARGET: NOTRE DAME // 12:00 AM', color: '#ff2a4b' },
    ];
    this.ep5RiverIntelTags = ep5IntelSpecs.map((spec) =>
      this.add
        .text(0, 0, spec.text, {
          fontFamily: mono,
          fontSize: '10px',
          fontStyle: 'bold',
          color: spec.color,
          backgroundColor: 'rgba(6, 9, 16, 0.86)',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(26)
        .setVisible(false),
    );

    this.ep5RaynerHeaderText = this.add
      .text(0, 0, 'FOREIGNLEGION // ARMORED INTERCEPT', {
        fontFamily: mono,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ff2a4b',
        backgroundColor: 'rgba(16, 4, 8, 0.88)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    this.ep5RaynerConvoyText = this.add
      .text(0, 0, 'RAYNER // TWIN-OPTIC HEAVY OPERATOR', {
        fontFamily: mono,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#e2e8f0',
        backgroundColor: 'rgba(8, 12, 20, 0.86)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    this.ep5RaynerDestText = this.add
      .text(0, 0, 'SUMMONS: EIFFEL TOWER // 10:30 PM', {
        fontFamily: mono,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fbbf24',
        backgroundColor: 'rgba(12, 10, 4, 0.86)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    // Episode 7 Act I Finale Epilogue stage labels
    this.ep7AftermathHeaderText = this.add
      .text(0, 0, 'SEINE DOCKS // NOTRE DAME BURNING', {
        fontFamily: mono,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ff5a1f',
        backgroundColor: 'rgba(14, 6, 8, 0.88)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    this.ep7CodecDeadText = this.add
      .text(0, 0, 'CODEC 140.85 // NO CARRIER — FLIGHT 409 LOST', {
        fontFamily: mono,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ff2a4b',
        backgroundColor: 'rgba(16, 4, 10, 0.88)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    this.ep7HadesHeaderText = this.add
      .text(0, 0, 'ENCRYPTED OVERRIDE // HADES', {
        fontFamily: mono,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ff2a4b',
        backgroundColor: 'rgba(12, 4, 14, 0.9)',
        padding: { x: 12, y: 5 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    this.ep7HadesDestText = this.add
      .text(0, 0, 'HADES [ONLINE] // DESTINATION: BAYSTATE CITY', {
        fontFamily: mono,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#00f0ff',
        backgroundColor: 'rgba(4, 12, 22, 0.88)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    // Stage 6 / Ep. 3 Outro: Kojima-style Title Card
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
    // Keep visual centerpiece safely between top cinematic HUD and bottom DialogueBox on desktop & iPad
    const topPad = Math.min(92, Math.round(h * 0.14));
    const botPad = Math.min(218, Math.round(h * 0.3));
    const usableH = Math.max(180, h - topPad - botPad);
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

    if (this.ep3DgsiLabels.length >= 4) {
      const spreadX = Math.min(200, w * 0.24);
      this.ep3DgsiLabels[0].setPosition(cx - spreadX, cy - 72);
      this.ep3DgsiLabels[1].setPosition(cx + spreadX * 0.65, cy - 76);
      this.ep3DgsiLabels[2].setPosition(cx + spreadX * 0.2, cy - 6);
      this.ep3DgsiLabels[3].setPosition(cx + spreadX * 0.78, cy + 56);
    }

    this.ep3MariaHeaderText.setPosition(cx, cy - 78);
    this.ep3AthenaTagText.setPosition(cx, cy + 68);
    this.ep3TransferBadgeText.setPosition(cx, cy);

    this.ep4MediaHeaderText.setPosition(cx, cy - 92);
    if (this.ep4MediaTickers.length >= 4) {
      const spreadX = Math.min(185, w * 0.23);
      this.ep4MediaTickers[0].setPosition(cx - spreadX, cy - 28);
      this.ep4MediaTickers[1].setPosition(cx + spreadX, cy - 28);
      this.ep4MediaTickers[2].setPosition(cx - spreadX, cy + 44);
      this.ep4MediaTickers[3].setPosition(cx + spreadX, cy + 44);
    }
    this.ep4MayorBannerText.setPosition(cx, cy - 92);
    this.ep4MayorCurfewText.setPosition(cx, cy + 62);
    this.ep4MayorHotlineText.setPosition(cx, cy + 92);

    this.ep5RiverHeaderText.setPosition(cx, cy - 92);
    if (this.ep5RiverIntelTags.length >= 3) {
      const spreadX = Math.min(205, w * 0.27);
      this.ep5RiverIntelTags[0].setPosition(cx - spreadX, cy + 78);
      this.ep5RiverIntelTags[1].setPosition(cx, cy + 78);
      this.ep5RiverIntelTags[2].setPosition(cx + spreadX, cy + 78);
    }
    this.ep5RaynerHeaderText.setPosition(cx, cy - 94);
    this.ep5RaynerConvoyText.setPosition(cx, cy + 56);
    this.ep5RaynerDestText.setPosition(cx, cy + 88);

    this.ep7AftermathHeaderText.setPosition(cx, cy - 92);
    this.ep7CodecDeadText.setPosition(cx, cy + 78);
    this.ep7HadesHeaderText.setPosition(cx, cy - 92);
    this.ep7HadesDestText.setPosition(cx, cy + 78);

    this.titleKickerText.setPosition(cx, cy - 56);
    this.titleMainText.setFontSize(w < 680 ? '24px' : '38px');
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

  private applyBeat(
    beat:
      | CinematicBeat
      | MitchDiscoveryBeat
      | StateOfEmergencyBeat
      | RiverbedEpilogueBeat
      | Act1FinaleBeat,
  ): void {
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

    if (
      beat.stage === 'ep3_title_outro' ||
      beat.stage === 'ep4_title_card' ||
      beat.stage === 'ep5_title_outro' ||
      beat.stage === 'ep7_act1_end_card'
    ) {
      this.titleKickerText.setText(beat.hud.kicker);
      this.titleMainText.setText(beat.hud.title);
      this.titleSubText.setText(beat.hud.subtitle);
    } else if (beat.stage === 'title_card') {
      this.titleKickerText.setText('ACT I // EPISODE 01');
      this.titleMainText.setText('THE GRIZZLY GROTTO');
      this.titleSubText.setText('PARIS, 2083 — TUESDAY, 6:21 PM');
    }

    if ('musicMode' in beat && beat.musicMode) {
      eventBus.emit('audio:mode', { mode: beat.musicMode });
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
      skipLabel:
        this.cinematicId === 'ep3_mitch_discovery' ||
        this.cinematicId === 'ep5_riverbed_rayner' ||
        this.cinematicId === 'ep7_act1_finale'
          ? '[TAB] SKIP CUTSCENE ▶▶'
          : '[TAB] SKIP INTRO ▶▶',
    });

    this.syncStageLabelVisibility();
  }

  private syncStageLabelVisibility(): void {
    const isCh1 = this.cinematicId === 'ch1_intro';
    const isEp3 = this.cinematicId === 'ep3_mitch_discovery';
    const isEp4 = this.cinematicId === 'ep4_state_of_emergency';
    const isEp5 = this.cinematicId === 'ep5_riverbed_rayner';
    const isEp7 = this.cinematicId === 'ep7_act1_finale';

    const showMap = isCh1 && this.currentStage === 'era_optimism_decline';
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

    const showCorp = isCh1 && this.currentStage === 'era_incursion_stagnation';
    const isStagnation = this.currentCue === 'stagnation';
    this.corpLabels.forEach((lbl, idx) => {
      if (!showCorp) {
        lbl.setVisible(false);
        return;
      }
      lbl.setVisible(idx < 3 ? isStagnation : true);
    });

    const showHalo = isCh1 && this.currentStage === 'halo_jump';
    this.haloAltimeterText.setVisible(showHalo);
    this.haloStatusText.setVisible(showHalo);

    const showMemory = isCh1 && this.currentStage === 'memory_mitch';
    this.memoryHeaderText.setVisible(showMemory);
    this.memoryDossierTexts.forEach((lbl) =>
      lbl.setVisible(showMemory && this.currentCue === 'dossier'),
    );

    const showEp3Dgsi = isEp3 && this.currentStage === 'mitch_dgsi_mystery';
    this.ep3DgsiLabels.forEach((lbl) => lbl.setVisible(showEp3Dgsi));

    const showEp3Maria = isEp3 && this.currentStage === 'mitch_maria_confession';
    this.ep3MariaHeaderText.setVisible(showEp3Maria);
    this.ep3AthenaTagText.setVisible(showEp3Maria);
    this.ep3TransferBadgeText.setVisible(showEp3Maria && this.currentCue === 'transfer');

    const showEp4Media = isEp4 && this.currentStage === 'ep4_media_barrage';
    this.ep4MediaHeaderText.setVisible(showEp4Media);
    this.ep4MediaTickers.forEach((lbl) => lbl.setVisible(showEp4Media));

    const showEp4Mayor = isEp4 && this.currentStage === 'ep4_mayor_broadcast';
    this.ep4MayorBannerText.setVisible(showEp4Mayor);
    this.ep4MayorCurfewText.setVisible(showEp4Mayor);
    this.ep4MayorHotlineText.setVisible(showEp4Mayor);

    const showEp5River = isEp5 && this.currentStage === 'ep5_riverbed_recap';
    this.ep5RiverHeaderText.setVisible(showEp5River);
    this.ep5RiverIntelTags.forEach((lbl) => lbl.setVisible(showEp5River));

    const showEp5Rayner = isEp5 && this.currentStage === 'ep5_foreignlegion_rayner';
    this.ep5RaynerHeaderText.setVisible(showEp5Rayner);
    this.ep5RaynerConvoyText.setVisible(showEp5Rayner);
    this.ep5RaynerDestText.setVisible(showEp5Rayner);

    const showEp7Aftermath = isEp7 && this.currentStage === 'ep7_paris_aftermath';
    this.ep7AftermathHeaderText.setVisible(showEp7Aftermath);
    this.ep7CodecDeadText.setVisible(showEp7Aftermath);

    const showEp7Hades = isEp7 && this.currentStage === 'ep7_hades_contact';
    this.ep7HadesHeaderText.setVisible(showEp7Hades);
    this.ep7HadesDestText.setVisible(showEp7Hades);

    const showTitle =
      (isCh1 && this.currentStage === 'title_card') ||
      (isEp3 && this.currentStage === 'ep3_title_outro') ||
      (isEp4 && this.currentStage === 'ep4_title_card') ||
      (isEp5 && this.currentStage === 'ep5_title_outro') ||
      (isEp7 && this.currentStage === 'ep7_act1_end_card');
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
      case 'mitch_dgsi_mystery':
        this.renderMitchDgsiMystery(dt);
        break;
      case 'mitch_maria_confession':
        this.renderMitchMariaConfession(dt);
        break;
      case 'ep4_media_barrage':
        this.renderEp4MediaBarrage(dt);
        break;
      case 'ep4_mayor_broadcast':
        this.renderEp4MayorBroadcast(dt);
        break;
      case 'ep5_riverbed_recap':
        this.renderEp5RiverbedRecap(dt);
        break;
      case 'ep5_foreignlegion_rayner':
        this.renderEp5ForeignLegionRayner(dt);
        break;
      case 'ep7_paris_aftermath':
        this.renderEp7ParisAftermath(dt);
        break;
      case 'ep7_hades_contact':
        this.renderEp7HadesContact();
        break;
      case 'title_card':
      case 'ep3_title_outro':
      case 'ep4_title_card':
      case 'ep5_title_outro':
      case 'ep7_act1_end_card':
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

  private renderMitchDgsiMystery(dt: number): void {
    const { cx, cy, w, h } = this.getStageCenter();
    const spreadX = Math.min(200, w * 0.24);

    // Rain-drenched neon-pink back alley behind OXXO
    this.stageGfx.fillStyle(0x07060e, 0.96);
    this.stageGfx.fillRect(0, 0, w, h);

    // Alley brick wall & wet puddle reflections on left
    const wallX = cx - spreadX - 110;
    const wallY = cy - 98;
    const wallW = 220;
    const wallH = 195;
    this.stageGfx.fillStyle(0x130b1c, 0.95);
    this.stageGfx.fillRect(wallX, wallY, wallW, wallH);
    this.stageGfx.lineStyle(2, 0xff4fd8, 0.55);
    this.stageGfx.strokeRect(wallX, wallY, wallW, wallH);

    // Neon-pink OXXO alley spill light
    const neonPulse = 0.22 + 0.14 * Math.sin(this.totalTime * 4.5);
    this.stageGfx.fillStyle(0xff4fd8, neonPulse);
    this.stageGfx.fillCircle(cx - spreadX, cy - 34, 72);
    this.stageGfx.fillStyle(0xff4fd8, neonPulse * 0.55);
    this.stageGfx.fillEllipse(cx - spreadX, cy + 78, 180, 32);

    // Dumpster silhouette & standing silhouettes (Mitch & Pliskin)
    this.stageGfx.fillStyle(0x1c2536, 0.95);
    this.stageGfx.fillRect(wallX + 22, cy + 16, 68, 42);
    this.stageGfx.lineStyle(1, 0x475569, 0.7);
    this.stageGfx.strokeRect(wallX + 22, cy + 16, 68, 42);

    this.stageGfx.fillStyle(0x94a3b8, 0.85);
    this.stageGfx.fillCircle(cx - spreadX + 18, cy + 32, 9);
    this.stageGfx.fillStyle(0x00f0ff, 0.85);
    this.stageGfx.fillCircle(cx - spreadX + 52, cy + 36, 9);

    // DGSI Intelligence Network Graph Overlay on right
    const panelX = cx - 10;
    const panelY = cy - 98;
    const panelW = Math.min(340, w * 0.44);
    const panelH = 195;
    this.stageGfx.fillStyle(0x060d18, 0.88);
    this.stageGfx.fillRect(panelX, panelY, panelW, panelH);
    this.stageGfx.lineStyle(1.5, 0x00f0ff, 0.55);
    this.stageGfx.strokeRect(panelX, panelY, panelW, panelH);

    const ensNode = { x: cx + spreadX * 0.2, y: cy - 6 };
    const protNode = { x: cx + spreadX * 0.78, y: cy + 56 };
    const subNodes = [
      { x: panelX + 42, y: cy - 42 },
      { x: panelX + 54, y: cy + 54 },
      { x: panelX + panelW - 56, y: cy - 38 },
    ];

    this.overlayGfx.lineStyle(1.5, 0xff2a4b, 0.7);
    for (const sn of subNodes) {
      this.overlayGfx.lineBetween(ensNode.x, ensNode.y, sn.x, sn.y);
      this.overlayGfx.fillStyle(0xff2a4b, 0.75);
      this.overlayGfx.fillCircle(sn.x, sn.y, 4);
    }

    const linkPulse = 0.45 + 0.5 * Math.abs(Math.sin(this.totalTime * 3.5));
    this.overlayGfx.lineStyle(2, 0xffb000, linkPulse);
    this.overlayGfx.lineBetween(ensNode.x, ensNode.y, protNode.x, protNode.y);

    this.overlayGfx.fillStyle(0xff2a4b, 0.9);
    this.overlayGfx.fillCircle(ensNode.x, ensNode.y, 8);
    this.overlayGfx.lineStyle(2, 0xffb000, 0.9);
    this.overlayGfx.strokeCircle(protNode.x, protNode.y, 10 + linkPulse * 10);

    // Rain streaks
    this.overlayGfx.lineStyle(1, 0xa8d8ff, 0.28);
    for (const r of this.rainDrops) {
      r.y += r.speed * dt;
      r.x -= r.speed * 0.18 * dt;
      if (r.y > h) {
        r.y = -24;
        r.x = Math.random() * (w + 180);
      }
      this.overlayGfx.lineBetween(r.x, r.y, r.x - 4, r.y + r.len);
    }
  }

  private renderMitchMariaConfession(dt: number): void {
    const { cx, cy, w, h } = this.getStageCenter();
    const isTransfer = this.currentCue === 'transfer';

    // Subway platform memory backdrop
    this.stageGfx.fillStyle(0x050710, 0.96);
    this.stageGfx.fillRect(0, 0, w, h);

    // Subway tunnel arches / platform pillars
    this.stageGfx.lineStyle(1.5, 0x334155, 0.45);
    for (let i = -2; i <= 2; i++) {
      const px = cx + i * 130;
      this.stageGfx.strokeRect(px - 14, cy - 108, 28, 176);
    }

    // Platform edge warning strip
    this.stageGfx.fillStyle(0x0d1524, 0.95);
    this.stageGfx.fillRect(0, cy + 44, w, 32);
    this.stageGfx.fillStyle(0xffb000, 0.55);
    this.stageGfx.fillRect(0, cy + 42, w, 4);

    // Receding subway tracks into tunnel vanishing point
    const vpX = cx;
    const vpY = cy - 26;
    this.stageGfx.lineStyle(2, 0x475569, 0.75);
    this.stageGfx.lineBetween(vpX - 28, vpY, cx - 260, cy + 42);
    this.stageGfx.lineBetween(vpX + 28, vpY, cx + 260, cy + 42);

    // Ties across rails
    this.stageGfx.lineStyle(1, 0x334155, 0.65);
    for (let t = 0; t < 7; t++) {
      const ratio = ((t / 7 + (this.totalTime * 0.45) % (1 / 7)) % 1);
      const yPos = vpY + ratio * (cy + 40 - vpY);
      const halfSpan = 28 + ratio * 230;
      this.stageGfx.lineBetween(vpX - halfSpan, yPos, vpX + halfSpan, yPos);
    }

    // Oncoming train dual headlight beams sweeping forward
    const beamPulse = 0.55 + 0.45 * Math.sin(this.totalTime * 3.1);
    const beamSpread = 95 + Math.sin(this.totalTime * 1.4) * 14;
    this.overlayGfx.fillStyle(0xe2e8f0, 0.14 * beamPulse);
    this.overlayGfx.fillTriangle(vpX - 18, vpY, cx - beamSpread, cy + 56, cx - 10, cy + 56);
    this.overlayGfx.fillTriangle(vpX + 18, vpY, cx + 10, cy + 56, cx + beamSpread, cy + 56);
    this.overlayGfx.fillStyle(0xffffff, 0.85 * beamPulse);
    this.overlayGfx.fillCircle(vpX - 18, vpY, 6 + beamPulse * 3);
    this.overlayGfx.fillCircle(vpX + 18, vpY, 6 + beamPulse * 3);

    // Melancholic violet memory halo
    this.overlayGfx.lineStyle(1.5, 0xc84bff, 0.35);
    this.overlayGfx.strokeCircle(cx, cy - 12, 74 + Math.sin(this.totalTime * 2) * 8);

    // Rain streaks
    this.overlayGfx.lineStyle(1, 0xa8d8ff, 0.22);
    for (const r of this.rainDrops) {
      r.y += r.speed * dt;
      r.x -= r.speed * 0.18 * dt;
      if (r.y > h) {
        r.y = -24;
        r.x = Math.random() * (w + 180);
      }
      this.overlayGfx.lineBetween(r.x, r.y, r.x - 4, r.y + r.len);
    }

    // +€2,000 Credits confirmation pulse during Beat 3
    if (isTransfer) {
      const pulseR = 46 + ((this.stageTime * 90) % 72);
      const ringAlpha = Math.max(0.15, 0.9 - (pulseR - 46) / 80);
      this.overlayGfx.lineStyle(2.5, 0x33ff88, ringAlpha);
      this.overlayGfx.strokeCircle(cx, cy, pulseR);
      this.overlayGfx.lineStyle(2, 0x33ff88, 0.85);
      this.overlayGfx.strokeRect(cx - 170, cy - 26, 340, 52);
    }
  }

  private renderEp4MediaBarrage(dt: number): void {
    const { cx, cy, w, h } = this.getStageCenter();
    const spreadX = Math.min(185, w * 0.23);

    this.stageGfx.fillStyle(0x05070e, 0.96);
    this.stageGfx.fillRect(0, 0, w, h);

    // Subtle rain streaks against the taxi windshield
    this.stageGfx.lineStyle(1, 0x7dd3fc, 0.2);
    for (const r of this.rainDrops) {
      r.y += r.speed * dt;
      r.x -= r.speed * 0.16 * dt;
      if (r.y > h) {
        r.y = -24;
        r.x = Math.random() * (w + 180);
      }
      this.stageGfx.lineBetween(r.x, r.y, r.x - 4, r.y + r.len);
    }

    // Four flickering breaking-news hologram windows
    const winW = Math.min(280, w * 0.34);
    const winH = 56;
    const windows = [
      { x: cx - spreadX, y: cy - 28, color: 0xff2a4b, phase: 0.4 },
      { x: cx + spreadX, y: cy - 28, color: 0xffb000, phase: 1.7 },
      { x: cx - spreadX, y: cy + 44, color: 0x00f0ff, phase: 2.9 },
      { x: cx + spreadX, y: cy + 44, color: 0x33ff88, phase: 4.1 },
    ];

    for (const win of windows) {
      const flicker = Math.sin(this.totalTime * 15 + win.phase) > -0.78;
      const borderAlpha = flicker ? 0.85 : 0.28;
      this.stageGfx.fillStyle(0x08101c, flicker ? 0.88 : 0.55);
      this.stageGfx.fillRect(win.x - winW * 0.5, win.y - winH * 0.5, winW, winH);
      this.stageGfx.lineStyle(1.5, win.color, borderAlpha);
      this.stageGfx.strokeRect(win.x - winW * 0.5, win.y - winH * 0.5, winW, winH);

      // Animated live-feed waveform bar inside each window
      const pulseW = (winW - 24) * (0.4 + 0.55 * Math.abs(Math.sin(this.totalTime * 3.4 + win.phase)));
      this.overlayGfx.fillStyle(win.color, 0.32);
      this.overlayGfx.fillRect(win.x - winW * 0.5 + 12, win.y + winH * 0.5 - 10, pulseW, 3);
    }

    // Center alert pulse connecting the feeds
    const pingR = 16 + ((this.totalTime * 48) % 38);
    this.overlayGfx.lineStyle(1.5, 0xff2a4b, Math.max(0.1, 0.8 - pingR / 56));
    this.overlayGfx.strokeCircle(cx, cy + 8, pingR);
  }

  private renderEp4MayorBroadcast(dt: number): void {
    const { cx, cy, w, h } = this.getStageCenter();
    const isDrop = this.currentCue === 'checkpoint_drop';

    this.stageGfx.fillStyle(0x040812, 0.96);
    this.stageGfx.fillRect(0, 0, w, h);

    // Sweeping 10:00 PM CURFEW ring
    const sweepR = 68 + ((this.totalTime * 52) % 86);
    const sweepAlpha = Math.max(0.08, 0.72 - (sweepR - 68) / 100);
    this.overlayGfx.lineStyle(2, 0xff2a4b, sweepAlpha);
    this.overlayGfx.strokeCircle(cx, cy - 12, sweepR);

    // EU 12-star crest ring behind Mayor Delanoe's holographic podium
    const crestR = 54;
    this.stageGfx.lineStyle(1.5, 0x00f0ff, 0.35);
    this.stageGfx.strokeCircle(cx, cy - 16, crestR);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + this.totalTime * 0.25;
      const sx = cx + Math.cos(ang) * crestR;
      const sy = cy - 16 + Math.sin(ang) * crestR;
      this.overlayGfx.fillStyle(0xffb000, 0.85);
      this.overlayGfx.fillCircle(sx, sy, 2.5);
    }

    // Mayor Delanoe holographic podium & figure silhouette
    const flicker = 0.75 + 0.2 * Math.sin(this.totalTime * 22);
    this.stageGfx.fillStyle(0x00f0ff, 0.16 * flicker);
    this.stageGfx.fillTriangle(cx - 58, cy + 44, cx + 58, cy + 44, cx, cy - 68);
    // Podium
    this.stageGfx.fillStyle(0x0b1f38, 0.95);
    this.stageGfx.fillRect(cx - 26, cy + 6, 52, 36);
    this.stageGfx.lineStyle(1.5, 0x00f0ff, 0.85);
    this.stageGfx.strokeRect(cx - 26, cy + 6, 52, 36);
    // Torso & Head silhouette
    this.stageGfx.fillStyle(0x38bdf8, 0.78 * flicker);
    this.stageGfx.fillRect(cx - 14, cy - 22, 28, 28);
    this.stageGfx.fillCircle(cx, cy - 34, 10);

    // Rain streaks (stronger on checkpoint drop-off)
    this.overlayGfx.lineStyle(1, 0xa8d8ff, isDrop ? 0.3 : 0.16);
    for (const r of this.rainDrops) {
      r.y += r.speed * dt;
      r.x -= r.speed * 0.18 * dt;
      if (r.y > h) {
        r.y = -24;
        r.x = Math.random() * (w + 180);
      }
      this.overlayGfx.lineBetween(r.x, r.y, r.x - 4, r.y + r.len);
    }

    if (isDrop) {
      // Flashing EU Garrison checkpoint barricade lights along bottom edge
      const flash = Math.sin(this.totalTime * 8) > 0;
      this.overlayGfx.fillStyle(flash ? 0xff2a4b : 0x00f0ff, 0.75);
      this.overlayGfx.fillCircle(cx - 130, cy + 28, 6);
      this.overlayGfx.fillStyle(flash ? 0x00f0ff : 0xff2a4b, 0.75);
      this.overlayGfx.fillCircle(cx + 130, cy + 28, 6);
    }
  }

  private renderEp5RiverbedRecap(dt: number): void {
    const { cx, cy, w, h } = this.getStageCenter();

    this.stageGfx.fillStyle(0x040710, 0.96);
    this.stageGfx.fillRect(0, 0, w, h);

    // Dark Seine River band across upper center with burning penthouse smoke glow on far shore
    const riverTop = cy - 68;
    const riverH = 82;
    this.stageGfx.fillStyle(0x071a2d, 0.92);
    this.stageGfx.fillRect(0, riverTop, w, riverH);
    this.stageGfx.lineStyle(1.5, 0x38bdf8, 0.32);
    for (let i = 0; i < 8; i++) {
      const y = riverTop + 10 + i * 10;
      const offset = Math.sin(this.totalTime * 2 + i) * 18;
      this.stageGfx.lineBetween(cx - 240 + offset, y, cx + 240 + offset, y);
    }

    // Burning penthouse window silhouette across the Seine
    const firePulse = 0.45 + 0.25 * Math.sin(this.totalTime * 7.5);
    this.overlayGfx.fillStyle(0xff5a1f, firePulse * 0.45);
    this.overlayGfx.fillCircle(cx + 150, riverTop - 8, 36 + firePulse * 12);
    this.overlayGfx.fillStyle(0xfbbf24, firePulse * 0.7);
    this.overlayGfx.fillRect(cx + 132, riverTop - 16, 36, 14);
    // Fiery reflection stretching down into river water
    this.overlayGfx.fillStyle(0xff5a1f, firePulse * 0.28);
    this.overlayGfx.fillRect(cx + 130, riverTop + 2, 40, 52);

    // Muddy Combat Zone riverbank embankment & four soaked silhouettes
    this.stageGfx.fillStyle(0x11151d, 0.98);
    this.stageGfx.fillRect(0, riverTop + riverH, w, h - (riverTop + riverH));
    this.stageGfx.lineStyle(2, 0x334155, 0.85);
    this.stageGfx.lineBetween(0, riverTop + riverH, w, riverTop + riverH);

    const crewCols = [0x00f0ff, 0x33ff88, 0xc084fc, 0xfbbf24];
    crewCols.forEach((col, i) => {
      const px = cx - 96 + i * 64;
      const py = riverTop + riverH + 28;
      this.overlayGfx.fillStyle(0x1e293b, 0.95);
      this.overlayGfx.fillCircle(px, py, 10);
      this.overlayGfx.lineStyle(1.5, col, 0.85);
      this.overlayGfx.strokeCircle(px, py, 14);
    });

    // Heavy downpour rain streaks
    this.overlayGfx.lineStyle(1, 0xa8d8ff, 0.34);
    for (const r of this.rainDrops) {
      r.y += r.speed * 1.15 * dt;
      r.x -= r.speed * 0.2 * dt;
      if (r.y > h) {
        r.y = -24;
        r.x = Math.random() * (w + 180);
      }
      this.overlayGfx.lineBetween(r.x, r.y, r.x - 5, r.y + r.len);
    }
  }

  private renderEp5ForeignLegionRayner(dt: number): void {
    const { cx, cy, w, h } = this.getStageCenter();

    this.stageGfx.fillStyle(0x03050a, 0.98);
    this.stageGfx.fillRect(0, 0, w, h);

    // Three Matte-Black Armored FOREIGNLEGION SUVs lined up along the muddy embankment
    const suvXs = [cx - 195, cx, cx + 195];
    suvXs.forEach((sx, idx) => {
      const sy = cy - 16 + (idx === 1 ? 8 : 0);
      // Sweeping floodlight cones projecting downward
      this.overlayGfx.fillStyle(0xe2e8f0, idx === 1 ? 0.16 : 0.11);
      this.overlayGfx.fillTriangle(sx - 30, sy + 14, sx - 85, sy + 115, sx + 12, sy + 115);
      this.overlayGfx.fillTriangle(sx + 30, sy + 14, sx - 12, sy + 115, sx + 85, sy + 115);

      // Matte-black armored hull
      this.stageGfx.fillStyle(0x0b0f18, 1);
      this.stageGfx.fillRect(sx - 56, sy - 22, 112, 38);
      this.stageGfx.lineStyle(1.5, 0x475569, 0.9);
      this.stageGfx.strokeRect(sx - 56, sy - 22, 112, 38);
      // Bright twin LED headlights
      this.overlayGfx.fillStyle(0xf8fafc, 0.95);
      this.overlayGfx.fillRect(sx - 44, sy + 8, 16, 5);
      this.overlayGfx.fillRect(sx + 28, sy + 8, 16, 5);
    });

    // Center towering 6'5" silhouette of Rayner stepping out of the lead SUV
    const rx = cx;
    const ry = cy + 6;
    this.stageGfx.fillStyle(0x0f172a, 0.98);
    this.stageGfx.fillRect(rx - 22, ry - 10, 44, 54); // Broad armored shoulders
    this.stageGfx.fillCircle(rx, ry - 22, 15);
    this.stageGfx.lineStyle(1.5, 0x64748b, 0.9);
    this.stageGfx.strokeRect(rx - 22, ry - 10, 44, 54);

    // Shifting twin red cybernetic skull-cameras!
    const lensShift = Math.sin(this.totalTime * 5.2) * 2.2;
    const lensGlow = 0.72 + 0.28 * Math.sin(this.totalTime * 9.5);
    this.overlayGfx.fillStyle(0xff1e3c, lensGlow);
    this.overlayGfx.fillCircle(rx - 6 + lensShift, ry - 24, 3.6);
    this.overlayGfx.fillCircle(rx + 6 + lensShift * 0.7, ry - 24, 2.8);
    this.overlayGfx.lineStyle(1.2, 0xff2a4b, 0.55);
    this.overlayGfx.strokeCircle(rx - 6 + lensShift, ry - 24, 7 + Math.abs(lensShift));

    // Rain streaks caught in the SUV floodlights
    this.overlayGfx.lineStyle(1, 0xcbd5e1, 0.28);
    for (const r of this.rainDrops) {
      r.y += r.speed * dt;
      r.x -= r.speed * 0.16 * dt;
      if (r.y > h) {
        r.y = -24;
        r.x = Math.random() * (w + 180);
      }
      this.overlayGfx.lineBetween(r.x, r.y, r.x - 4, r.y + r.len);
    }
  }

  private renderEp7ParisAftermath(dt: number): void {
    const { cx, cy, w, h } = this.getStageCenter();
    this.stageGfx.fillStyle(0x04060d, 0.98);
    this.stageGfx.fillRect(0, 0, w, h);

    // Distant burning twin towers of Cathédrale Notre-Dame across the dark Seine
    const ndX = cx;
    const ndBaseY = cy + 16;
    const fire = 0.55 + 0.35 * Math.sin(this.totalTime * 6.4);
    this.overlayGfx.fillStyle(0xff5a1f, fire * 0.25);
    this.overlayGfx.fillCircle(ndX, ndBaseY - 36, 76 + fire * 18);
    this.stageGfx.fillStyle(0x110c1c, 0.98);
    this.stageGfx.fillRect(ndX - 58, ndBaseY - 82, 34, 82); // West tower
    this.stageGfx.fillRect(ndX + 24, ndBaseY - 82, 34, 82); // East tower
    this.stageGfx.fillRect(ndX - 24, ndBaseY - 56, 48, 56); // Shattered rose center
    this.stageGfx.lineStyle(1.5, 0xff5a1f, 0.72);
    this.stageGfx.strokeRect(ndX - 58, ndBaseY - 82, 34, 82);
    this.stageGfx.strokeRect(ndX + 24, ndBaseY - 82, 34, 82);

    // Dark Seine reflection band
    this.stageGfx.fillStyle(0x071426, 0.92);
    this.stageGfx.fillRect(0, ndBaseY, w, 46);
    this.overlayGfx.fillStyle(0xff5a1f, fire * 0.22);
    this.overlayGfx.fillRect(ndX - 56, ndBaseY + 2, 112, 38);

    // Flatlining dead Codec 140.85 waveform box
    const wfW = Math.min(440, w * 0.62);
    const wfX = cx - wfW * 0.5;
    const wfY = cy + 44;
    this.overlayGfx.lineStyle(2, 0xff2a4b, 0.75);
    this.overlayGfx.beginPath();
    this.overlayGfx.moveTo(wfX, wfY);
    for (let x = 0; x <= wfW; x += 14) {
      const staticNoise = (Math.sin(this.totalTime * 42 + x * 0.7) * 2.5);
      this.overlayGfx.lineTo(wfX + x, wfY + staticNoise);
    }
    this.overlayGfx.strokePath();

    // Heavy Parisian storm rain
    this.overlayGfx.lineStyle(1, 0xa8d8ff, 0.3);
    for (const r of this.rainDrops) {
      r.y += r.speed * dt;
      r.x -= r.speed * 0.18 * dt;
      if (r.y > h) {
        r.y = -24;
        r.x = Math.random() * (w + 180);
      }
      this.overlayGfx.lineBetween(r.x, r.y, r.x - 4, r.y + r.len);
    }
  }

  private renderEp7HadesContact(): void {
    const { cx, cy, w, h } = this.getStageCenter();
    this.stageGfx.fillStyle(0x040309, 0.99);
    this.stageGfx.fillRect(0, 0, w, h);

    // Crimson & cobalt dual-rim encrypted signal rings (matching hades_anon silhouette aesthetic)
    for (let i = 0; i < 4; i++) {
      const r = 34 + ((this.totalTime * 54 + i * 42) % 150);
      const alpha = Math.max(0.05, 0.62 - r / 240);
      this.stageGfx.lineStyle(1.8, i % 2 === 0 ? 0xff2a4b : 0x38bdf8, alpha);
      this.stageGfx.strokeCircle(cx, cy - 6, r);
    }

    // Seven bouncing satellite relay nodes routing across the Atlantic to Baystate City
    const relayW = Math.min(540, w * 0.72);
    const leftX = cx - relayW * 0.5;
    const pts = [
      { x: leftX + relayW * 0.08, y: cy + 20 },
      { x: leftX + relayW * 0.24, y: cy - 42 },
      { x: leftX + relayW * 0.42, y: cy + 12 },
      { x: leftX + relayW * 0.58, y: cy - 48 },
      { x: leftX + relayW * 0.75, y: cy + 8 },
      { x: leftX + relayW * 0.92, y: cy - 26 },
    ];
    this.overlayGfx.lineStyle(1.5, 0x00f0ff, 0.55);
    for (let i = 0; i < pts.length - 1; i++) {
      this.overlayGfx.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
    }
    const activeIdx = Math.floor(this.totalTime * 4) % pts.length;
    pts.forEach((pt, idx) => {
      const active = idx === activeIdx;
      this.overlayGfx.fillStyle(active ? 0xff2a4b : 0x00f0ff, active ? 0.95 : 0.65);
      this.overlayGfx.fillCircle(pt.x, pt.y, active ? 6 : 3.5);
    });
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

  private grantMitchTransfer(): void {
    const services = getAppServices();
    if (!services.state.getFlag('oxxo.mitchTransferGranted')) {
      services.state.setFlag('oxxo.mitchTransferGranted', true);
      services.state.addCredits(2000);
      services.state.unlockLore('maria_mitch_wife');
      eventBus.emit('toast:show', {
        text: '+€2,000 EUROCREDITS TRANSFERRED BY MITCH',
        color: '#33ff88',
      });
    }
  }

  private skipCinematic(): void {
    this.finishCinematic();
  }

  private finishCinematic(): void {
    if (this.finished) return;
    this.finished = true;

    const services = getAppServices();

    if (this.cinematicId === 'ep3_mitch_discovery') {
      this.grantMitchTransfer();
      services.state.setFlag('oxxo.completed', true);
      services.state.setFlag('oxxo.pendingVictoryModal', true);
      services.state.markLevelCompleted('act1_oxxo');
      services.saveManager.save(services.state.serialize());

      services.dialogue.clear();
      eventBus.emit('cinematic:hud', { visible: false });
      eventBus.emit('cutscene:active', { active: false });
      document.body.classList.remove('cinematic-mode');
      document.getElementById('cinematic-hud')?.classList.add('hidden');
      this.scene.start('LevelScene', { levelId: 'act1_oxxo', fromSave: true });
      return;
    }

    if (this.cinematicId === 'ep4_state_of_emergency') {
      services.state.addEvidence('ep4_state_of_emergency');
      services.saveManager.save(services.state.serialize());
      services.dialogue.clear();
      eventBus.emit('cinematic:hud', { visible: false });
      eventBus.emit('cutscene:active', { active: false });
      document.body.classList.remove('cinematic-mode');
      document.getElementById('cinematic-hud')?.classList.add('hidden');
      this.scene.start('LevelScene', { levelId: this.nextLevelId, fromSave: false });
      return;
    }

    if (this.cinematicId === 'ep5_riverbed_rayner') {
      services.state.unlockLore('foreignlegion_rayner');
      services.state.setFlag('laPitt.completed', true);
      services.state.setFlag('laPitt.pendingVictoryModal', true);
      services.state.markLevelCompleted('act1_la_pitt');
      services.saveManager.save(services.state.serialize());

      services.dialogue.clear();
      eventBus.emit('cinematic:hud', { visible: false });
      eventBus.emit('cutscene:active', { active: false });
      document.body.classList.remove('cinematic-mode');
      document.getElementById('cinematic-hud')?.classList.add('hidden');
      this.scene.start('LevelScene', { levelId: 'act1_la_pitt', fromSave: true });
      return;
    }

    if (this.cinematicId === 'ep7_act1_finale') {
      services.state.addEvidence('ep7_hades_lifeline');
      services.state.setFlag('notreDame.completed', true);
      services.state.setFlag('notreDame.pendingVictoryModal', true);
      services.state.markLevelCompleted('act1_notre_dame');
      services.saveManager.save(services.state.serialize());

      services.dialogue.clear();
      eventBus.emit('cinematic:hud', { visible: false });
      eventBus.emit('cutscene:active', { active: false });
      document.body.classList.remove('cinematic-mode');
      document.getElementById('cinematic-hud')?.classList.add('hidden');
      this.scene.start('LevelScene', { levelId: 'act1_notre_dame', fromSave: true });
      return;
    }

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
