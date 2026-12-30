import Phaser from 'phaser';
import type { BossBarSnapshot, InteractableRuntime, VictorySummaryData } from '@/core/Types';
import type {
  LevelController,
  LevelHostContext,
  PartySpawnConfig,
} from '@/levels/LevelRegistry';
import type { Enemy } from '@/entities/Enemy';
import { eventBus } from '@/core/EventBus';
import {
  buildAllFoodsIntroDialogue,
  buildDexPenthouseArrivalDialogue,
  buildDexPenthouseSpeechDialogue,
  buildFlatheadCodecHotkeyDialogue,
  buildFlatheadPickupDialogue,
  buildPenthouseGuestDialogue,
  buildPenthouseWindowDialogue,
  buildRoyceConfrontationDialogue,
  buildRoyceDefeatedDialogue,
  type FlatheadCallbacks,
} from '@/data/dialogues/flatheadDialogues';
import { getFlatheadObjectiveText } from './flatheadRules';

const FACTORY_EARLY_SPAWNS = [
  // Room 1: Loading Bay
  { id: 'af_r1_1', type: 'maelstrom_gunner' as const, x: 465, y: 365 },
  { id: 'af_r1_2', type: 'maelstrom_psycho' as const, x: 520, y: 605 },
  // Room 2: Synth-Meat Conveyor Floor
  { id: 'af_r2_1', type: 'maelstrom_gunner' as const, x: 940, y: 385 },
  { id: 'af_r2_2', type: 'maelstrom_psycho' as const, x: 1090, y: 580 },
  { id: 'af_r2_3', type: 'maelstrom_gunner' as const, x: 1295, y: 420 },
];

const VAULT_BOSS_SPAWNS = [
  { id: 'af_royce', type: 'maelstrom_royce' as const, x: 1858, y: 490 },
  { id: 'af_v_1', type: 'maelstrom_gunner' as const, x: 1745, y: 315 },
  { id: 'af_v_2', type: 'maelstrom_psycho' as const, x: 1745, y: 665 },
];

export class FlatheadController implements LevelController {
  private host: LevelHostContext;
  private callbacks: FlatheadCallbacks;

  private animTime = 0;
  private royceEnemy: Enemy | null = null;
  private fxGfx: Phaser.GameObjects.Graphics | null = null;
  private transientObjects: Phaser.GameObjects.GameObject[] = [];
  private tickHandler: ((_time: number, deltaMs: number) => void) | null = null;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.callbacks = {
      onStartRoyceBoss: () => this.handleStartRoyceBoss(),
      onGrabFlathead: () => this.handleGrabFlathead(),
      onCompleteDexMeeting: () => this.handleCompleteDexMeeting(),
    };

    this.host.scene.events?.once?.(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupVisuals();
    });
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setFlag('notreDame.mitchLost', true);
    state.setFlag('ep8.completed', true);
    state.setFlag('ep9.completed', true);
    state.setFlag('act2.lead.dexUnlocked', true);

    if (state.getFlag('act2.done.dex_robot')) {
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      this.host.refreshHUD();
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
      return;
    }

    if (
      !fromSave &&
      this.host.getZoneId() === 'all_foods_factory' &&
      !state.getFlag('ep10a.introDone') &&
      !dialogue.isOpen()
    ) {
      state.setFlag('ep10a.introDone', true);
      state.addEvidence('ep10a_all_foods_breach');
      state.snapshotCheckpoint();
      this.host.saveManager.save(state.serialize());
      dialogue.enqueue(buildAllFoodsIntroDialogue());
    }
  }

  onZoneEntered(zoneId: string): void {
    const { state, combat, dialogue } = this.host;
    state.setCurrentLocation('act2_flathead', zoneId);
    this.host.setTurret(null);
    this.host.clearEnemies();
    this.royceEnemy = null;
    this.cleanupVisuals();

    this.createZoneFxRenderer(zoneId);
    this.syncZoneCast(zoneId);

    if (zoneId === 'all_foods_factory') {
      if (!state.getFlag('ep10a.royceDefeated')) {
        for (const s of FACTORY_EARLY_SPAWNS) {
          this.host.spawnEnemy(s.id, s.type, s.x, s.y);
        }
        if (state.getFlag('ep10a.vaultTriggered')) {
          this.spawnVaultBossSquad();
        }
        this.host.setPhase('combat');
        eventBus.emit('audio:mode', { mode: 'all_foods_factory' });
      } else {
        this.host.setPhase('explore');
        eventBus.emit('audio:mode', { mode: 'all_foods_factory' });
      }
    } else {
      // Dex's Penthouse — peaceful panoramic luxury interior
      this.host.setPhase(state.getFlag('act2.done.dex_robot') ? 'victory' : 'explore');
      eventBus.emit('audio:mode', {
        mode: state.getFlag('act2.done.dex_robot') ? 'victory' : 'dex_penthouse',
      });
      if (!state.getFlag('ep10a.penthouseIntroDone') && !dialogue.isOpen()) {
        state.setFlag('ep10a.penthouseIntroDone', true);
        dialogue.enqueue(buildDexPenthouseArrivalDialogue());
      }
    }

    combat.clearTransient();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  onUpdate(_dt: number, zoneId: string): void {
    const { state, dialogue, cutscene } = this.host;
    if (dialogue.isOpen() || cutscene.isActive()) return;

    if (zoneId === 'all_foods_factory') {
      const player = this.host.getPlayer();
      if (
        !state.getFlag('ep10a.vaultTriggered') &&
        !state.getFlag('ep10a.royceDefeated') &&
        player.x >= 1365
      ) {
        state.setFlag('ep10a.vaultTriggered', true);
        this.spawnVaultBossSquad();
        state.snapshotCheckpoint();
        this.host.saveManager.save(state.serialize());
        dialogue.enqueue(buildRoyceConfrontationDialogue(this.callbacks));
      }
    }
  }

  onPlayerFire(zoneId: string): boolean {
    // Weapons holstered inside Dexter DeShawn's Medical Center penthouse
    return zoneId === 'dex_penthouse';
  }

  getObjectiveText(): string {
    return getFlatheadObjectiveText(this.host.state, this.host.getZoneId());
  }

  getBossBar(): BossBarSnapshot | null {
    if (
      this.host.getZoneId() !== 'all_foods_factory' ||
      !this.royceEnemy ||
      !this.royceEnemy.alive
    ) {
      return null;
    }
    return {
      name: 'ROYCE',
      subtitle: 'MAELSTROM CHOP-VAULT LIEUTENANT',
      hp: Math.max(0, Math.round(this.royceEnemy.hp)),
      maxHp: this.royceEnemy.maxHp,
      phase: this.royceEnemy.hp <= this.royceEnemy.maxHp * 0.5 ? 2 : 1,
    };
  }

  onCallCodec(): void {
    if (this.host.dialogue.isOpen() || this.host.cutscene.isActive()) return;
    this.host.dialogue.enqueue(buildFlatheadCodecHotkeyDialogue());
  }

  getInteractables(zoneId: string): InteractableRuntime[] {
    const { state, dialogue } = this.host;
    if (this.host.getPhase() === 'cutscene') return [];

    if (zoneId === 'all_foods_factory') {
      if (state.getFlag('ep10a.royceDefeated') && !state.getFlag('ep10a.flatheadSecured')) {
        return [
          {
            id: 'grab_flathead_crate',
            x: 2008,
            y: 490,
            radius: 110,
            label: 'SECURE FLATHEAD PROTOTYPE',
            badge: 'TECH',
            throughGlass: true,
            highlightColor: 0x00f0ff,
            action: () => dialogue.enqueue(buildFlatheadPickupDialogue(this.callbacks)),
          },
        ];
      }
      return [];
    }

    // Zone 2: Dexter DeShawn's Medical Center Penthouse
    const list: InteractableRuntime[] = [
      {
        id: 'talk_penthouse_guest',
        x: 432,
        y: 468,
        radius: 86,
        label: 'SPEAK TO DEX’S ASSOCIATES',
        badge: 'LOUNGE',
        throughGlass: true,
        highlightColor: 0x94a3b8,
        action: () => dialogue.enqueue(buildPenthouseGuestDialogue()),
      },
      {
        id: 'look_penthouse_window',
        x: 892,
        y: 200,
        radius: 88,
        label: 'LOOK OUT OVER BAYSTATE CITY',
        badge: 'VIEW',
        throughGlass: true,
        highlightColor: 0x38bdf8,
        action: () => dialogue.enqueue(buildPenthouseWindowDialogue()),
      },
    ];

    if (!state.getFlag('act2.done.dex_robot')) {
      list.push({
        id: 'talk_dex_penthouse',
        x: 842,
        y: 350,
        radius: 96,
        label: 'DELIVER FLATHEAD TO DEXTER DESHAWN',
        badge: 'FIXER',
        highlightColor: 0xfbbf24,
        action: () => dialogue.enqueue(buildDexPenthouseSpeechDialogue(this.callbacks)),
      });
    } else {
      list.push(
        {
          id: 'open_baystate_map_from_penthouse',
          x: 168,
          y: 350,
          radius: 96,
          label: 'EXIT LIFT — OPEN BAYSTATE CITY MAP',
          badge: 'MAP',
          highlightColor: 0x00f0ff,
          action: () =>
            eventBus.emit('map:open', {
              debugPreview: false,
              returnMusicMode: 'dex_penthouse',
            }),
        },
        {
          id: 'review_ep10a_debrief',
          x: 842,
          y: 350,
          radius: 96,
          label: 'REVIEW EPISODE 10A DEBRIEF',
          badge: 'SUMMARY',
          highlightColor: 0xfbbf24,
          action: () =>
            eventBus.emit('modal:open', {
              id: 'victory',
              data: this.getVictorySummary(),
            }),
        },
      );
    }

    return list;
  }

  onEnemyKilled(enemy: Enemy): void {
    const { state, dialogue } = this.host;
    if (this.host.getZoneId() !== 'all_foods_factory') return;

    if (enemy.id === 'af_royce') {
      this.royceEnemy = null;
    }

    if (state.getFlag('ep10a.vaultTriggered') && !state.getFlag('ep10a.royceDefeated')) {
      const alive = this.host.getEnemies().filter((e) => e.alive);
      if (alive.length === 0) {
        state.setFlag('ep10a.royceDefeated', true);
        this.host.setPhase('explore');
        eventBus.emit('audio:mode', { mode: 'all_foods_factory' });
        state.snapshotCheckpoint();
        this.host.saveManager.save(state.serialize());
        this.host.refreshHUD();
        dialogue.enqueue(buildRoyceDefeatedDialogue());
      }
    }
  }

  onTurretDestroyed(): void {
    // No turrets in Episode 10A
  }

  onRestartEncounter(): void {
    const { state, combat } = this.host;
    this.host.clearEnemies();
    combat.clearTransient();
    this.royceEnemy = null;

    if (this.host.getZoneId() === 'all_foods_factory') {
      if (state.getFlag('ep10a.vaultTriggered') && !state.getFlag('ep10a.royceDefeated')) {
        this.host.getPlayer().setPosition(1340, 490);
        this.spawnVaultBossSquad();
        this.host.setPhase('combat');
        eventBus.emit('audio:mode', { mode: 'combat' });
      } else {
        this.host.getPlayer().setPosition(148, 490);
        for (const s of FACTORY_EARLY_SPAWNS) {
          this.host.spawnEnemy(s.id, s.type, s.x, s.y);
        }
        this.host.setPhase('combat');
        eventBus.emit('audio:mode', { mode: 'all_foods_factory' });
      }
    } else {
      this.host.getPlayer().setPosition(248, 350);
      this.host.setPhase('explore');
    }
    this.host.refreshHUD();
  }

  getVictorySummary(): VictorySummaryData {
    const { state } = this.host;
    const stats = state.getStats();
    const bothDone =
      Boolean(state.getFlag('act2.done.dex_robot')) &&
      Boolean(state.getFlag('act2.done.interview_joytoys'));
    return {
      levelId: 'act2_flathead',
      title: 'EPISODE 10A COMPLETE — ALL-FOODS: THE FLATHEAD',
      nextLeadTitle: bothDone
        ? 'NEW PING FROM DEX: SHORT CIRCUIT UNLOCKED'
        : 'RETURN TO BAYSTATE CITY HOLOMAP',
      debriefParagraph:
        'Storming Maelstrom’s red-lit Northside All-Foods slaughterhouse, the Renegades cut through chromed borg squads, dropped lieutenant Royce in the back chop-vault, and lifted Dexter DeShawn’s Flathead spider-bot. Fifty-eight stories above Medical Center’s neon rain, Dex stood beside his panoramic skyline glass, paid out $1,500, and promised a major score ahead while his feelers hunt for Hades.',
      highlights: [
        {
          label: 'ALL-FOODS FACTORY',
          value: 'Neutralized Royce & Maelstrom vault squad; secured Flathead prototype',
        },
        {
          label: 'DEX PAYOUT',
          value: '+$1,500 wired — Dex prepping “big-boy mission” & tracking Hades',
        },
        {
          label: 'BAYSTATE MAP STATUS',
          value: bothDone
            ? 'Both starter leads done — Dex’s Short Circuit tip is live on the Map!'
            : 'Medical Center Joytoys lead still live on the Baystate City Holomap',
        },
      ],
      evidenceFound: state.getEvidenceCount('act2_flathead'),
      evidenceTotal: state.getTotalEvidenceForLevel('act2_flathead'),
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      openBaystateMap: true,
      nextLevelLabel: 'OPEN BAYSTATE CITY MAP ▶',
    };
  }

  // =========================================================================
  // INTERNAL PROGRESSION & VISUAL FX
  // =========================================================================

  private spawnVaultBossSquad(): void {
    const existingIds = new Set(this.host.getEnemies().map((e) => e.id));
    for (const s of VAULT_BOSS_SPAWNS) {
      if (existingIds.has(s.id)) continue;
      const spawned = this.host.spawnEnemy(s.id, s.type, s.x, s.y);
      if (s.id === 'af_royce') {
        this.royceEnemy = spawned;
      }
    }
  }

  private handleStartRoyceBoss(): void {
    this.spawnVaultBossSquad();
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    this.host.refreshHUD();
  }

  private handleGrabFlathead(): void {
    const { state } = this.host;
    state.setFlag('ep10a.flatheadSecured', true);
    if (state.addEvidence('ep10a_flathead_bot')) {
      eventBus.emit('toast:show', {
        text: 'FLATHEAD PROTOTYPE SECURED — HEADING TO DEX’S PENTHOUSE',
        color: '#00f0ff',
      });
    }
    state.snapshotCheckpoint();
    this.host.saveManager.save(state.serialize());
    this.host.transitionZone('dex_penthouse', 248, 350);
  }

  private handleCompleteDexMeeting(): void {
    const { state } = this.host;
    if (!state.getFlag('act2.done.dex_robot')) {
      state.addCredits(1500);
    }
    state.setFlag('act2.done.dex_robot', true);
    state.setFlag('act2.currentDistrict', 'medical_center');
    state.addEvidence('ep10a_dex_penthouse_pitch');
    state.markLevelCompleted('act2_flathead');

    const bothDone = Boolean(state.getFlag('act2.done.interview_joytoys'));
    if (bothDone) {
      state.setFlag('act2.lead.shortCircuitUnlocked', true);
      eventBus.emit('toast:show', {
        text: 'INCOMING TEXT FROM DEX: CHECK OUT “SHORT CIRCUIT” IN MEDICAL CENTER',
        color: '#00f0ff',
      });
    }

    this.host.setPhase('victory');
    eventBus.emit('audio:mode', { mode: 'victory' });
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();

    eventBus.emit('modal:open', {
      id: 'victory',
      data: this.getVictorySummary(),
    });
  }

  private syncZoneCast(zoneId: string): void {
    if (zoneId === 'all_foods_factory') {
      const spawns: PartySpawnConfig[] = [
        { id: 'marcus', x: 112, y: 446, angle: 0 },
        { id: 'houston', x: 112, y: 534, angle: 0 },
        { id: 'skye', x: 86, y: 490, angle: 0 },
      ];
      this.host.syncPartyAllies(spawns);
      return;
    }

    const spawns: PartySpawnConfig[] = [
      {
        id: 'marcus',
        x: 280,
        y: 286,
        angle: 0.1,
        customProfile: { name: 'Marcus', accentColor: '#38bdf8', accentHex: 0x38bdf8, textureKey: 'char_marcus', combatCapable: false },
      },
      {
        id: 'houston',
        x: 280,
        y: 414,
        angle: -0.1,
        customProfile: { name: 'Houston', accentColor: '#e2e8f0', accentHex: 0xe2e8f0, textureKey: 'char_houston', combatCapable: false },
      },
      {
        id: 'skye',
        x: 210,
        y: 350,
        angle: 0,
        customProfile: { name: 'Skye', accentColor: '#c084fc', accentHex: 0xc084fc, textureKey: 'char_skye', combatCapable: false },
      },
      {
        id: 'npc_dex',
        x: 842,
        y: 350,
        angle: 0,
        customProfile: { name: 'Dexter DeShawn', accentColor: '#fbbf24', accentHex: 0xfbbf24, textureKey: 'char_dex', combatCapable: false },
      },
      {
        id: 'npc_guest_1',
        x: 392,
        y: 468,
        angle: -Math.PI * 0.5,
        customProfile: { name: 'Associate', accentColor: '#94a3b8', accentHex: 0x94a3b8, textureKey: 'char_penthouse_guest', combatCapable: false },
      },
      {
        id: 'npc_guest_2',
        x: 470,
        y: 468,
        angle: -Math.PI * 0.45,
        customProfile: { name: 'Associate', accentColor: '#94a3b8', accentHex: 0x94a3b8, textureKey: 'char_penthouse_guest', combatCapable: false },
      },
    ];
    this.host.syncPartyAllies(spawns);
  }

  private createZoneFxRenderer(zoneId: string): void {
    const { scene } = this.host;
    if (typeof scene.add?.graphics !== 'function') return;

    this.fxGfx = scene.add.graphics().setDepth(14);
    this.transientObjects.push(this.fxGfx);
    this.renderZoneFx(zoneId);

    if (typeof scene.events?.on === 'function') {
      this.tickHandler = (_time: number, deltaMs: number) => {
        this.animTime += Math.min(0.05, deltaMs / 1000);
        this.renderZoneFx(zoneId);
      };
      scene.events.on('update', this.tickHandler);
    }
  }

  private renderZoneFx(zoneId: string): void {
    const g = this.fxGfx;
    if (!g) return;
    g.clear();

    if (zoneId === 'all_foods_factory') {
      // Industrial hazard stripe lanes & pulsing Maelstrom crimson ceiling strobes
      const strobe = 0.08 + 0.07 * Math.sin(this.animTime * 5.2);
      g.fillStyle(0xff2a4b, strobe);
      g.fillRect(668, 390, 756, 200);
      g.fillStyle(0xff5a1f, strobe * 1.15);
      g.fillRect(1448, 350, 660, 280);
      g.lineStyle(1.5, 0xfbbf24, 0.25);
      g.strokeRect(1940, 420, 136, 140);
      return;
    }

    // Dex Penthouse: sweeping panoramic Medical Center megacity skyline outside the east glass!
    for (let i = 0; i < 6; i++) {
      g.fillStyle(i % 2 === 0 ? 0x00f0ff : 0xf43f8e, 0.045 + i * 0.012);
      g.fillRect(938 + i * 38, 0, 240 - i * 28, 700);
    }

    const towers: Array<[number, number, number, number]> = [
      [84, 52, 120, 0x38bdf8],
      [205, 62, 165, 0xc084fc],
      [350, 78, 195, 0xfbbf24],
      [496, 56, 150, 0xf43f8e],
      [618, 48, 118, 0x00f0ff],
    ];
    for (const [ty, halfH, depth, col] of towers) {
      const tx = 1180 - depth;
      g.fillStyle(0x090e1c, 0.92);
      g.fillRect(tx, ty - halfH, depth + 20, halfH * 2);
      g.lineStyle(1.6, col, 0.65);
      g.strokeRect(tx, ty - halfH, depth + 20, halfH * 2);
      const glint = 0.55 + 0.45 * Math.sin(this.animTime * 2.2 + ty * 0.02);
      g.fillStyle(col, 0.78 * glint);
      g.fillCircle(tx + 8, ty, 3.5);
      for (let wy = ty - halfH + 10; wy < ty + halfH - 8; wy += 12) {
        g.fillStyle(col, 0.34);
        g.fillRect(tx + 18, wy, 12, 3);
        g.fillRect(tx + 40, wy + 4, 10, 3);
      }
    }

    // Distant passing AV headlights gliding past the 58th-floor window
    const avY = ((this.animTime * 88) % 760) - 30;
    g.fillStyle(0xfbbf24, 0.85);
    g.fillRect(962, avY, 5, 16);
    g.fillStyle(0xff2a4b, 0.75);
    g.fillRect(1008, 700 - avY, 5, 14);
  }

  private cleanupVisuals(): void {
    if (this.tickHandler && typeof this.host.scene.events?.off === 'function') {
      this.host.scene.events.off('update', this.tickHandler);
    }
    this.tickHandler = null;
    for (const obj of this.transientObjects) {
      if (obj && typeof obj.destroy === 'function') obj.destroy();
    }
    this.transientObjects = [];
    this.fxGfx = null;
  }
}
