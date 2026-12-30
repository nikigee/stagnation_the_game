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
import type { CutsceneStep } from '@/systems/CutsceneSystem';
import type { Enemy } from '@/entities/Enemy';
import type { PartyAlly } from '@/entities/PartyAlly';
import type { LevelHostContext, PartySpawnConfig } from '@/levels/LevelRegistry';
import { DialogueSystem } from '@/systems/DialogueSystem';
import { EVIDENCE_LIST, LORE_ENTRIES } from '@/data/evidence';
import { getChapterMeta } from '@/data/campaign';
import { NotreDameController } from '@/levels/notreDame/NotreDameController';
import { AtlanticCrossingController } from '@/levels/atlanticCrossing/AtlanticCrossingController';
import { ATLANTIC_CROSSING_LEVEL_DEFINITION } from '@/levels/atlanticCrossing/atlanticCrossingMapData';
import {
  describeHoustonVtolRapport,
  describeMarcusVtolOutlook,
  describeSkyeVtolStatus,
  getTalkedCrewCount,
} from '@/levels/atlanticCrossing/atlanticCrossingRules';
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

function stubCallbacks(): AtlanticCrossingCallbacks {
  return {
    onMarcusTopicDone: vi.fn(),
    onSetMarcusOutlook: vi.fn(),
    onReturnToMarcusHub: vi.fn(),
    onHoustonTopicDone: vi.fn(),
    onSetHoustonRapport: vi.fn(),
    onReturnToHoustonHub: vi.fn(),
    onSkyeTopicDone: vi.fn(),
    onReturnToSkyeHub: vi.fn(),
    onRichTopicDone: vi.fn(),
    onReturnToRichHub: vi.fn(),
    onBeginDescent: vi.fn(),
    onCompleteEpisode: vi.fn(),
  };
}

function createVtolHostStub(state: CampaignState) {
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
  const audioModes: string[] = [];
  const openedModals: Array<{ id: string; data?: unknown }> = [];
  const spawnEnemySpy = vi.fn();

  const unsubAudio = eventBus.on('audio:mode', ({ mode }) => audioModes.push(mode));
  const unsubModal = eventBus.on('modal:open', (p) => openedModals.push(p));

  const player = {
    x: 435,
    y: 360,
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
      strokeRect: () => obj,
      strokeRoundedRect: () => obj,
      destroy: vi.fn(),
    };
    return obj;
  };

  const host: LevelHostContext = {
    scene: {
      events: { once: vi.fn(), on: vi.fn(), off: vi.fn() },
      add: {
        graphics: vi.fn(() => makeMockGfx()),
      },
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
    cutscene: {
      isActive: () => false,
      start: vi.fn((steps: CutsceneStep[], onComplete: () => void) => {
        for (const step of steps) {
          step.onStart?.();
          step.onUpdate?.(0.016, step.durationSec, 1);
        }
        onComplete();
      }),
    } as unknown as LevelHostContext['cutscene'],
    getPlayer: () => player as unknown as ReturnType<LevelHostContext['getPlayer']>,
    getZoneId: () => state.getCurrentZoneId(),
    getPhase: () => phase,
    setPhase: (next: LevelPhase) => {
      phase = next;
    },
    transitionZone: vi.fn(),
    rebuildZoneWallsAndProps: vi.fn(),
    spawnEnemy: (id: string, type: EnemyType, x: number, y: number) => {
      spawnEnemySpy(id, type, x, y);
      return {} as Enemy;
    },
    clearEnemies: vi.fn(),
    getEnemies: () => [],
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
            combatCapable: s.customProfile?.combatCapable ?? false,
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
    saveManager,
    player,
    allies,
    getPhase: () => phase,
    audioModes,
    openedModals,
    spawnEnemySpy,
    cleanup: () => {
      unsubAudio();
      unsubModal();
    },
  };
}

describe('Act II, Episode 8: Across the Atlantic (VTOL Camp)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces canon, anti-spoiler rules, Marcus backstory fidelity, and Skye quietness', () => {
    const state = new CampaignState();
    state.reset('act2_atlantic_crossing');
    const cb = stubCallbacks();

    const allNodes: DialogueNode[] = [
      ...buildVtolOpeningDialogue(),
      ...buildMarcusHubDialogue(state, cb),
      ...buildHoustonHubDialogue(state, cb),
      ...buildSkyeHubDialogue(state, cb),
      ...buildRichHubDialogue(state, cb),
      ...buildSilentCodecPropDialogue(),
      ...buildAtlanticPortholeDialogue(),
      ...buildMedGearLockerDialogue(),
      ...buildVtolCodecHotkeyDialogue(),
      ...buildVtolDescentHuddleDialogue(cb),
    ];

    const dialogueText = extractText(allNodes);
    const ep8Evidence = EVIDENCE_LIST.filter((e) => e.levelId === 'act2_atlantic_crossing');
    const ep8Lore = LORE_ENTRIES.filter((l) =>
      l.id === 'neo_jacobins_exile' || l.id === 'baystate_city_megacity',
    );
    const ep8Meta = getChapterMeta('act2_atlantic_crossing');

    expect(ep8Meta).toBeDefined();
    expect(ep8Meta!.status).toBe('playable');
    expect(ep8Meta!.act).toBe(2);
    expect(ep8Meta!.chapterNumber).toBe(8);
    expect(ep8Evidence).toHaveLength(4);
    expect(ep8Lore).toHaveLength(2);

    const corpus = [
      dialogueText,
      ...ep8Evidence.map((e) => `${e.shortTitle} ${e.title} ${e.detail}`),
      ...ep8Lore.map((l) => `${l.title} ${l.summary}`),
      `${ep8Meta!.title} ${ep8Meta!.location} ${ep8Meta!.summary}`,
    ].join('\n');

    // Zero Act II/III spoilers or deprecated canon terms
    const forbidden: Array<[string, RegExp]> = [
      ['olympus', /\bolympus\b/i],
      ['high council', /\bhigh\s+council\b/i],
      ['black triangle', /\bblack\s+triangle\b/i],
      ['athena 2.0', /athena\s*2\.0/i],
      ['kuroshita', /\bkuroshita\b/i],
      ['princess', /\bprincess\b/i],
      ['pondsmith', /\bpondsmith\b/i],
      ['hercules', /\bhercules\b/i],
      ['cindy parker', /\bcindy\s+parker\b/i],
      ['carolina herrera', /\bcarolina\s+herrera\b/i],
      ['bay state city', /\bbay\s+state\s+city\b/i],
      ['mel spoiler', /\bmel\b/i],
      ['cai spoiler', /\bcai\b/i],
    ];
    for (const [label, pattern] of forbidden) {
      expect(corpus, `Forbidden spoiler/canon token "${label}" leaked`).not.toMatch(pattern);
    }

    // No 4th-wall breaks
    expect(dialogueText).not.toMatch(/\bepisode\s+9\b/i);

    // Key canon beats from Marcus.md, Houston's stoicism, Skye's brevity & Rich's Baystate primer
    expect(dialogueText).toContain('Germany');
    expect(dialogueText).toContain('Dominique');
    expect(dialogueText).toContain('Murals');
    expect(dialogueText).toContain('amis');
    expect(dialogueText).toContain('irrelevant');
    expect(dialogueText).toContain('World’s first megacity');
    expect(dialogueText).toContain('East Marina');
    expect(dialogueText).toContain('Megatower');
    expect(dialogueText).toContain('No-Poz');
    expect(dialogueText).toContain('their headphones');
  });

  it('validates VTOL cabin geometry so spawn, companions, and props are clear of solid walls', () => {
    const zone = ATLANTIC_CROSSING_LEVEL_DEFINITION.zones.vtol_cabin;
    expect(zone.width).toBe(1240);
    expect(zone.height).toBe(720);

    const checkPoints = [
      { name: 'spawn', x: zone.defaultSpawn.x, y: zone.defaultSpawn.y },
      { name: 'skye', x: 372, y: 248 },
      { name: 'marcus', x: 568, y: 470 },
      { name: 'houston', x: 702, y: 248 },
      { name: 'rich', x: 998, y: 360 },
      { name: 'cockpit_passage', x: 890, y: 360 },
    ];
    for (const pt of checkPoints) {
      for (const wall of zone.walls) {
        expect(
          pointInRect(pt.x, pt.y, wall),
          `${pt.name} (${pt.x}, ${pt.y}) intersects wall (${wall.x},${wall.y},${wall.w},${wall.h})`,
        ).toBe(false);
      }
    }
  });

  it('chains cleanly from Episode 7, runs all BG3 companion topic hubs + soft descent check, logs 4/4 clues, and completes Episode 8', () => {
    // 1) Verify Episode 7 Victory Summary chains into Episode 8
    const state = new CampaignState();
    state.reset('act1_notre_dame');
    state.unlockWeapon('rail_carbine_m88', 10);
    state.setFlag('eiffel.trustHouston', true);
    const ep7Env = createVtolHostStub(state);
    const ep7Ctrl = new NotreDameController(ep7Env.host);
    expect(ep7Ctrl.getVictorySummary().nextLevelId).toBe('act2_atlantic_crossing');
    ep7Env.cleanup();

    state.advanceToChapter('act2_atlantic_crossing', 'vtol_cabin');
    expect(state.hasWeapon('rail_carbine_m88')).toBe(true);
    expect(state.getPartyMember('houston').status).toBe('injured');
    expect(state.getPartyMember('kostika').status).toBe('absent');

    const env = createVtolHostStub(state);
    const ctrl = new AtlanticCrossingController(env.host);
    ctrl.onZoneEntered('vtol_cabin');
    ctrl.onLevelStart(false);

    // Non-combat camp episode: weapons holstered, zero enemies, calm vtol_crossing audio
    expect(ctrl.onPlayerFire('vtol_cabin')).toBe(true);
    expect(env.audioModes).toContain('vtol_crossing');
    expect(env.spawnEnemySpy).not.toHaveBeenCalled();

    // Advance opening intercom dialogue
    while (env.dialogue.isOpen()) env.dialogue.advance();

    // Pressing [C] Codec hotkey returns dead 140.85 static
    ctrl.onCallCodec();
    expect(env.dialogue.getCurrent()?.text).toContain('140.85');
    while (env.dialogue.isOpen()) env.dialogue.advance();

    // Early descent check at Rich's cockpit gives gentle soft reminder before crew is checked
    const getInteractable = (id: string) =>
      ctrl.getInteractables('vtol_cabin').find((i) => i.id === id)!;

    getInteractable('talk_rich').action();
    // Choice 3 = BEGIN DESCENT -> Rich asks if you want to check in with Marcus, Houston, Skye first
    env.dialogue.choose(3);
    expect(env.dialogue.getCurrent()?.text).toContain('Marcus');
    expect(env.dialogue.getCurrent()?.text).toContain('Houston');
    expect(env.dialogue.getCurrent()?.text).toContain('Skye');
    // Pick Choice 1 ("Fair point. Give me a minute.") to go talk to the crew!
    env.dialogue.choose(1);
    expect(env.dialogue.isOpen()).toBe(false);

    // ---- MARCUS: Explore all 3 topics (Crew -> Art -> Mitch & Athena) ----
    getInteractable('talk_marcus').action();
    for (let t = 0; t < 3; t++) {
      env.dialogue.choose(t);
      let guard = 0;
      while (env.dialogue.isOpen() && guard < 20) {
        const cur = env.dialogue.getCurrent();
        if (cur?.choices?.length === 4) break; // back at Marcus hub!
        if (cur?.choices?.length) env.dialogue.choose(0);
        else env.dialogue.advance();
        guard++;
      }
    }
    env.dialogue.choose(3); // Leave Marcus hub
    expect(state.getFlag('act2.marcusOutlook')).toBe('empathy');
    expect(describeMarcusVtolOutlook(state)).toContain('Grounded');

    // ---- HOUSTON: Explore all 3 topics (choose Solidarity for the subtle stoic crack!) ----
    getInteractable('talk_houston').action();
    for (let t = 0; t < 3; t++) {
      env.dialogue.choose(t);
      let guard = 0;
      while (env.dialogue.isOpen() && guard < 20) {
        const cur = env.dialogue.getCurrent();
        if (cur?.choices?.length === 4) break; // back at Houston hub!
        if (cur?.choices?.length) env.dialogue.choose(0);
        else env.dialogue.advance();
        guard++;
      }
    }
    env.dialogue.choose(3); // Leave Houston hub
    expect(state.getFlag('act2.houstonVtolRapport')).toBe('solidarity');
    expect(describeHoustonVtolRapport(state)).toContain('Quiet Solidarity');

    // ---- SKYE: Explore both brief, quiet topics ----
    getInteractable('talk_skye').action();
    for (let t = 0; t < 2; t++) {
      env.dialogue.choose(t);
      let guard = 0;
      while (env.dialogue.isOpen() && guard < 15) {
        const cur = env.dialogue.getCurrent();
        if (cur?.choices?.length === 3) break; // back at Skye hub!
        env.dialogue.advance();
        guard++;
      }
    }
    env.dialogue.choose(2); // Leave Skye hub
    expect(describeSkyeVtolStatus(state)).toContain('No-Poz');
    expect(getTalkedCrewCount(state)).toBe(3);

    // ---- QUIET ENVIRONMENTAL CABIN TOUCHPOINTS ----
    for (const propId of ['inspect_silent_codec', 'inspect_porthole', 'inspect_med_locker']) {
      getInteractable(propId).action();
      expect(env.dialogue.isOpen()).toBe(true);
      while (env.dialogue.isOpen()) env.dialogue.advance();
    }

    // ---- RICH: Explore all 3 cockpit topics, then BEGIN DESCENT! ----
    expect(ctrl.getObjectiveText()).toContain('BEGIN DESCENT');
    getInteractable('talk_rich').action();
    for (let t = 0; t < 3; t++) {
      env.dialogue.choose(t);
      let guard = 0;
      while (env.dialogue.isOpen() && guard < 20) {
        const cur = env.dialogue.getCurrent();
        if (cur?.choices?.length === 5) break; // back at Rich hub!
        if (cur?.choices?.length) env.dialogue.choose(0);
        else env.dialogue.advance();
        guard++;
      }
    }
    // Now pick Choice 3 (BEGIN DESCENT) -> triggers closing approach huddle -> Episode 8 Victory!
    env.dialogue.choose(3);
    let guard = 0;
    while (env.dialogue.isOpen() && guard < 25) {
      env.dialogue.advance();
      guard++;
    }

    expect(state.getFlag('ep8.completed')).toBe(true);
    expect(state.isLevelCompleted('act2_atlantic_crossing')).toBe(true);
    expect(state.getEvidenceCount('act2_atlantic_crossing')).toBe(4);
    expect(env.openedModals.some((m) => m.id === 'victory')).toBe(true);
    expect(env.spawnEnemySpy).not.toHaveBeenCalled();

    env.cleanup();
  });
});
