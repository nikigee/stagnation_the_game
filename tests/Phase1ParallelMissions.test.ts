import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Math: {
      Linear: (a: number, b: number, t: number) => a + (b - a) * t,
      Clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v)),
    },
    Scenes: {
      Events: {
        SHUTDOWN: 'shutdown',
      },
    },
  },
}));

import { CampaignState } from '@/core/CampaignState';
import { SaveManager } from '@/core/SaveManager';
import type { StorageLike } from '@/core/SettingsManager';
import { eventBus } from '@/core/EventBus';
import { pointInRect } from '@/core/Geometry';
import type { DialogueNode, EnemyType, LevelPhase } from '@/core/Types';
import type { Enemy } from '@/entities/Enemy';
import type { PartyAlly } from '@/entities/PartyAlly';
import type { LevelHostContext, PartySpawnConfig } from '@/levels/LevelRegistry';
import { DialogueSystem } from '@/systems/DialogueSystem';
import { EVIDENCE_LIST, LORE_ENTRIES } from '@/data/evidence';
import { getChapterMeta } from '@/data/campaign';
import { getActiveBaystatePins } from '@/data/baystateMapData';
import { FlatheadController } from '@/levels/flathead/FlatheadController';
import { FLATHEAD_LEVEL_DEFINITION } from '@/levels/flathead/flatheadMapData';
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
} from '@/data/dialogues/flatheadDialogues';
import { InterviewJoytoysController } from '@/levels/interviewJoytoys/InterviewJoytoysController';
import { INTERVIEW_JOYTOYS_LEVEL_DEFINITION } from '@/levels/interviewJoytoys/interviewJoytoysMapData';
import {
  buildGrandIllusionLandmarkDialogue,
  buildJoytoy1Dialogue,
  buildJoytoy2Dialogue,
  buildJoytoy3Dialogue,
  buildMedicalCenterCodecHotkeyDialogue,
  buildMedicalCenterIntroDialogue,
  buildPrincessSoldiersConfrontationDialogue,
} from '@/data/dialogues/interviewJoytoysDialogues';

function walkNodes(nodes: DialogueNode[], visit: (node: DialogueNode) => void): void {
  for (const node of nodes) {
    visit(node);
    for (const ch of node.choices ?? []) {
      if (ch.next) walkNodes(ch.next, visit);
    }
  }
}

function extractText(nodes: DialogueNode[]): string {
  const parts: string[] = [];
  walkNodes(nodes, (node) => {
    parts.push(node.speaker, node.freq ?? '', node.text);
    for (const c of node.choices ?? []) {
      parts.push(c.label, c.badge ?? '');
    }
  });
  return parts.join('\n');
}

function createHostStub(state: CampaignState) {
  const storageMap = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (k) => storageMap.get(k) ?? null,
    setItem: (k, v) => storageMap.set(k, v),
    removeItem: (k) => storageMap.delete(k),
  };
  const saveManager = new SaveManager(storage);
  const dialogue = new DialogueSystem(state);

  let phase: LevelPhase = 'explore';
  const allies = new Map<string, PartyAlly>();
  const enemies: Array<{ id: string; type: EnemyType; x: number; y: number; hp: number; maxHp: number; alive: boolean }> = [];
  const audioModes: string[] = [];
  const openedModals: Array<{ id: string; data?: unknown }> = [];
  const transitions: Array<{ zoneId: string; x: number; y: number }> = [];

  const unsubAudio = eventBus.on('audio:mode', ({ mode }) => audioModes.push(mode));
  const unsubModal = eventBus.on('modal:open', (p) => openedModals.push(p));

  const player = {
    x: 148,
    y: 490,
    setPosition: vi.fn((nx: number, ny: number) => {
      player.x = nx;
      player.y = ny;
    }),
    setDragMode: vi.fn(),
    syncWeaponTexture: vi.fn(),
  };

  const makeMockGfx = () => {
    const obj: Record<string, unknown> = {
      setDepth: () => obj,
      clear: () => obj,
      lineStyle: () => obj,
      lineBetween: () => obj,
      fillStyle: () => obj,
      fillRect: () => obj,
      fillRoundedRect: () => obj,
      fillTriangle: () => obj,
      fillCircle: () => obj,
      strokeCircle: () => obj,
      strokeRect: () => obj,
      strokeRoundedRect: () => obj,
      destroy: vi.fn(),
    };
    return obj;
  };

  const host: LevelHostContext = {
    scene: {
      events: { once: vi.fn(), on: vi.fn(), off: vi.fn() },
      add: { graphics: vi.fn(() => makeMockGfx()) },
    } as unknown as LevelHostContext['scene'],
    state,
    saveManager,
    dialogue,
    combat: {
      clearTransient: vi.fn(),
      spawnFloatingText: vi.fn(),
      spawnSparks: vi.fn(),
      spawnDecal: vi.fn(),
      shake: vi.fn(),
    } as unknown as LevelHostContext['combat'],
    cutscene: { isActive: () => false, start: vi.fn() } as unknown as LevelHostContext['cutscene'],
    getPlayer: () => player as unknown as ReturnType<LevelHostContext['getPlayer']>,
    getZoneId: () => state.getCurrentZoneId(),
    getPhase: () => phase,
    setPhase: (next: LevelPhase) => {
      phase = next;
    },
    transitionZone: vi.fn((zoneId: string, x: number, y: number) => {
      transitions.push({ zoneId, x, y });
      state.setCurrentLocation(state.getCurrentLevelId(), zoneId);
      player.x = x;
      player.y = y;
    }),
    rebuildZoneWallsAndProps: vi.fn(),
    spawnEnemy: (id: string, type: EnemyType, x: number, y: number) => {
      const e = { id, type, x, y, hp: 310, maxHp: 310, alive: true };
      enemies.push(e);
      return e as unknown as Enemy;
    },
    clearEnemies: vi.fn(() => {
      enemies.length = 0;
    }),
    getEnemies: () => enemies as unknown as Enemy[],
    setTurret: vi.fn(),
    getTurret: () => null,
    syncPartyAllies: (spawns: PartySpawnConfig[]) => {
      allies.clear();
      for (const s of spawns) {
        allies.set(s.id, {
          x: s.x,
          y: s.y,
          setPosition: vi.fn(),
          setRotation: vi.fn(),
          sprite: { setAlpha: vi.fn(), setVisible: vi.fn() },
          profile: {
            name: s.customProfile?.name ?? s.id,
            accentHex: s.customProfile?.accentHex ?? 0xffffff,
            textureKey: s.customProfile?.textureKey ?? `char_${s.id}`,
            combatCapable: s.customProfile?.combatCapable ?? true,
          },
        } as unknown as PartyAlly);
      }
    },
    getPartyAllies: () => allies,
    refreshHUD: vi.fn(),
    setCameraOverride: vi.fn(),
    clearCameraOverride: vi.fn(),
    setRainOverride: vi.fn(),
  };

  return {
    host,
    dialogue,
    player,
    allies,
    enemies,
    transitions,
    getPhase: () => phase,
    audioModes,
    openedModals,
    cleanup: () => {
      unsubAudio();
      unsubModal();
    },
  };
}

describe('Act II Phase 1 Parallel Missions (Ep. 10A Flathead & Ep. 10B Medical Center Street Inquiries)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces canon beats, Dex window speech, Princess Takeover lore, anti-spoiler rules, and Skye brevity', () => {
    const flatheadCb = {
      onStartRoyceBoss: vi.fn(),
      onGrabFlathead: vi.fn(),
      onCompleteDexMeeting: vi.fn(),
    };
    const joytoyCb = {
      onJoytoyInterviewed: vi.fn(),
      onPrincessWarningResolved: vi.fn(),
    };

    const allNodes: DialogueNode[] = [
      ...buildAllFoodsIntroDialogue(),
      ...buildRoyceConfrontationDialogue(flatheadCb),
      ...buildRoyceDefeatedDialogue(),
      ...buildFlatheadPickupDialogue(flatheadCb),
      ...buildDexPenthouseArrivalDialogue(),
      ...buildPenthouseGuestDialogue(),
      ...buildPenthouseWindowDialogue(),
      ...buildDexPenthouseSpeechDialogue(flatheadCb),
      ...buildFlatheadCodecHotkeyDialogue(),
      ...buildMedicalCenterIntroDialogue(),
      ...buildGrandIllusionLandmarkDialogue(),
      ...buildJoytoy1Dialogue(joytoyCb),
      ...buildJoytoy2Dialogue(joytoyCb),
      ...buildJoytoy3Dialogue(joytoyCb),
      ...buildPrincessSoldiersConfrontationDialogue(joytoyCb),
      ...buildMedicalCenterCodecHotkeyDialogue(),
    ];

    const text = extractText(allNodes);
    const ep10aEv = EVIDENCE_LIST.filter((e) => e.levelId === 'act2_flathead');
    const ep10bEv = EVIDENCE_LIST.filter((e) => e.levelId === 'act2_interview_joytoys');
    const ep10Lore = LORE_ENTRIES.filter((l) =>
      ['flathead_bot', 'back_alley_brawlers', 'grand_illusion_club'].includes(l.id),
    );

    expect(getChapterMeta('act2_flathead')?.episodeBadge).toBe('EP. 10A');
    expect(getChapterMeta('act2_interview_joytoys')?.episodeBadge).toBe('EP. 10B');
    expect(ep10aEv).toHaveLength(3);
    expect(ep10bEv).toHaveLength(3);
    expect(ep10Lore).toHaveLength(3);

    const combined = `${text}\n${[...ep10aEv, ...ep10bEv].map((e) => e.detail).join('\n')}\n${ep10Lore.map((l) => l.summary).join('\n')}`;

    // Exact creator canon speech & lore anchors
    expect(combined).toContain('Gang violence, crazies living on the street, no jobs worth a damn.');
    expect(combined).toContain('None of that reaches down there in their shadow.');
    expect(combined).toContain('ROYCE');
    expect(combined).toContain('Flathead');
    expect(combined).toContain('Back Alley Brawlers');
    expect(combined).toContain('Slaughterhouse');
    expect(combined).toContain('The Grand Illusion');

    // Strict Act II Phase 1 anti-spoiler firewall
    const forbidden = [
      'olympus',
      'high council',
      'black triangle',
      'athena 2.0',
      'pondsmith',
      'melina',
      'project singularity',
      'cai zheng',
      'bay state city',
      'eurocredit',
      '€',
    ];
    for (const term of forbidden) {
      expect(combined.toLowerCase()).not.toContain(term);
    }

    // Skye remains deliberately quiet across both missions
    let skyeNodes = 0;
    walkNodes(allNodes, (n) => {
      if (n.speaker === 'SKYE') skyeNodes++;
    });
    expect(skyeNodes).toBeLessThanOrEqual(3);
  });

  it('validates All-Foods Factory, Dex Penthouse, and Medical Center geometry & clear pathways', () => {
    const z1 = FLATHEAD_LEVEL_DEFINITION.zones.all_foods_factory;
    const z2 = FLATHEAD_LEVEL_DEFINITION.zones.dex_penthouse;
    const z3 = INTERVIEW_JOYTOYS_LEVEL_DEFINITION.zones.medical_center_strip;

    for (const [zone, pts] of [
      [
        z1,
        [z1.defaultSpawn, { x: 650, y: 490 }, { x: 1430, y: 490 }, { x: 1945, y: 490 }],
      ],
      [z2, [z2.defaultSpawn, { x: 600, y: 350 }, { x: 820, y: 350 }]],
      [z3, [z3.defaultSpawn, { x: 560, y: 266 }, { x: 1085, y: 716 }, { x: 1560, y: 274 }]],
    ] as const) {
      const solid = zone.walls.filter((w) => !w.doorFlag);
      for (const pt of pts) {
        expect(
          solid.some((w) => pointInRect(pt.x, pt.y, w)),
          `Point (${pt.x}, ${pt.y}) in ${zone.id} should be unobstructed`,
        ).toBe(false);
      }
    }
  });

  it('completes Ep. 10A (All-Foods -> Royce -> Dex Penthouse) and Ep. 10B (3 Joytoys -> Princess Enforcers) to unlock Short Circuit on the live Holomap', () => {
    const state = new CampaignState();
    state.reset('act2_baystate_arrival');
    state.setFlag('ep9.completed', true);
    state.setFlag('act2.lead.dexUnlocked', true);
    state.setFlag('act2.lead.princessUnlocked', true);

    // Initially BOTH Ep. 10A and Ep. 10B pins are live and directly launchable!
    const startPins = getActiveBaystatePins(state, { debugPreview: false });
    expect(startPins.map((p) => p.targetLevelId)).toEqual([
      'act2_flathead',
      'act2_interview_joytoys',
    ]);

    // 1. Play Ep. 10A: All-Foods -> Royce -> Flathead -> Dex Penthouse
    state.advanceToChapter('act2_flathead', 'all_foods_factory');
    const stubA = createHostStub(state);
    const flathead = new FlatheadController(stubA.host);
    flathead.onZoneEntered('all_foods_factory');
    flathead.onLevelStart(false);
    while (stubA.dialogue.isOpen()) stubA.dialogue.advance();

    // Clear Loading Bay + Conveyor guards, then breach Back Vault -> ROYCE!
    for (const e of stubA.enemies) {
      e.alive = false;
      flathead.onEnemyKilled(e as unknown as Enemy);
    }
    stubA.player.x = 1380;
    flathead.onUpdate(0.016, 'all_foods_factory');
    expect(state.getFlag('ep10a.vaultTriggered')).toBe(true);
    expect(flathead.getBossBar()?.name).toBe('ROYCE');
    while (stubA.dialogue.isOpen()) stubA.dialogue.advance();

    // Drop Royce & vault squad
    for (const e of stubA.enemies) {
      if (e.alive) {
        e.alive = false;
        flathead.onEnemyKilled(e as unknown as Enemy);
      }
    }
    expect(state.getFlag('ep10a.royceDefeated')).toBe(true);
    expect(flathead.getBossBar()).toBeNull();
    while (stubA.dialogue.isOpen()) stubA.dialogue.advance();

    // Secure Flathead crate -> transitions to Dex's Penthouse!
    const crate = flathead
      .getInteractables('all_foods_factory')
      .find((i) => i.id === 'grab_flathead_crate');
    expect(crate).toBeDefined();
    crate!.action();
    while (stubA.dialogue.isOpen()) stubA.dialogue.advance();
    expect(stubA.transitions[0]?.zoneId).toBe('dex_penthouse');

    flathead.onZoneEntered('dex_penthouse');
    expect(flathead.onPlayerFire('dex_penthouse')).toBe(true); // peaceful penthouse
    while (stubA.dialogue.isOpen()) stubA.dialogue.advance();

    // Deliver Flathead to Dex -> +$1,500 & Victory modal with openBaystateMap!
    const creditsBefore = state.getCredits();
    const dexInteract = flathead
      .getInteractables('dex_penthouse')
      .find((i) => i.id === 'talk_dex_penthouse');
    expect(dexInteract).toBeDefined();
    dexInteract!.action();
    while (stubA.dialogue.isOpen()) {
      const cur = stubA.dialogue.getCurrent();
      if (cur?.choices && cur.choices.length > 0) stubA.dialogue.choose(0);
      else stubA.dialogue.advance();
    }
    expect(state.getFlag('act2.done.dex_robot')).toBe(true);
    expect(state.getCredits()).toBe(creditsBefore + 1500);
    expect(flathead.getVictorySummary().openBaystateMap).toBe(true);
    stubA.cleanup();

    // After only 10A is done: Dex pin gone, Princess pin still live, Short Circuit NOT unlocked yet
    const midPins = getActiveBaystatePins(state, { debugPreview: false });
    expect(midPins.map((p) => p.id)).toEqual(['pin_act2_princess_lead']);

    // 2. Play Ep. 10B: Medical Center Street Inquiries (Zero combat!)
    state.advanceToChapter('act2_interview_joytoys', 'medical_center_strip');
    const stubB = createHostStub(state);
    const joytoys = new InterviewJoytoysController(stubB.host);
    joytoys.onZoneEntered('medical_center_strip');
    joytoys.onLevelStart(false);
    expect(joytoys.onPlayerFire('medical_center_strip')).toBe(true);
    while (stubB.dialogue.isOpen()) stubB.dialogue.advance();

    // Interview all 3 Joytoys -> spawns 3 Princess Enforcers & triggers warning!
    for (const id of ['interview_joytoy_1', 'interview_joytoy_2', 'interview_joytoy_3']) {
      const item = joytoys.getInteractables('medical_center_strip').find((i) => i.id === id);
      expect(item).toBeDefined();
      item!.action();
      while (stubB.dialogue.isOpen()) {
        const cur = stubB.dialogue.getCurrent();
        if (cur?.choices && cur.choices.length > 0) {
          stubB.dialogue.choose(0); // DIRECT reply to Princess Enforcers
        } else {
          stubB.dialogue.advance();
        }
      }
    }
    expect(stubB.allies.has('npc_psoldier_1')).toBe(true);
    expect(state.getFlag('act2.princessWarningTone')).toBe('direct');
    expect(state.getFlag('act2.done.interview_joytoys')).toBe(true);
    expect(state.getFlag('act2.lead.shortCircuitUnlocked')).toBe(true);
    expect(joytoys.getVictorySummary().openBaystateMap).toBe(true);
    stubB.cleanup();

    // NOW BOTH ARE DONE -> Short Circuit pin unlocks automatically on the live Holomap!
    const finalPins = getActiveBaystatePins(state, { debugPreview: false });
    expect(finalPins.map((p) => p.id)).toEqual(['pin_act2_short_circuit']);
  });
});
