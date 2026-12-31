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
  buildGrandIllusionLandmarkDialogue,
  buildJoytoy1Dialogue,
  buildJoytoy2Dialogue,
  buildJoytoy3Dialogue,
  buildMedicalCenterCodecHotkeyDialogue,
  buildMedicalCenterIntroDialogue,
  buildPrincessSoldiersConfrontationDialogue,
  type InterviewJoytoysCallbacks,
} from '@/data/dialogues/interviewJoytoysDialogues';
import {
  describePrincessWarningTone,
  getInterviewedJoytoyCount,
  getInterviewJoytoysObjectiveText,
  hasInterviewedJoytoy,
  type JoytoyId,
} from './interviewJoytoysRules';
import { INTERVIEW_JOYTOYS_LEVEL_DEFINITION } from './interviewJoytoysMapData';

interface SkywayStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  color: number;
  dir: 1 | -1;
}

export class InterviewJoytoysController implements LevelController {
  private host: LevelHostContext;
  private callbacks: InterviewJoytoysCallbacks;

  private animTime = 0;
  private streetBgGfx: Phaser.GameObjects.Graphics | null = null;
  private skywayFxGfx: Phaser.GameObjects.Graphics | null = null;
  private skywayStreaks: SkywayStreak[] = [];
  private transientObjects: Phaser.GameObjects.GameObject[] = [];
  private tickHandler: ((_time: number, deltaMs: number) => void) | null = null;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.callbacks = {
      onJoytoyInterviewed: (id) => this.handleJoytoyInterviewed(id),
      onPrincessWarningResolved: (tone) => this.handlePrincessWarningResolved(tone),
    };

    this.initSkywayStreaks();

    this.host.scene.events?.once?.(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupVisuals();
    });
  }

  private initSkywayStreaks(): void {
    this.skywayStreaks = [];
    const colors = [0x00f0ff, 0xd946ef, 0xfbbf24, 0xf43f8e, 0x2dd4bf];
    for (let i = 0; i < 16; i++) {
      const northbound = i % 2 === 0;
      this.skywayStreaks.push({
        x: northbound ? 1300 + ((i * 7) % 24) : 1344 + ((i * 9) % 24),
        y: (i * 73) % 980,
        len: 44 + ((i * 17) % 54),
        speed: 390 + ((i * 41) % 240),
        color: colors[i % colors.length],
        dir: northbound ? -1 : 1,
      });
    }
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation(
      'act2_interview_joytoys',
      INTERVIEW_JOYTOYS_LEVEL_DEFINITION.defaultZoneId,
    );
    state.setFlag('notreDame.mitchLost', true);
    state.setFlag('ep8.completed', true);
    state.setFlag('ep9.completed', true);
    state.setFlag('act2.lead.princessUnlocked', true);

    if (state.getFlag('act2.done.interview_joytoys')) {
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      this.host.refreshHUD();
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
      return;
    }

    if (!fromSave && !state.getFlag('ep10b.introDone') && !dialogue.isOpen()) {
      state.setFlag('ep10b.introDone', true);
      state.addEvidence('ep10b_medical_center_pulse');
      state.snapshotCheckpoint();
      this.host.saveManager.save(state.serialize());
      dialogue.enqueue(buildMedicalCenterIntroDialogue());
    }
  }

  onZoneEntered(zoneId: string): void {
    const { state, combat } = this.host;
    state.setCurrentLocation('act2_interview_joytoys', zoneId);
    this.host.setTurret(null);
    this.host.clearEnemies();
    this.cleanupVisuals();

    this.createMedicalCenterFxRenderers();
    this.syncMedicalCenterCast(Boolean(state.getFlag('ep10b.soldiersSpawned')));

    this.host.setPhase(state.getFlag('act2.done.interview_joytoys') ? 'victory' : 'explore');
    eventBus.emit('audio:mode', {
      mode: state.getFlag('act2.done.interview_joytoys') ? 'victory' : 'baystate_streets',
    });

    combat.clearTransient();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  onUpdate(_dt: number, _zoneId: string): void {
    // Zero-combat atmospheric strip
  }

  onPlayerFire(_zoneId: string): boolean {
    // Zero-combat investigation episode — weapons stay holstered on Medical Center strip
    return true;
  }

  getObjectiveText(): string {
    return getInterviewJoytoysObjectiveText(this.host.state);
  }

  onCallCodec(): void {
    if (this.host.dialogue.isOpen() || this.host.cutscene.isActive()) return;
    this.host.dialogue.enqueue(buildMedicalCenterCodecHotkeyDialogue());
  }

  getInteractables(_zoneId: string): InteractableRuntime[] {
    const { state, dialogue } = this.host;
    if (this.host.getPhase() === 'cutscene') return [];

    const list: InteractableRuntime[] = [
      {
        id: 'inspect_grand_illusion',
        x: 1034,
        y: 176,
        radius: 92,
        label: 'INSPECT THE GRAND ILLUSION',
        badge: 'LANDMARK',
        throughGlass: true,
        highlightColor: 0xd946ef,
        action: () => dialogue.enqueue(buildGrandIllusionLandmarkDialogue()),
      },
      {
        id: 'interview_joytoy_1',
        x: 560,
        y: 266,
        radius: 86,
        label: hasInterviewedJoytoy(state, 'joytoy_1')
          ? 'JOYTOY [CORNER STRIP] (INTERVIEWED)'
          : 'INTERVIEW JOYTOY (CORNER STRIP)',
        badge: hasInterviewedJoytoy(state, 'joytoy_1') ? 'DONE ✓' : 'ASK',
        highlightColor: 0xf43f8e,
        action: () => dialogue.enqueue(buildJoytoy1Dialogue(this.callbacks)),
      },
      {
        id: 'interview_joytoy_2',
        x: 1085,
        y: 716,
        radius: 86,
        label: hasInterviewedJoytoy(state, 'joytoy_2')
          ? 'JOYTOY [CLUB ALLEY] (INTERVIEWED)'
          : 'INTERVIEW JOYTOY (CLUB ALLEY)',
        badge: hasInterviewedJoytoy(state, 'joytoy_2') ? 'DONE ✓' : 'ASK',
        highlightColor: 0x00f0ff,
        action: () => dialogue.enqueue(buildJoytoy2Dialogue(this.callbacks)),
      },
      {
        id: 'interview_joytoy_3',
        x: 1560,
        y: 274,
        radius: 86,
        label: hasInterviewedJoytoy(state, 'joytoy_3')
          ? 'JOYTOY [SKYWAY PLAZA] (INTERVIEWED)'
          : 'INTERVIEW JOYTOY (SKYWAY PLAZA)',
        badge: hasInterviewedJoytoy(state, 'joytoy_3') ? 'DONE ✓' : 'ASK',
        highlightColor: 0xc084fc,
        action: () => dialogue.enqueue(buildJoytoy3Dialogue(this.callbacks)),
      },
    ];

    if (state.getFlag('act2.done.interview_joytoys')) {
      list.push(
        {
          id: 'open_map_from_medcenter',
          x: this.host.getPlayer().x,
          y: this.host.getPlayer().y,
          radius: 130,
          label: 'OPEN BAYSTATE CITY MAP',
          badge: 'MAP',
          throughGlass: true,
          highlightColor: 0x00f0ff,
          action: () =>
            eventBus.emit('map:open', {
              debugPreview: false,
              returnMusicMode: 'baystate_streets',
            }),
        },
      );
    }

    return list;
  }

  onEnemyKilled(_enemy: Enemy): void {
    // Non-combat episode
  }

  onTurretDestroyed(): void {
    // Non-combat episode
  }

  onRestartEncounter(): void {
    this.host.getPlayer().setPosition(220, 490);
    this.host.refreshHUD();
  }

  getVictorySummary(): VictorySummaryData {
    const { state } = this.host;
    const stats = state.getStats();
    const bothDone =
      Boolean(state.getFlag('act2.done.dex_robot')) &&
      Boolean(state.getFlag('act2.done.interview_joytoys'));
    return {
      levelId: 'act2_interview_joytoys',
      title: 'EPISODE 10B COMPLETE — MEDICAL CENTER: STREET INQUIRIES',
      nextLeadTitle: bothDone
        ? 'NEW PING FROM DEX: SHORT CIRCUIT UNLOCKED'
        : 'RETURN TO BAYSTATE CITY HOLOMAP',
      debriefParagraph:
        'Walking the rain-drenched skyscraper promenade of Medical Center gave the crew a firsthand look at Baystate City’s pulse—and why Princess commands fierce street loyalty after killing the abusive Back Alley Brawlers boss. None of the Joytoys gave up Princess’s address, but asking around put the Renegades squarely on her radar when three sharp, armed former-Joytoy enforcers stepped out of the rain to warn them off the block.',
      highlights: [
        {
          label: 'JOYTOYS INTERVIEWED',
          value: '3/3 — Learned about Princess’s protection tax, Back Alley Brawlers & the Tong',
        },
        {
          label: 'PRINCESS’S ENFORCERS',
          value: describePrincessWarningTone(state),
        },
        {
          label: 'BAYSTATE MAP STATUS',
          value: bothDone
            ? 'Both starter leads done — Dex’s Short Circuit tip is live on the Map!'
            : 'Northside Flathead heist (Dex) still live on the Baystate City Holomap',
        },
      ],
      evidenceFound: state.getEvidenceCount('act2_interview_joytoys'),
      evidenceTotal: state.getTotalEvidenceForLevel('act2_interview_joytoys'),
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      openBaystateMap: true,
      nextLevelLabel: 'OPEN BAYSTATE CITY MAP ▶',
    };
  }

  // =========================================================================
  // INTERVIEW TRACKING & PRINCESS SOLDIERS WARNING SEQUENCE
  // =========================================================================

  private handleJoytoyInterviewed(id: JoytoyId): void {
    const { state, dialogue } = this.host;
    state.setFlag(`ep10b.talked.${id}`, true);

    const count = getInterviewedJoytoyCount(state);
    if (count === 1) {
      state.addEvidence('ep10b_princess_protection');
    }

    state.snapshotCheckpoint();
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();

    // Once all 3 Joytoys have been interviewed, Princess's armed enforcers roll in!
    if (count >= 3 && !state.getFlag('ep10b.soldiersSpawned')) {
      state.setFlag('ep10b.soldiersSpawned', true);
      const p = this.host.getPlayer();
      this.host.scatterCrowd?.(p.x, p.y, 320);
      this.syncMedicalCenterCast(true);
      dialogue.enqueue(buildPrincessSoldiersConfrontationDialogue(this.callbacks));
    }
  }

  private handlePrincessWarningResolved(tone: 'direct' | 'calm'): void {
    const { state } = this.host;
    state.setFlag('act2.princessWarningTone', tone);
    state.setFlag('act2.done.interview_joytoys', true);
    state.setFlag('act2.currentDistrict', 'medical_center');
    state.addEvidence('ep10b_princess_warning');
    state.markLevelCompleted('act2_interview_joytoys');

    const bothDone = Boolean(state.getFlag('act2.done.dex_robot'));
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

  private syncMedicalCenterCast(includePrincessSoldiers: boolean): void {
    const spawns: PartySpawnConfig[] = [
      {
        id: 'marcus',
        x: 184,
        y: 224,
        angle: 0,
        customProfile: { name: 'Marcus', accentColor: '#38bdf8', accentHex: 0x38bdf8, textureKey: 'char_marcus', combatCapable: false },
      },
      {
        id: 'houston',
        x: 184,
        y: 292,
        angle: 0,
        customProfile: { name: 'Houston', accentColor: '#e2e8f0', accentHex: 0xe2e8f0, textureKey: 'char_houston', combatCapable: false },
      },
      {
        id: 'skye',
        x: 138,
        y: 256,
        angle: 0,
        customProfile: { name: 'Skye', accentColor: '#c084fc', accentHex: 0xc084fc, textureKey: 'char_skye', combatCapable: false },
      },
      {
        id: 'npc_joytoy_1',
        x: 560,
        y: 266,
        angle: Math.PI * 0.5,
        customProfile: { name: 'Joytoy', accentColor: '#f43f8e', accentHex: 0xf43f8e, textureKey: 'char_joytoy_1', combatCapable: false },
      },
      {
        id: 'npc_joytoy_2',
        x: 1085,
        y: 716,
        angle: -Math.PI * 0.5,
        customProfile: { name: 'Joytoy', accentColor: '#00f0ff', accentHex: 0x00f0ff, textureKey: 'char_joytoy_2', combatCapable: false },
      },
      {
        id: 'npc_joytoy_3',
        x: 1560,
        y: 274,
        angle: Math.PI * 0.5,
        customProfile: { name: 'Joytoy', accentColor: '#c084fc', accentHex: 0xc084fc, textureKey: 'char_joytoy_3', combatCapable: false },
      },
    ];

    if (includePrincessSoldiers) {
      const p = this.host.getPlayer();
      const baseX = Math.max(240, Math.min(1720, p.x));
      const baseY = Math.max(260, Math.min(720, p.y));
      spawns.push(
        {
          id: 'npc_psoldier_1',
          x: baseX - 78,
          y: baseY + 56,
          angle: -Math.PI * 0.25,
          customProfile: { name: 'Princess Enforcer', accentColor: '#f43f8e', accentHex: 0xf43f8e, textureKey: 'char_princess_soldier', combatCapable: false },
        },
        {
          id: 'npc_psoldier_2',
          x: baseX + 78,
          y: baseY + 56,
          angle: -Math.PI * 0.75,
          customProfile: { name: 'Princess Enforcer', accentColor: '#f43f8e', accentHex: 0xf43f8e, textureKey: 'char_princess_soldier', combatCapable: false },
        },
        {
          id: 'npc_psoldier_3',
          x: baseX,
          y: baseY + 92,
          angle: -Math.PI * 0.5,
          customProfile: { name: 'Princess Enforcer', accentColor: '#f43f8e', accentHex: 0xf43f8e, textureKey: 'char_princess_soldier', combatCapable: false },
        },
      );
    }

    this.host.syncPartyAllies(spawns);
  }

  private createMedicalCenterFxRenderers(): void {
    const { scene } = this.host;
    if (typeof scene.add?.graphics !== 'function') return;

    this.streetBgGfx = scene.add.graphics().setDepth(14);
    this.skywayFxGfx = scene.add.graphics().setDepth(44);
    this.transientObjects.push(this.streetBgGfx, this.skywayFxGfx);
    this.renderMedicalCenterAtmosphere();

    if (typeof scene.events?.on === 'function') {
      this.tickHandler = (_time: number, deltaMs: number) => {
        const dt = Math.min(0.05, deltaMs / 1000);
        this.animTime += dt;
        for (const s of this.skywayStreaks) {
          s.y += s.speed * s.dir * dt;
          if (s.dir === -1 && s.y + s.len < -40) s.y = 1020;
          if (s.dir === 1 && s.y - s.len > 1020) s.y = -40;
        }
        this.renderMedicalCenterAtmosphere();
      };
      scene.events.on('update', this.tickHandler);
    }
  }

  private renderMedicalCenterAtmosphere(): void {
    const bg = this.streetBgGfx;
    const sky = this.skywayFxGfx;
    if (!bg || !sky) return;
    bg.clear();
    sky.clear();

    // Boulevard neon curb lines & crosswalk stripes
    bg.fillStyle(0xfbbf24, 0.24);
    for (let x = 90; x < 1880; x += 72) {
      bg.fillRect(x, 488, 36, 4);
    }
    bg.fillStyle(0xd946ef, 0.26);
    bg.fillRect(42, 326, 1876, 3);
    bg.fillStyle(0x00f0ff, 0.26);
    bg.fillRect(42, 651, 1876, 3);

    // Wet neon holo-billboard floor puddles
    const pulse = 0.08 + 0.04 * Math.sin(this.animTime * 3.1);
    bg.fillStyle(0xd946ef, pulse * 1.2);
    bg.fillRect(920, 126, 230, 198);
    bg.fillStyle(0x00f0ff, pulse);
    bg.fillRect(975, 656, 220, 198);
    bg.fillStyle(0xf43f8e, pulse);
    bg.fillRect(460, 126, 200, 198);

    // Overhead Baystate Skyway Central Corridor (x: 1286..1382)
    sky.fillStyle(0x050914, 0.48);
    sky.fillRect(1286, 0, 96, 980);
    sky.lineStyle(2, 0x00f0ff, 0.58);
    sky.lineBetween(1286, 0, 1286, 980);
    sky.lineBetween(1382, 0, 1382, 980);

    for (const s of this.skywayStreaks) {
      sky.fillStyle(s.color, 0.76);
      sky.fillRect(s.x, s.y, 4, s.len);
      sky.fillStyle(0xffffff, 0.55);
      sky.fillRect(s.x + 1, s.dir === -1 ? s.y : s.y + s.len - 8, 2, 8);
    }

    // Passing Trauma Team AV-4 strobe cruising high above Medical Center
    const avX = ((this.animTime * 190) % 2100) - 70;
    sky.fillStyle(0x2dd4bf, 0.14);
    sky.fillCircle(avX, 490, 48);
    sky.fillStyle(0x0f172a, 0.85);
    sky.fillRect(avX - 18, 482, 36, 16);
    sky.lineStyle(1.5, 0x2dd4bf, 0.9);
    sky.strokeRect(avX - 18, 482, 36, 16);
    const strobe = Math.sin(this.animTime * 11) > 0;
    sky.fillStyle(strobe ? 0xff2a4b : 0x2dd4bf, 0.95);
    sky.fillCircle(avX, 490, 3.2);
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
    this.streetBgGfx = null;
    this.skywayFxGfx = null;
  }
}
