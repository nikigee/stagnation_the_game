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
  buildBaystateCodecHotkeyDialogue,
  buildBaystateRamenOpeningDialogue,
  buildDatatermHubDialogue,
  buildLaunchBaystateMapDialogue,
  buildMaelstromAmbushDialogue,
  buildNoodleVendorDialogue,
  buildPostMaelstromDialogue,
  buildStreetRunnerDialogue,
  type BaystateArrivalCallbacks,
} from '@/data/dialogues/baystateArrivalDialogues';
import {
  describeSelectedFirstLead,
  getBaystateArrivalObjectiveText,
  getCheckedGangCount,
  type BaystateGangId,
} from './baystateArrivalRules';
import { BAYSTATE_ARRIVAL_LEVEL_DEFINITION } from './baystateArrivalMapData';

interface SkywayStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  color: number;
  dir: 1 | -1;
}

const MAELSTROM_SPAWNS = [
  { id: 'ep9_mael_1', type: 'maelstrom_gunner' as const, x: 1690, y: 372 },
  { id: 'ep9_mael_2', type: 'maelstrom_psycho' as const, x: 1732, y: 618 },
  { id: 'ep9_mael_3', type: 'maelstrom_gunner' as const, x: 1938, y: 420 },
  { id: 'ep9_mael_4', type: 'maelstrom_psycho' as const, x: 1944, y: 604 },
];

export class BaystateArrivalController implements LevelController {
  private host: LevelHostContext;
  private callbacks: BaystateArrivalCallbacks;

  private animTime = 0;
  private waitingForFirstMapClose = false;
  private concourseBgGfx: Phaser.GameObjects.Graphics | null = null;
  private skywayFxGfx: Phaser.GameObjects.Graphics | null = null;
  private skywayStreaks: SkywayStreak[] = [];
  private transientObjects: Phaser.GameObjects.GameObject[] = [];
  private tickHandler: ((_time: number, deltaMs: number) => void) | null = null;
  private unsubMapTravel: (() => void) | null = null;
  private unsubMapClosed: (() => void) | null = null;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.callbacks = {
      onRamenIntroDone: () => this.handleRamenIntroDone(),
      onDexLeadUnlocked: () => this.handleDexLeadUnlocked(),
      onStartMaelstromFight: () => this.handleStartMaelstromFight(),
      onGangChecked: (gang) => this.handleGangChecked(gang),
      onReturnToDatatermHub: () => this.openDatatermHub(),
      onPrincessLeadUnlocked: () => this.handlePrincessLeadUnlocked(),
      onOpenBaystateMap: () => this.handleOpenBaystateMap(true),
    };

    this.initSkywayStreaks();

    this.unsubMapTravel = eventBus.on('map:travel', ({ pinId }) => {
      if (this.host.state.getCurrentLevelId() !== 'act2_baystate_arrival') return;
      if (pinId === 'pin_act2_princess_lead') {
        this.host.state.setFlag('act2.selectedFirstLead', 'princess');
        this.host.saveManager.save(this.host.state.serialize());
        eventBus.emit('toast:show', {
          text: 'LEAD MARKED: INTERVIEW JOYTOYS IN MEDICAL CENTER (PRINCESS) — EP. 10',
          color: '#f43f8e',
        });
      } else if (pinId === 'pin_act2_dex_lead') {
        this.host.state.setFlag('act2.selectedFirstLead', 'dex');
        this.host.saveManager.save(this.host.state.serialize());
        eventBus.emit('toast:show', {
          text: 'LEAD MARKED: STEAL DEX’S FLATHEAD FROM MAELSTROM (NORTHSIDE) — EP. 10',
          color: '#fbbf24',
        });
      }
    });

    this.unsubMapClosed = eventBus.on('map:closed', () => {
      if (this.host.state.getCurrentLevelId() !== 'act2_baystate_arrival') return;
      if (this.waitingForFirstMapClose && !this.host.state.getFlag('ep9.completed')) {
        this.waitingForFirstMapClose = false;
        this.handleCompleteEpisode();
      }
    });

    this.host.scene.events?.once?.(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanup();
    });
  }

  private initSkywayStreaks(): void {
    this.skywayStreaks = [];
    const colors = [0x00f0ff, 0xff2a4b, 0xfbbf24, 0xf43f8e, 0x38bdf8];
    for (let i = 0; i < 14; i++) {
      const northbound = i % 2 === 0;
      this.skywayStreaks.push({
        x: northbound ? 1002 + ((i * 7) % 24) : 1044 + ((i * 9) % 26),
        y: (i * 89) % 1060,
        len: 42 + ((i * 19) % 58),
        speed: 360 + ((i * 47) % 240),
        color: colors[i % colors.length],
        dir: northbound ? -1 : 1,
      });
    }
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation(
      'act2_baystate_arrival',
      BAYSTATE_ARRIVAL_LEVEL_DEFINITION.defaultZoneId,
    );
    state.setFlag('notreDame.mitchLost', true);
    state.setFlag('ep8.completed', true);

    if (state.getFlag('ep9.completed')) {
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      this.host.refreshHUD();
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
      return;
    }

    if (!fromSave && !state.getFlag('ep9.openingDone') && !dialogue.isOpen()) {
      state.setFlag('ep9.openingDone', true);
      state.snapshotCheckpoint();
      this.host.saveManager.save(state.serialize());
      dialogue.enqueue(buildBaystateRamenOpeningDialogue(this.callbacks));
    }
  }

  onZoneEntered(zoneId: string): void {
    const { state, combat } = this.host;
    state.setCurrentLocation('act2_baystate_arrival', zoneId);
    this.host.setTurret(null);
    this.host.clearEnemies();
    this.cleanupVisuals();

    this.createNightCityFxRenderers();
    this.syncStreetCast();

    // Restore unfinished Maelstrom combat if loading mid-encounter
    if (state.getFlag('ep9.maelstromTriggered') && !state.getFlag('ep9.maelstromCleared')) {
      this.spawnMaelstromSquad();
      this.host.setPhase('combat');
      eventBus.emit('audio:mode', { mode: 'combat' });
    } else {
      this.host.setPhase(state.getFlag('ep9.completed') ? 'victory' : 'explore');
      eventBus.emit('audio:mode', {
        mode: state.getFlag('ep9.completed') ? 'victory' : 'baystate_streets',
      });
    }

    combat.clearTransient();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  onUpdate(_dt: number, _zoneId: string): void {
    const { state, dialogue, cutscene } = this.host;
    if (dialogue.isOpen() || cutscene.isActive()) return;

    const player = this.host.getPlayer();

    // Trigger Maelstrom ambush when approaching Dataterm Plaza from the Neon Concourse
    if (!state.getFlag('ep9.maelstromTriggered') && player.x >= 1410) {
      state.setFlag('ep9.maelstromTriggered', true);
      state.snapshotCheckpoint();
      this.host.saveManager.save(state.serialize());
      this.spawnMaelstromSquad();
      dialogue.enqueue(buildMaelstromAmbushDialogue(this.callbacks));
    }
  }

  onPlayerFire(_zoneId: string): boolean {
    return false;
  }

  getObjectiveText(): string {
    return getBaystateArrivalObjectiveText(this.host.state);
  }

  onCallCodec(): void {
    if (this.host.dialogue.isOpen() || this.host.cutscene.isActive()) return;
    this.host.dialogue.enqueue(buildBaystateCodecHotkeyDialogue());
  }

  getInteractables(_zoneId: string): InteractableRuntime[] {
    const { state, dialogue } = this.host;
    if (this.host.getPhase() === 'cutscene' || this.host.getPhase() === 'combat') {
      return [];
    }

    const list: InteractableRuntime[] = [
      {
        id: 'talk_noodle_vendor',
        x: 884,
        y: 252,
        radius: 84,
        label: 'TALK TO NOODLE VENDOR',
        badge: 'LOCAL',
        highlightColor: 0xfb923c,
        action: () => dialogue.enqueue(buildNoodleVendorDialogue()),
      },
      {
        id: 'talk_street_runner',
        x: 1200,
        y: 822,
        radius: 84,
        label: 'ASK STREET RUNNER ABOUT HADES',
        badge: 'INTEL',
        highlightColor: 0x00f0ff,
        action: () => dialogue.enqueue(buildStreetRunnerDialogue()),
      },
    ];

    if (state.getFlag('ep9.maelstromCleared')) {
      if (state.getFlag('act2.lead.princessUnlocked')) {
        list.push({
          id: 'open_baystate_holomap',
          x: 2071,
          y: 530,
          radius: 112,
          label: 'OPEN BAYSTATE CITY HOLOMAP',
          badge: 'MAP',
          throughGlass: true,
          highlightColor: 0x00f0ff,
          action: () => this.handleOpenBaystateMap(false),
        });
      } else {
        list.push({
          id: 'use_public_dataterm',
          x: 2071,
          y: 530,
          radius: 112,
          label: 'ACCESS PUBLIC DATATERM (GANG DIRECTORY)',
          badge: 'NET-LINK',
          throughGlass: true,
          highlightColor: 0x00f0ff,
          action: () => this.openDatatermHub(),
        });
      }
    }

    if (state.getFlag('ep9.completed')) {
      list.push({
        id: 'review_ep9_debrief',
        x: this.host.getPlayer().x,
        y: this.host.getPlayer().y,
        radius: 130,
        label: 'REVIEW EPISODE 9 DEBRIEF',
        badge: 'SUMMARY',
        throughGlass: true,
        highlightColor: 0x38bdf8,
        action: () => {
          eventBus.emit('modal:open', {
            id: 'victory',
            data: this.getVictorySummary(),
          });
        },
      });
    }

    return list;
  }

  onEnemyKilled(_enemy: Enemy): void {
    const { state, dialogue } = this.host;
    if (state.getFlag('ep9.maelstromCleared')) return;
    const alive = this.host.getEnemies().filter((e) => e.alive);
    if (alive.length > 0) return;

    state.setFlag('ep9.maelstromCleared', true);
    state.addCredits(220);
    if (state.addEvidence('ep9_maelstrom_welcome')) {
      eventBus.emit('toast:show', {
        text: 'DOSSIER UPDATED: MAELSTROM STREET WELCOME (+$220 LOOTED)',
        color: '#ff2a4b',
      });
    }
    this.host.setPhase('explore');
    eventBus.emit('audio:mode', { mode: 'baystate_streets' });
    state.snapshotCheckpoint();
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();

    dialogue.enqueue(buildPostMaelstromDialogue());
  }

  onTurretDestroyed(): void {
    // No turrets in Episode 9
  }

  onRestartEncounter(): void {
    const { state, combat } = this.host;
    this.host.clearEnemies();
    combat.clearTransient();

    if (state.getFlag('ep9.maelstromTriggered') && !state.getFlag('ep9.maelstromCleared')) {
      this.host.getPlayer().setPosition(1360, 530);
      this.spawnMaelstromSquad();
      this.host.setPhase('combat');
      eventBus.emit('audio:mode', { mode: 'combat' });
    } else {
      this.host.getPlayer().setPosition(884, 296);
      this.host.setPhase('explore');
      eventBus.emit('audio:mode', { mode: 'baystate_streets' });
    }
    this.host.refreshHUD();
  }

  getVictorySummary(): VictorySummaryData {
    const { state } = this.host;
    const stats = state.getStats();
    const gangCount = getCheckedGangCount(state);
    return {
      levelId: 'act2_baystate_arrival',
      title: 'EPISODE 09 COMPLETE — THE OTHER SIDE OF MIDNIGHT',
      nextLeadTitle: 'BAYSTATE CITY HOLOMAP LIVE — CHOOSE YOUR FIRST LEAD',
      debriefParagraph:
        'Over late-night synth-udon beneath Baystate City’s neon glare, Pliskin phoned Air-Rich and got pointed straight to heavyweight fixer Dexter DeShawn. Already familiar with the crew’s buzz from La Pitt, Dex offered to put feelers out for Hades—and dropped a contract to steal a Flathead robot back from Maelstrom in Northside District. Refusing to rely solely on one fixer, Marcus pushed the crew down the boulevard to a public Dataterm, where they survived a Maelstrom ambush and indexed Baystate’s five major gangs—singling out Princess’s Gang as the one reasonable outfit worth approaching via Medical Center’s Joytoys. Both threads are now live on the Baystate City Holomap.',
      highlights: [
        {
          label: 'DEXTER DESHAWN (NORTHSIDE)',
          value: 'Contract to steal a Flathead robot from Maelstrom — Dex putting feelers out for Hades',
        },
        {
          label: 'MAELSTROM AMBUSH',
          value: 'Cleared 4 Maelstrom borgs hijacking a courier van at Dataterm Plaza',
        },
        {
          label: 'DATATERM GANG INDEX',
          value: `Reviewed ${gangCount}/5 gangs — target Medical Center Joytoys for an in with Princess`,
        },
        {
          label: 'BAYSTATE HOLOMAP',
          value: describeSelectedFirstLead(state),
        },
      ],
      evidenceFound: state.getEvidenceCount('act2_baystate_arrival'),
      evidenceTotal: state.getTotalEvidenceForLevel('act2_baystate_arrival'),
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      nextLevelLabel: 'NEXT: EPISODE 10 — NORTHSIDE FLATHEAD / MEDICAL CENTER JOYTOYS',
    };
  }

  // =========================================================================
  // PROGRESSION & LIVE BAYSTATE HOLOMAP HANDLERS
  // =========================================================================

  private handleDexLeadUnlocked(): void {
    const { state } = this.host;
    state.setFlag('act2.lead.dexUnlocked', true);
    state.setFlag('act2.currentDistrict', 'east_marina');
    if (state.addEvidence('ep9_dex_deshawn_call')) {
      eventBus.emit('toast:show', {
        text: 'NEW MAP LEAD: STEAL DEX’S FLATHEAD (NORTHSIDE DISTRICT)',
        color: '#fbbf24',
      });
    }
    this.host.refreshHUD();
  }

  private handleRamenIntroDone(): void {
    const { state } = this.host;
    if (state.addEvidence('ep9_east_marina_touchdown')) {
      eventBus.emit('toast:show', {
        text: 'DOSSIER UPDATED: RAMEN SHOP BRIEFING & BAYSTATE TOUCHDOWN',
        color: '#38bdf8',
      });
    }
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private spawnMaelstromSquad(): void {
    if (this.host.getEnemies().filter((e) => e.alive).length > 0) return;
    for (const s of MAELSTROM_SPAWNS) {
      this.host.spawnEnemy(s.id, s.type, s.x, s.y);
    }
  }

  private handleStartMaelstromFight(): void {
    this.spawnMaelstromSquad();
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    this.host.refreshHUD();
  }

  private openDatatermHub(): void {
    const { state, dialogue } = this.host;
    dialogue.enqueue(buildDatatermHubDialogue(state, this.callbacks));
  }

  private handleGangChecked(gang: BaystateGangId): void {
    const { state } = this.host;
    state.setFlag(`ep9.dataterm.${gang}`, true);

    const loreMap: Record<BaystateGangId, string> = {
      maelstrom: 'gang_maelstrom',
      bozos: 'gang_bozos',
      tyger_claws: 'gang_tyger_claws',
      weng_fang_tong: 'gang_weng_fang_tong',
      princess: 'gang_princess',
    };
    state.unlockLore(loreMap[gang]);
    this.host.refreshHUD();
  }

  private handlePrincessLeadUnlocked(): void {
    const { state, dialogue } = this.host;
    state.setFlag('act2.lead.princessUnlocked', true);
    state.setFlag('act2.currentDistrict', 'east_marina');

    if (state.addEvidence('ep9_baystate_gang_index')) {
      eventBus.emit('toast:show', {
        text: 'NEW MAP LEAD: INTERVIEW JOYTOYS IN MEDICAL CENTER (PRINCESS)',
        color: '#f43f8e',
      });
    }
    state.setPartyStatus(
      'marcus',
      'active',
      'Skeptical of Dex’s Flathead job; backing the Medical Center Joytoys angle to get an in with Princess’s Gang.',
    );
    state.setPartyStatus(
      'houston',
      'active',
      'Weighing both leads—Dexter DeShawn’s Flathead gig in Northside and Princess’s network in Medical Center.',
    );
    state.setPartyStatus(
      'skye',
      'active',
      'Suggested checking Baystate’s gangs for leads on Hades; keeping a low profile under the neon billboards.',
    );
    state.snapshotCheckpoint();
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();

    // Wrap up at the Dataterm and launch the live 2-pin Baystate City Holomap!
    dialogue.enqueue(buildLaunchBaystateMapDialogue(this.callbacks));
  }

  private handleOpenBaystateMap(completeOnClose: boolean): void {
    this.waitingForFirstMapClose = completeOnClose && !this.host.state.getFlag('ep9.completed');
    eventBus.emit('map:open', {
      debugPreview: false,
      returnMusicMode: 'baystate_streets',
    });
  }

  private handleCompleteEpisode(): void {
    const { state } = this.host;
    state.setFlag('ep9.completed', true);
    state.markLevelCompleted('act2_baystate_arrival');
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
  // CAST STAGING & NIGHT-CITY VISUAL FX (HOLO-ADS, SKYWAY, HARBOR, DRONE)
  // =========================================================================

  private syncStreetCast(): void {
    // Crew starts huddled right outside steaming Su-Su Ramen on the Neon Concourse
    const spawns: PartySpawnConfig[] = [
      { id: 'marcus', x: 832, y: 292, angle: 0 },
      { id: 'houston', x: 936, y: 292, angle: Math.PI },
      { id: 'skye', x: 884, y: 332, angle: -Math.PI * 0.5 },
      {
        id: 'npc_vendor',
        x: 884,
        y: 252,
        angle: Math.PI * 0.5,
        customProfile: {
          name: 'Noodle Vendor',
          accentColor: '#fb923c',
          accentHex: 0xfb923c,
          textureKey: 'char_street_vendor',
          combatCapable: false,
        },
      },
      {
        id: 'npc_runner',
        x: 1200,
        y: 822,
        angle: -Math.PI * 0.5,
        customProfile: {
          name: 'Street Runner',
          accentColor: '#00f0ff',
          accentHex: 0x00f0ff,
          textureKey: 'char_street_runner',
          combatCapable: false,
        },
      },
    ];
    this.host.syncPartyAllies(spawns);
  }

  private createNightCityFxRenderers(): void {
    const { scene } = this.host;
    if (typeof scene.add?.graphics !== 'function') return;

    // Ground-level harbor ripples, boulevard neon lane markings & hologram floor wash (depth 14)
    this.concourseBgGfx = scene.add.graphics().setDepth(14);
    // Overhead Skyway elevated rails, zipping maglev streaks, & cruising BCPD patrol drone (depth 44)
    this.skywayFxGfx = scene.add.graphics().setDepth(44);
    this.transientObjects.push(this.concourseBgGfx, this.skywayFxGfx);
    this.renderNightCityAtmosphere();

    if (typeof scene.events?.on === 'function') {
      this.tickHandler = (_time: number, deltaMs: number) => {
        const dt = Math.min(0.05, deltaMs / 1000);
        this.animTime += dt;
        for (const s of this.skywayStreaks) {
          s.y += s.speed * s.dir * dt;
          if (s.dir === -1 && s.y + s.len < -40) s.y = 1100;
          if (s.dir === 1 && s.y - s.len > 1100) s.y = -40;
        }
        this.renderNightCityAtmosphere();
      };
      scene.events.on('update', this.tickHandler);
    }
  }

  private renderNightCityAtmosphere(): void {
    const bg = this.concourseBgGfx;
    const sky = this.skywayFxGfx;
    if (!bg || !sky) return;

    bg.clear();
    sky.clear();

    // 1. West Atlantic Harbor dark water + pulsing cyan pier reflections (x: 0..94)
    bg.fillStyle(0x040b18, 0.96);
    bg.fillRect(0, 0, 94, 1060);
    for (let y = 36; y < 1030; y += 44) {
      const shimmer = 0.14 + 0.12 * Math.sin(this.animTime * 2.2 + y * 0.04);
      const xOff = Math.sin(this.animTime * 1.4 + y * 0.03) * 8;
      bg.fillStyle(y % 88 === 0 ? 0x00f0ff : 0xf43f8e, shimmer);
      bg.fillRect(14 + xOff, y, 52, 3);
    }
    // Blinking harbor edge navigation beacons
    const beaconOn = Math.sin(this.animTime * 3.2) > 0.1;
    for (const by of [180, 530, 880]) {
      bg.fillStyle(0x00f0ff, beaconOn ? 0.9 : 0.25);
      bg.fillCircle(94, by, beaconOn ? 4.5 : 2.5);
    }

    // 2. East Marina Landing Pad painted helipad ring & chevron markers
    bg.lineStyle(2, 0xfbbf24, 0.32);
    bg.strokeCircle(248, 530, 98);
    bg.lineStyle(1.2, 0x38bdf8, 0.28);
    bg.strokeRect(118, 396, 260, 268);

    // 3. Night-City Boulevard dashed neon center lines & wet hologram spill pools
    bg.fillStyle(0xfbbf24, 0.22);
    for (let x = 700; x < 1900; x += 72) {
      bg.fillRect(x, 527, 36, 4);
    }
    bg.fillStyle(0x00f0ff, 0.22);
    bg.fillRect(664, 323, 1276, 3);
    bg.fillStyle(0xf43f8e, 0.22);
    bg.fillRect(664, 734, 1276, 3);

    // Cycling 5-story hologram color washes bleeding onto the wet boulevard (from 2.5 - The Rebel Path.pdf!)
    const holoPhase = Math.floor(this.animTime * 0.42) % 4;
    const holoPalette = [0xff2a4b, 0xc084fc, 0x00f0ff, 0xf43f8e];
    const activeHolo = holoPalette[holoPhase];
    const holoPulse = 0.08 + 0.04 * Math.sin(this.animTime * 3.8);
    bg.fillStyle(activeHolo, holoPulse);
    bg.fillRect(1130, 122, 230, 200);
    bg.fillStyle(holoPalette[(holoPhase + 1) % 4], holoPulse);
    bg.fillRect(1110, 738, 240, 200);
    bg.fillStyle(holoPalette[(holoPhase + 2) % 4], holoPulse * 1.15);
    bg.fillRect(1660, 122, 240, 200);

    // 4. Overhead Baystate Skyway elevated corridor (x: 988..1084) + roaring high-speed light streaks!
    sky.fillStyle(0x050914, 0.46);
    sky.fillRect(988, 0, 96, 1060);
    sky.lineStyle(2, 0x00f0ff, 0.55);
    sky.lineBetween(988, 0, 988, 1060);
    sky.lineBetween(1084, 0, 1084, 1060);
    sky.lineStyle(1, 0x38bdf8, 0.28);
    sky.lineBetween(1036, 0, 1036, 1060);

    for (const s of this.skywayStreaks) {
      sky.fillStyle(s.color, 0.72);
      sky.fillRect(s.x, s.y, 4, s.len);
      sky.fillStyle(0xffffff, 0.55);
      sky.fillRect(s.x + 1, s.dir === -1 ? s.y : s.y + s.len - 8, 2, 8);
    }

    // 5. Cruising overhead BCPD Patrol Drone sweeping a cold blue searchlight along the boulevard
    const droneX = 1140 + Math.sin(this.animTime * 0.45) * 320;
    const droneY = 530 + Math.cos(this.animTime * 0.75) * 145;
    sky.fillStyle(0x38bdf8, 0.11);
    sky.fillCircle(droneX, droneY, 54);
    sky.fillStyle(0x0f172a, 0.92);
    sky.fillCircle(droneX, droneY, 9);
    sky.lineStyle(1.6, 0x00f0ff, 0.9);
    sky.strokeCircle(droneX, droneY, 9);
    const strobe = Math.sin(this.animTime * 9) > 0;
    sky.fillStyle(strobe ? 0xff2a4b : 0x00f0ff, 0.95);
    sky.fillCircle(droneX, droneY, 3);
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
    this.concourseBgGfx = null;
    this.skywayFxGfx = null;
  }

  private cleanup(): void {
    this.cleanupVisuals();
    this.unsubMapTravel?.();
    this.unsubMapTravel = null;
    this.unsubMapClosed?.();
    this.unsubMapClosed = null;
  }
}
