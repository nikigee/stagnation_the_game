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
import { AtlanticCrossingController } from '@/levels/atlanticCrossing/AtlanticCrossingController';
import { BaystateArrivalController } from '@/levels/baystateArrival/BaystateArrivalController';
import { BAYSTATE_ARRIVAL_LEVEL_DEFINITION } from '@/levels/baystateArrival/baystateArrivalMapData';
import {
  getCheckedGangCount,
  isPrincessConsensusReady,
} from '@/levels/baystateArrival/baystateArrivalRules';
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

function stubCallbacks(): BaystateArrivalCallbacks {
  return {
    onRamenIntroDone: vi.fn(),
    onDexLeadUnlocked: vi.fn(),
    onStartMaelstromFight: vi.fn(),
    onGangChecked: vi.fn(),
    onReturnToDatatermHub: vi.fn(),
    onPrincessLeadUnlocked: vi.fn(),
    onOpenBaystateMap: vi.fn(),
  };
}

function createEp9HostStub(state: CampaignState) {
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
  const enemies: Array<{ id: string; type: EnemyType; x: number; y: number; alive: boolean }> = [];
  const audioModes: string[] = [];
  const openedModals: Array<{ id: string; data?: unknown }> = [];
  const openedMaps: Array<{ debugPreview?: boolean; returnMusicMode?: string }> = [];

  const unsubAudio = eventBus.on('audio:mode', ({ mode }) => audioModes.push(mode));
  const unsubModal = eventBus.on('modal:open', (p) => openedModals.push(p));
  const unsubMap = eventBus.on('map:open', (p) => openedMaps.push(p));

  const player = {
    x: 884,
    y: 296,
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
      start: vi.fn(),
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
      const e = { id, type, x, y, alive: true };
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
    saveManager,
    player,
    allies,
    enemies,
    getPhase: () => phase,
    audioModes,
    openedModals,
    openedMaps,
    cleanup: () => {
      unsubAudio();
      unsubModal();
      unsubMap();
    },
  };
}

describe('Act II, Episode 9: The Other Side of Midnight (Baystate City Arrival)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces startofact2_plan.md canon, anti-spoiler firewall, 5 gangs, Northside Flathead & Medical Center Joytoys leads, and Skye brevity', () => {
    const state = new CampaignState();
    state.reset('act2_baystate_arrival');
    const cb = stubCallbacks();

    const allNodes: DialogueNode[] = [
      ...buildBaystateRamenOpeningDialogue(cb),
      ...buildNoodleVendorDialogue(),
      ...buildStreetRunnerDialogue(),
      ...buildMaelstromAmbushDialogue(cb),
      ...buildPostMaelstromDialogue(),
      ...buildDatatermHubDialogue(state, cb),
      ...buildLaunchBaystateMapDialogue(cb),
      ...buildBaystateCodecHotkeyDialogue(),
    ];

    const text = extractText(allNodes);
    const ep9Evidence = EVIDENCE_LIST.filter((e) => e.levelId === 'act2_baystate_arrival');
    const ep9Lore = LORE_ENTRIES.filter((l) =>
      [
        'gang_maelstrom',
        'gang_bozos',
        'gang_tyger_claws',
        'gang_weng_fang_tong',
        'gang_princess',
        'dexter_deshawn',
      ].includes(l.id),
    );
    const ep9Meta = getChapterMeta('act2_baystate_arrival');

    expect(ep9Meta?.status).toBe('playable');
    expect(ep9Meta?.chapterNumber).toBe(9);
    expect(ep9Meta?.title).toBe('The Other Side of Midnight');
    expect(ep9Evidence).toHaveLength(4);
    expect(ep9Lore).toHaveLength(6);

    const combined = `${text}\n${ep9Evidence.map((e) => e.detail).join('\n')}\n${ep9Lore.map((l) => l.summary).join('\n')}`;

    // Required canon anchors from examples/startofact2_plan.md
    expect(combined).toMatch(/su-su ramen/i);
    expect(combined).toMatch(/maelstrom/i);
    expect(combined).toMatch(/the bozos/i);
    expect(combined).toMatch(/tyger claws/i);
    expect(combined).toMatch(/weng fang tong/i);
    expect(combined).toMatch(/princess’s gang/i);
    expect(combined).toContain('Dexter DeShawn');
    expect(combined).toContain('La Pitt');
    expect(combined).toContain('Flathead');
    expect(combined).toContain('Northside');
    expect(combined).toContain('Medical Center');
    expect(combined).toMatch(/joytoys/i);

    // Strict Act II Phase 1 anti-spoiler firewall (no late Act II/III leaks!)
    const forbiddenSpoilers = [
      'olympus',
      'high council',
      'black triangle',
      'athena 2.0',
      'pondsmith',
      'melina',
      'project singularity',
      'cai zheng',
      'statue of liberty',
      'bay state city',
      'eurocredit',
      '€',
    ];
    for (const term of forbiddenSpoilers) {
      expect(combined.toLowerCase()).not.toContain(term);
    }

    // Skye remains deliberately quiet across Episode 9
    let skyeNodes = 0;
    let totalCharacterNodes = 0;
    walkNodes(allNodes, (n) => {
      if (['PLISKIN', 'MARCUS', 'HOUSTON', 'SKYE'].includes(n.speaker)) {
        totalCharacterNodes++;
        if (n.speaker === 'SKYE') skyeNodes++;
      }
    });
    expect(skyeNodes).toBeGreaterThanOrEqual(2);
    expect(skyeNodes).toBeLessThanOrEqual(3);
    expect(totalCharacterNodes).toBeGreaterThan(skyeNodes * 4);
  });

  it('validates Su-Su Ramen spawn, concourse geometry, and Dataterm reachability', () => {
    const zone = BAYSTATE_ARRIVAL_LEVEL_DEFINITION.zones.east_marina_concourse;
    expect(zone.width).toBe(2260);
    expect(zone.height).toBe(1060);
    expect(zone.musicMode).toBe('baystate_streets');

    const solidWalls = zone.walls.filter((w) => !w.doorFlag);
    const clearPoints = [
      zone.defaultSpawn, // Su-Su Ramen spawn
      { x: 1036, y: 530 }, // under Skyway overpass
      { x: 1440, y: 530 }, // Dataterm Plaza entrance
      { x: 2010, y: 530 }, // standing directly in front of public Dataterm
    ];
    for (const pt of clearPoints) {
      const blocked = solidWalls.some((w) => pointInRect(pt.x, pt.y, w));
      expect(blocked, `Point (${pt.x}, ${pt.y}) should not collide with a wall`).toBe(false);
    }
  });

  it('chains Ep. 8 -> Ep. 9 and plays Su-Su Ramen (Rich + Dex Northside Flathead) -> Maelstrom ambush -> 5-gang Dataterm -> live 2-pin Holomap', () => {
    const state = new CampaignState();
    state.reset('act2_atlantic_crossing');
    const ep8Stub = createEp9HostStub(state);
    const ep8 = new AtlanticCrossingController(ep8Stub.host);
    expect(ep8.getVictorySummary().nextLevelId).toBe('act2_baystate_arrival');
    ep8Stub.cleanup();

    // Launch Episode 9 at Su-Su Ramen
    state.advanceToChapter('act2_baystate_arrival', 'east_marina_concourse');
    const stub = createEp9HostStub(state);
    const ctrl = new BaystateArrivalController(stub.host);

    ctrl.onZoneEntered('east_marina_concourse');
    ctrl.onLevelStart(false);

    expect(stub.audioModes).toContain('baystate_streets');
    expect(stub.allies.has('npc_vendor')).toBe(true);
    expect(stub.allies.has('npc_runner')).toBe(true);

    // Play through opening ramen shop scene (calls Air-Rich -> calls Dexter DeShawn -> unlocks Northside Flathead!)
    while (stub.dialogue.isOpen()) {
      const node = stub.dialogue.getCurrent();
      if (node?.choices && node.choices.length > 0) {
        stub.dialogue.choose(0);
      } else {
        stub.dialogue.advance();
      }
    }
    expect(state.getFlag('act2.lead.dexUnlocked')).toBe(true);
    expect(state.hasEvidence('ep9_east_marina_touchdown')).toBe(true);
    expect(state.hasEvidence('ep9_dex_deshawn_call')).toBe(true);

    // Walk east toward Dataterm Plaza -> triggers Maelstrom ambush!
    stub.player.x = 1430;
    stub.player.y = 530;
    ctrl.onUpdate(0.016, 'east_marina_concourse');
    expect(state.getFlag('ep9.maelstromTriggered')).toBe(true);
    expect(stub.enemies).toHaveLength(4);

    // Advance ambush taunt -> enters combat
    while (stub.dialogue.isOpen()) {
      stub.dialogue.advance();
    }
    expect(stub.getPhase()).toBe('combat');
    expect(stub.audioModes).toContain('combat');

    // Eliminate all 4 Maelstrom gangers
    for (const enemy of stub.enemies) {
      enemy.alive = false;
      ctrl.onEnemyKilled(enemy as unknown as Enemy);
    }
    expect(state.getFlag('ep9.maelstromCleared')).toBe(true);
    expect(state.hasEvidence('ep9_maelstrom_welcome')).toBe(true);
    expect(stub.getPhase()).toBe('explore');

    while (stub.dialogue.isOpen()) {
      stub.dialogue.advance();
    }

    // Interact with the public Dataterm!
    const dataterm = ctrl
      .getInteractables('east_marina_concourse')
      .find((i) => i.id === 'use_public_dataterm');
    expect(dataterm).toBeDefined();
    dataterm!.action();
    expect(stub.dialogue.getCurrent()?.choices).toHaveLength(6);

    // Read Maelstrom (0), Bozos (1), and Princess's Gang (4)
    for (const idx of [0, 1, 4]) {
      stub.dialogue.choose(idx);
      while (
        stub.dialogue.isOpen() &&
        (stub.dialogue.getCurrent()?.choices?.length ?? 0) === 0
      ) {
        stub.dialogue.advance();
      }
    }
    expect(getCheckedGangCount(state)).toBe(3);
    expect(isPrincessConsensusReady(state)).toBe(true);

    // Click [LOG OUT] (index 5) -> unlocks Medical Center Joytoys lead & launches live Holomap!
    stub.dialogue.choose(5);
    expect(state.getFlag('act2.lead.princessUnlocked')).toBe(true);
    expect(state.hasEvidence('ep9_baystate_gang_index')).toBe(true);

    while (stub.dialogue.isOpen()) {
      stub.dialogue.advance();
    }

    // Live 2-pin Holomap opened with Northside Flathead & Medical Center Joytoys!
    expect(stub.openedMaps).toHaveLength(1);
    expect(stub.openedMaps[0]?.debugPreview).toBe(false);

    const livePins = getActiveBaystatePins(state, { debugPreview: false });
    expect(livePins.map((p) => p.id)).toEqual(['pin_act2_dex_lead', 'pin_act2_princess_lead']);
    expect(livePins[0]?.districtId).toBe('northside');
    expect(livePins[1]?.districtId).toBe('medical_center');

    // Marking Dex's Flathead pin & closing completes Episode 9!
    eventBus.emit('map:travel', {
      pinId: 'pin_act2_dex_lead',
      pinType: 'main_mission',
      districtId: 'northside',
    });
    eventBus.emit('map:closed', { selectedPinId: 'pin_act2_dex_lead' });

    expect(state.getFlag('act2.selectedFirstLead')).toBe('dex');
    expect(state.getFlag('ep9.completed')).toBe(true);
    expect(stub.getPhase()).toBe('victory');
    expect(stub.openedModals.some((m) => m.id === 'victory')).toBe(true);

    stub.cleanup();
  });
});
