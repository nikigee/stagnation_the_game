import Phaser from 'phaser';
import type { InteractableRuntime, VictorySummaryData } from '@/core/Types';
import type {
  LevelController,
  LevelHostContext,
  PartySpawnConfig,
} from '@/levels/LevelRegistry';
import type { Enemy } from '@/entities/Enemy';
import { eventBus } from '@/core/EventBus';
import {
  buildAtlanticPortholeDialogue,
  buildHoustonHubDialogue,
  buildMarcusHubDialogue,
  buildMedGearLockerDialogue,
  buildRichHubDialogue,
  buildSilentCodecPropDialogue,
  buildSkyeHubDialogue,
  buildVtolCodecHotkeyDialogue,
  buildVtolDescentHuddleDialogue,
  buildVtolOpeningDialogue,
  type AtlanticCrossingCallbacks,
} from '@/data/dialogues/atlanticCrossingDialogues';
import {
  describeHoustonVtolRapport,
  describeMarcusVtolOutlook,
  describeSkyeVtolStatus,
  getAtlanticCrossingObjectiveText,
  hasTalkedToCompanion,
  type HoustonTopicId,
  type MarcusTopicId,
  type RichTopicId,
  type SkyeTopicId,
} from './atlanticCrossingRules';
import { ATLANTIC_CROSSING_LEVEL_DEFINITION } from './atlanticCrossingMapData';

interface CloudStreak {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  alpha: number;
}

const CAST_POSITIONS = {
  skye: { x: 372, y: 248, angle: Math.PI * 0.42 },
  marcus: { x: 568, y: 470, angle: -Math.PI * 0.58 },
  houston: { x: 702, y: 248, angle: Math.PI * 0.55 },
  rich: { x: 998, y: 360, angle: 0 },
};

export class AtlanticCrossingController implements LevelController {
  private host: LevelHostContext;
  private callbacks: AtlanticCrossingCallbacks;

  private animTime = 0;
  private descentProgress = 0;
  private vtolFxGfx: Phaser.GameObjects.Graphics | null = null;
  private cabinOverlayGfx: Phaser.GameObjects.Graphics | null = null;
  private clouds: CloudStreak[] = [];
  private transientObjects: Phaser.GameObjects.GameObject[] = [];
  private tickHandler: ((_time: number, deltaMs: number) => void) | null = null;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.callbacks = {
      onMarcusTopicDone: (topic) => this.handleMarcusTopicDone(topic),
      onSetMarcusOutlook: (outlook) => this.handleSetMarcusOutlook(outlook),
      onReturnToMarcusHub: () => this.openMarcusHub(),

      onHoustonTopicDone: (topic) => this.handleHoustonTopicDone(topic),
      onSetHoustonRapport: (rapport) => this.handleSetHoustonRapport(rapport),
      onReturnToHoustonHub: () => this.openHoustonHub(),

      onSkyeTopicDone: (topic) => this.handleSkyeTopicDone(topic),
      onReturnToSkyeHub: () => this.openSkyeHub(),

      onRichTopicDone: (topic) => this.handleRichTopicDone(topic),
      onReturnToRichHub: () => this.openRichHub(),
      onBeginDescent: () => this.handleBeginDescent(),
      onCompleteEpisode: () => this.handleCompleteEpisode(),
    };

    this.initClouds();

    this.host.scene.events?.once?.(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupVisuals();
    });
  }

  private initClouds(): void {
    this.clouds = [];
    for (let i = 0; i < 38; i++) {
      // Place exterior cloud wisps strictly outside the VTOL cabin floor bands
      const north = i % 2 === 0;
      const y = north
        ? -40 + ((i * 37) % 192)
        : 562 + ((i * 41) % 196);
      this.clouds.push({
        x: -320 + ((i * 137) % 1940),
        y,
        w: 84 + ((i * 29) % 145),
        h: 10 + ((i * 13) % 16),
        speed: 145 + ((i * 31) % 150),
        alpha: 0.08 + ((i * 7) % 12) * 0.01,
      });
    }
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation(
      'act2_atlantic_crossing',
      ATLANTIC_CROSSING_LEVEL_DEFINITION.defaultZoneId,
    );
    state.setFlag('notreDame.mitchLost', true);

    if (state.getFlag('ep8.completed')) {
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      this.host.refreshHUD();
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
      return;
    }

    if (!fromSave && !state.getFlag('ep8.openingDone') && !dialogue.isOpen()) {
      state.setFlag('ep8.openingDone', true);
      state.snapshotCheckpoint();
      this.host.saveManager.save(state.serialize());
      dialogue.enqueue(buildVtolOpeningDialogue());
    }
  }

  onZoneEntered(zoneId: string): void {
    const { state, combat } = this.host;
    state.setCurrentLocation('act2_atlantic_crossing', zoneId);
    this.host.setTurret(null);
    this.host.clearEnemies();
    this.cleanupVisuals();

    this.descentProgress = state.getFlag('ep8.descending') ? 1 : 0;
    this.createVtolFxRenderers();
    this.syncCabinCast();

    this.host.setPhase(state.getFlag('ep8.completed') ? 'victory' : 'explore');
    eventBus.emit('audio:mode', {
      mode: state.getFlag('ep8.completed') ? 'victory' : 'vtol_crossing',
    });

    combat.clearTransient();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  onUpdate(dt: number, _zoneId: string): void {
    if (this.host.state.getFlag('ep8.descending') && this.descentProgress < 1) {
      this.descentProgress = Math.min(1, this.descentProgress + dt * 0.45);
    }

    // Subtle camp polish: crew turns slightly toward Pliskin when he walks close
    const player = this.host.getPlayer();
    const allies = this.host.getPartyAllies();
    const faceIfClose = (id: string, restAngle: number) => {
      const ally = allies.get(id);
      if (!ally) return;
      const d = Math.hypot(player.x - ally.x, player.y - ally.y);
      if (d < 135) {
        ally.setRotation(Math.atan2(player.y - ally.y, player.x - ally.x));
      } else {
        ally.setRotation(restAngle);
      }
    };
    faceIfClose('skye', CAST_POSITIONS.skye.angle);
    faceIfClose('marcus', CAST_POSITIONS.marcus.angle);
    faceIfClose('houston', CAST_POSITIONS.houston.angle);
    faceIfClose('npc_rich', CAST_POSITIONS.rich.angle);
  }

  onPlayerFire(_zoneId: string): boolean {
    // Peaceful VTOL camp episode — weapons holstered inside Air-Rich's cabin
    return true;
  }

  getObjectiveText(): string {
    return getAtlanticCrossingObjectiveText(this.host.state);
  }

  onCallCodec(): void {
    if (this.host.dialogue.isOpen() || this.host.cutscene.isActive()) return;
    this.host.dialogue.enqueue(buildVtolCodecHotkeyDialogue());
  }

  getInteractables(_zoneId: string): InteractableRuntime[] {
    const { state, dialogue } = this.host;
    if (this.host.getPhase() === 'cutscene') return [];

    if (state.getFlag('ep8.completed')) {
      return [
        {
          id: 'review_ep8_debrief',
          x: this.host.getPlayer().x,
          y: this.host.getPlayer().y,
          radius: 140,
          label: 'REVIEW EPISODE 8 DEBRIEF',
          badge: 'SUMMARY',
          throughGlass: true,
          highlightColor: 0x38bdf8,
          action: () => {
            eventBus.emit('modal:open', {
              id: 'victory',
              data: this.getVictorySummary(),
            });
          },
        },
      ];
    }

    const list: InteractableRuntime[] = [
      // 4 Companion Conversations (BG3 Camp Style)
      {
        id: 'talk_marcus',
        x: CAST_POSITIONS.marcus.x,
        y: CAST_POSITIONS.marcus.y,
        radius: 82,
        label: hasTalkedToCompanion(state, 'marcus')
          ? 'TALK TO MARCUS (CHECKED IN)'
          : 'TALK TO MARCUS',
        badge: hasTalkedToCompanion(state, 'marcus') ? 'CREW ✓' : 'CREW',
        highlightColor: 0x38bdf8,
        action: () => this.openMarcusHub(),
      },
      {
        id: 'talk_houston',
        x: CAST_POSITIONS.houston.x,
        y: CAST_POSITIONS.houston.y,
        radius: 82,
        label: hasTalkedToCompanion(state, 'houston')
          ? 'TALK TO HOUSTON (CHECKED IN)'
          : 'TALK TO HOUSTON',
        badge: hasTalkedToCompanion(state, 'houston') ? 'CREW ✓' : 'CREW',
        highlightColor: 0xe2e8f0,
        action: () => this.openHoustonHub(),
      },
      {
        id: 'talk_skye',
        x: CAST_POSITIONS.skye.x,
        y: CAST_POSITIONS.skye.y,
        radius: 82,
        label: hasTalkedToCompanion(state, 'skye')
          ? 'TALK TO SKYE (CHECKED IN)'
          : 'TALK TO SKYE',
        badge: hasTalkedToCompanion(state, 'skye') ? 'CREW ✓' : 'CREW',
        highlightColor: 0xc084fc,
        action: () => this.openSkyeHub(),
      },
      {
        id: 'talk_rich',
        x: CAST_POSITIONS.rich.x,
        y: CAST_POSITIONS.rich.y,
        radius: 92,
        label: 'TALK TO RICH [COCKPIT / DESCENT]',
        badge: 'PILOT',
        highlightColor: 0xfbbf24,
        action: () => this.openRichHub(),
      },

      // 3 Quiet Environmental Cabin Touchpoints
      {
        id: 'inspect_silent_codec',
        x: 240,
        y: 456,
        radius: 74,
        label: 'CHECK SILENT CODEC (140.85)',
        badge: '140.85',
        highlightColor: 0xff2a4b,
        action: () => dialogue.enqueue(buildSilentCodecPropDialogue()),
      },
      {
        id: 'inspect_porthole',
        x: 522,
        y: 196,
        radius: 78,
        label: 'LOOK OUT ATLANTIC VIEWPORT',
        badge: 'VIEW',
        throughGlass: true,
        highlightColor: 0x38bdf8,
        action: () => dialogue.enqueue(buildAtlanticPortholeDialogue()),
      },
      {
        id: 'inspect_med_locker',
        x: 372,
        y: 504,
        radius: 76,
        label: 'INSPECT MED & GEAR LOCKER',
        badge: 'GEAR',
        highlightColor: 0x33ff88,
        action: () => dialogue.enqueue(buildMedGearLockerDialogue()),
      },
    ];

    return list;
  }

  onEnemyKilled(_enemy: Enemy): void {
    // Non-combat camp episode
  }

  onTurretDestroyed(): void {
    // Non-combat camp episode
  }

  onRestartEncounter(): void {
    this.host.getPlayer().setPosition(435, 360);
    this.host.refreshHUD();
  }

  getVictorySummary(): VictorySummaryData {
    const { state } = this.host;
    const stats = state.getStats();
    return {
      levelId: 'act2_atlantic_crossing',
      title: 'EPISODE 08 COMPLETE — ACROSS THE ATLANTIC',
      nextLeadTitle: 'NEXT: BAYSTATE CITY — FIND HADES',
      debriefParagraph:
        'Under midnight cloud cover fourteen thousand feet above the Atlantic, the Renegades caught their first quiet breath since Notre Dame burned. Marcus opened up about his muralist past, his Neo-Jacobin crew fleeing to Germany, and locking all of his fire onto PROJECT: Athena; Houston guarded a quiet, heavy gloom behind stiff ribs and stoic control; Skye rested calmly as Damian’s virus hushed slightly over open water; and Air-Rich banked low through coastal fog toward East Marina—bringing the endless neon sprawl of Baystate City into view.',
      highlights: [
        { label: 'MARCUS // NEO-JACOBINS', value: describeMarcusVtolOutlook(state) },
        { label: 'HOUSTON // RAPPORT', value: describeHoustonVtolRapport(state) },
        { label: 'SKYE // VIRUS STATUS', value: describeSkyeVtolStatus(state) },
        {
          label: 'AIR-RICH APPROACH',
          value: 'Low-Altitude Coastal Drop into East Marina — Baystate City',
        },
      ],
      evidenceFound: state.getEvidenceCount('act2_atlantic_crossing'),
      evidenceTotal: state.getTotalEvidenceForLevel('act2_atlantic_crossing'),
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      nextLevelId: 'act2_baystate_arrival',
      nextLevelLabel: 'CONTINUE → ACT II, EP. 09: THE OTHER SIDE OF MIDNIGHT',
    };
  }

  // =========================================================================
  // COMPANION HUB LAUNCHERS & PERSISTENT ACT II FLAG HANDLERS
  // =========================================================================

  private openMarcusHub(): void {
    const { state, dialogue } = this.host;
    dialogue.enqueue(buildMarcusHubDialogue(state, this.callbacks));
  }

  private handleMarcusTopicDone(topic: MarcusTopicId): void {
    const { state } = this.host;
    state.setFlag('ep8.talked.marcus', true);
    state.setFlag(`ep8.marcus.${topic}`, true);
    if (state.addEvidence('ep8_marcus_crew')) {
      eventBus.emit('toast:show', {
        text: 'DOSSIER UPDATED: MARCUS & THE NEO-JACOBINS',
        color: '#38bdf8',
      });
    }
    state.setPartyStatus(
      'marcus',
      'active',
      'Neo-Jacobin crew safe in Germany (Dominique on parole). Focused squarely on stopping PROJECT: Athena.',
    );
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleSetMarcusOutlook(outlook: 'empathy' | 'fire'): void {
    this.host.state.setFlag('act2.marcusOutlook', outlook);
    this.host.saveManager.save(this.host.state.serialize());
  }

  private openHoustonHub(): void {
    const { state, dialogue } = this.host;
    dialogue.enqueue(buildHoustonHubDialogue(state, this.callbacks));
  }

  private handleHoustonTopicDone(topic: HoustonTopicId): void {
    const { state } = this.host;
    state.setFlag('ep8.talked.houston', true);
    state.setFlag(`ep8.houston.${topic}`, true);
    if (state.addEvidence('ep8_houston_silence')) {
      eventBus.emit('toast:show', {
        text: 'DOSSIER UPDATED: HOUSTON’S GUARD',
        color: '#e2e8f0',
      });
    }
    const rapport = state.getFlag<string>('act2.houstonVtolRapport');
    state.setPartyStatus(
      'houston',
      'injured',
      rapport === 'solidarity'
        ? 'Bandaged after Notre Dame. Let his stoic mask slip for half a second—quietly standing with Pliskin.'
        : 'Bandaged after Notre Dame. Offbeat and guarded behind dry composure.',
    );
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleSetHoustonRapport(rapport: 'solidarity' | 'pressed' | 'neutral'): void {
    this.host.state.setFlag('act2.houstonVtolRapport', rapport);
    this.host.saveManager.save(this.host.state.serialize());
  }

  private openSkyeHub(): void {
    const { state, dialogue } = this.host;
    dialogue.enqueue(buildSkyeHubDialogue(state, this.callbacks));
  }

  private handleSkyeTopicDone(topic: SkyeTopicId): void {
    const { state } = this.host;
    state.setFlag('ep8.talked.skye', true);
    state.setFlag(`ep8.skye.${topic}`, true);
    if (state.addEvidence('ep8_skye_virus_ocean')) {
      eventBus.emit('toast:show', {
        text: 'DOSSIER UPDATED: SKYE — QUIET OVER OCEAN',
        color: '#c084fc',
      });
    }
    state.setPartyStatus(
      'skye',
      'active',
      'Quietly resting over the Atlantic. Damian’s virus hums softer away from city nets; needs fresh No-Poz in Baystate City.',
    );
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private openRichHub(): void {
    const { state, dialogue } = this.host;
    dialogue.enqueue(buildRichHubDialogue(state, this.callbacks));
  }

  private handleRichTopicDone(topic: RichTopicId): void {
    const { state } = this.host;
    state.setFlag('ep8.talked.rich', true);
    state.setFlag(`ep8.rich.${topic}`, true);
    if (topic === 'baystate_primer' || !state.hasEvidence('ep8_baystate_approach')) {
      if (state.addEvidence('ep8_baystate_approach')) {
        eventBus.emit('toast:show', {
          text: 'DOSSIER UPDATED: BAYSTATE CITY APPROACH',
          color: '#fbbf24',
        });
      }
    }
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleBeginDescent(): void {
    const { state, dialogue, cutscene } = this.host;
    if (state.getFlag('ep8.descending')) return;
    state.setFlag('ep8.descending', true);
    state.setFlag('ep8.talked.rich', true);
    state.addEvidence('ep8_baystate_approach');
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();

    this.host.setPhase('cutscene');
    this.host.combat.shake(0.005, 420);

    let started = false;
    const openHuddle = () => {
      if (started) return;
      started = true;
      this.descentProgress = 1;
      this.host.setCameraOverride(780, 360);
      this.host.setPhase('explore');
      dialogue.enqueue(buildVtolDescentHuddleDialogue(this.callbacks));
    };

    cutscene.start(
      [
        {
          durationSec: 0.75,
          onUpdate: (_dt, _el, progress) => {
            this.descentProgress = progress;
            const px = this.host.getPlayer().x;
            this.host.setCameraOverride(Phaser.Math.Linear(px, 780, progress), 360);
          },
        },
      ],
      openHuddle,
      openHuddle,
    );
  }

  private handleCompleteEpisode(): void {
    const { state } = this.host;
    this.host.clearCameraOverride();
    state.setFlag('ep8.completed', true);
    state.markLevelCompleted('act2_atlantic_crossing');
    this.host.setPhase('victory');
    eventBus.emit('audio:mode', { mode: 'victory' });
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();

    eventBus.emit('modal:open', {
      id: 'victory',
      data: this.getVictorySummary(),
    });
  }

  // =========================================================================
  // CABIN CAST STAGING & ANIMATED ATLANTIC CLOUD / NACELLE / APPROACH FX
  // =========================================================================

  private syncCabinCast(): void {
    const spawns: PartySpawnConfig[] = [
      {
        id: 'skye',
        x: CAST_POSITIONS.skye.x,
        y: CAST_POSITIONS.skye.y,
        angle: CAST_POSITIONS.skye.angle,
        customProfile: {
          name: 'Skye',
          accentColor: '#c084fc',
          accentHex: 0xc084fc,
          textureKey: 'char_skye',
          combatCapable: false,
        },
      },
      {
        id: 'marcus',
        x: CAST_POSITIONS.marcus.x,
        y: CAST_POSITIONS.marcus.y,
        angle: CAST_POSITIONS.marcus.angle,
        customProfile: {
          name: 'Marcus',
          accentColor: '#38bdf8',
          accentHex: 0x38bdf8,
          textureKey: 'char_marcus',
          combatCapable: false,
        },
      },
      {
        id: 'houston',
        x: CAST_POSITIONS.houston.x,
        y: CAST_POSITIONS.houston.y,
        angle: CAST_POSITIONS.houston.angle,
        customProfile: {
          name: 'Houston [BANDAGED]',
          accentColor: '#e2e8f0',
          accentHex: 0xe2e8f0,
          textureKey: 'char_houston',
          combatCapable: false,
        },
      },
      {
        id: 'npc_rich',
        x: CAST_POSITIONS.rich.x,
        y: CAST_POSITIONS.rich.y,
        angle: CAST_POSITIONS.rich.angle,
        customProfile: {
          name: 'Air-Rich',
          accentColor: '#fbbf24',
          accentHex: 0xfbbf24,
          textureKey: 'char_rich',
          combatCapable: false,
        },
      },
    ];
    this.host.syncPartyAllies(spawns);
  }

  private createVtolFxRenderers(): void {
    const { scene } = this.host;
    if (typeof scene.add?.graphics !== 'function') return;

    // Exterior clouds, swept wings, twin engine nacelles & Baystate City horizon glow
    // Depth 14 sits cleanly above the depth-5 Atlantic sky floor and below depth-16 hull walls!
    this.vtolFxGfx = scene.add.graphics().setDepth(14);
    // Subtle amber descent ceiling strobes inside cabin
    this.cabinOverlayGfx = scene.add.graphics().setDepth(36);
    this.transientObjects.push(this.vtolFxGfx, this.cabinOverlayGfx);
    this.renderVtolAtmosphere();

    if (typeof scene.events?.on === 'function') {
      this.tickHandler = (_time: number, deltaMs: number) => {
        const dt = Math.min(0.05, deltaMs / 1000);
        this.animTime += dt;
        for (const c of this.clouds) {
          c.x -= c.speed * dt;
          if (c.x + c.w < -360) {
            c.x = 1620 + (c.w % 90);
          }
        }
        this.renderVtolAtmosphere();
      };
      scene.events.on('update', this.tickHandler);
    }
  }

  private renderVtolAtmosphere(): void {
    const g = this.vtolFxGfx;
    const ov = this.cabinOverlayGfx;
    if (!g || !ov) return;

    g.clear();
    ov.clear();

    // 1. Drifting silver-blue Atlantic clouds rushing past outside the VTOL hull
    for (const c of this.clouds) {
      g.fillStyle(0x7dd3fc, c.alpha);
      g.fillRoundedRect(c.x, c.y, c.w, c.h, c.h * 0.5);
    }

    // 2. Rear twin tail stabilizers (aft of the sealed cargo ramp)
    g.fillStyle(0x162033, 0.98);
    g.fillTriangle(150, 212, 150, 280, 74, 166);
    g.fillTriangle(150, 508, 150, 440, 74, 554);
    g.lineStyle(1.8, 0x475569, 0.9);
    g.lineBetween(150, 212, 74, 166);
    g.lineBetween(74, 166, 150, 280);
    g.lineBetween(150, 508, 74, 554);
    g.lineBetween(74, 554, 150, 440);
    // Tail rear fuselage cowling
    g.fillStyle(0x111a2b, 0.98);
    g.fillRect(102, 260, 48, 200);
    g.lineStyle(1.6, 0x334155, 0.9);
    g.strokeRect(102, 260, 48, 200);

    // 3. Aerodynamic tapered nose fairing ahead of cockpit canopy (east)
    g.fillStyle(0x162033, 0.98);
    g.fillTriangle(1092, 216, 1092, 504, 1188, 360);
    g.lineStyle(2, 0x38bdf8, 0.5);
    g.lineBetween(1092, 216, 1188, 360);
    g.lineBetween(1092, 504, 1188, 360);
    // Subtle nose landing-light beams piercing Atlantic fog
    g.fillStyle(0xfef3c7, 0.05 + this.descentProgress * 0.07);
    g.fillTriangle(1168, 344, 1340, 270, 1340, 355);
    g.fillTriangle(1168, 376, 1340, 365, 1340, 450);

    // 4. Swept port & starboard wings + twin roaring VTOL nacelles
    const navBlink = Math.sin(this.animTime * 4.2) > 0.35;
    const drawWingNacelle = (isNorth: boolean) => {
      const wingRootY = isNorth ? 170 : 550;
      const wingTipY = isNorth ? 48 : 672;
      const nacY = isNorth ? 68 : 614;

      // Swept wing airframe
      g.fillStyle(0x182336, 0.98);
      g.fillTriangle(486, wingRootY, 728, wingRootY, 520, wingTipY);
      g.fillTriangle(728, wingRootY, 640, wingTipY, 520, wingTipY);
      g.lineStyle(1.8, 0x475569, 0.92);
      g.lineBetween(486, wingRootY, 520, wingTipY);
      g.lineBetween(520, wingTipY, 640, wingTipY);
      g.lineBetween(640, wingTipY, 728, wingRootY);

      // Wingtip navigation strobe (Red = Port/North, Green = Starboard/South)
      const strobeColor = isNorth ? 0xff2a4b : 0x33ff88;
      g.fillStyle(strobeColor, navBlink ? 0.95 : 0.25);
      g.fillCircle(578, wingTipY, navBlink ? 4.5 : 2.5);
      if (navBlink) {
        g.fillStyle(strobeColor, 0.22);
        g.fillCircle(578, wingTipY, 13);
      }

      // Twin VTOL turbine pod housing
      g.fillStyle(0x0b1220, 0.99);
      g.fillRoundedRect(536, nacY, 138, 38, 8);
      g.lineStyle(2, 0x38bdf8, 0.72);
      g.strokeRoundedRect(536, nacY, 138, 38, 8);
      // Intake cowling highlight on eastern edge
      g.fillStyle(0x38bdf8, 0.35);
      g.fillRect(666, nacY + 6, 6, 26);

      // Flickering turbine jet exhaust plume trailing aft (west)
      const flicker = 0.74 + 0.26 * Math.sin(this.animTime * 28 + nacY);
      const plumeLen = 78 + flicker * 42;
      g.fillStyle(0x00f0ff, 0.26 * flicker);
      g.fillTriangle(
        536,
        nacY + 4,
        536,
        nacY + 34,
        536 - plumeLen,
        nacY + 19,
      );
      g.fillStyle(0xfbbf24, 0.56 * flicker);
      g.fillTriangle(
        536,
        nacY + 10,
        536,
        nacY + 28,
        536 - plumeLen * 0.56,
        nacY + 19,
      );
    };

    drawWingNacelle(true);
    drawWingNacelle(false);

    // 5. Approaching Baystate City coastal megacity horizon glow + distant skyline lights (east)
    const horizonAlpha = 0.08 + this.descentProgress * 0.42;
    // Soft feathered atmospheric coastal haze (spanning full vertical height — no hard box edges)
    for (let i = 0; i < 8; i++) {
      const bandX = 1176 + i * 32;
      const bandW = 280 - i * 24;
      const a = horizonAlpha * (0.045 + i * 0.018);
      g.fillStyle(i < 4 ? 0xf59e0b : i < 6 ? 0x00f0ff : 0xc084fc, a);
      g.fillRect(bandX, -140, bandW, 1000);
    }
    // Distant silhouetted megacity tower blocks + glittering coastal neon lights
    const skylineAlpha = 0.14 + this.descentProgress * 0.72;
    const towers: Array<[number, number, number, number, number]> = [
      // [yCenter, halfHeight, depthInward, glowColor, beaconPulseOffset]
      [60, 44, 56, 0x38bdf8, 0.4],
      [148, 36, 74, 0xc084fc, 1.1],
      [230, 52, 92, 0x00f0ff, 2.0], // New Harbor arcology cluster
      [352, 64, 118, 0xfbbf24, 0.2], // Corporate Centre golden citadel spire
      [476, 48, 82, 0xf59e0b, 1.8],
      [574, 40, 68, 0x38bdf8, 2.7],
      [656, 36, 54, 0xc084fc, 0.9],
    ];
    for (const [ty, halfH, depth, color, offset] of towers) {
      const xTip = 1440 - depth;
      g.fillStyle(0x090e1c, skylineAlpha * 0.75);
      g.fillRect(xTip, ty - halfH, depth + 40, halfH * 2);
      g.lineStyle(1.4, color, skylineAlpha * 0.55);
      g.strokeRect(xTip, ty - halfH, depth + 40, halfH * 2);
      // Twinkling window rows & skyline beacon tips
      const glint = 0.6 + 0.4 * Math.sin(this.animTime * 2.4 + offset);
      g.fillStyle(color, skylineAlpha * 0.78 * glint);
      g.fillCircle(xTip + 5, ty, 3.2);
      g.fillStyle(color, skylineAlpha * 0.24 * glint);
      g.fillCircle(xTip + 5, ty, 12);
      for (let wy = ty - halfH + 10; wy < ty + halfH - 8; wy += 12) {
        g.fillStyle(color, skylineAlpha * 0.34);
        g.fillRect(xTip + 14, wy, 10, 3);
        g.fillRect(xTip + 32, wy + 4, 8, 3);
      }
    }

    // 6. Pulsing warm amber descent cabin lights when Rich dips toward East Marina
    if (this.descentProgress > 0.05) {
      const pulse = 0.55 + 0.45 * Math.sin(this.animTime * 6.5);
      const a = this.descentProgress * 0.14 * pulse;
      ov.fillStyle(0xfbbf24, a);
      ov.fillRect(322, 188, 560, 344);
      ov.lineStyle(2, 0xfbbf24, this.descentProgress * 0.45 * pulse);
      ov.strokeRect(334, 200, 536, 320);
    }
  }

  private cleanupVisuals(): void {
    if (this.tickHandler && typeof this.host.scene.events?.off === 'function') {
      this.host.scene.events.off('update', this.tickHandler);
    }
    this.tickHandler = null;
    for (const obj of this.transientObjects) {
      if (obj && typeof obj.destroy === 'function') {
        obj.destroy();
      }
    }
    this.transientObjects = [];
    this.vtolFxGfx = null;
    this.cabinOverlayGfx = null;
  }
}
