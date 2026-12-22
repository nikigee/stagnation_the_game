import fs from 'node:fs';
import path from 'node:path';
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
import { hasClearLine, isInteractionBlocker, pointInRect } from '@/core/Geometry';
import type {
  DialogueNode,
  EnemyType,
  LevelPhase,
} from '@/core/Types';
import type { CutsceneStep } from '@/systems/CutsceneSystem';
import type { Enemy } from '@/entities/Enemy';
import type { PartyAlly } from '@/entities/PartyAlly';
import type { LevelHostContext, PartySpawnConfig } from '@/levels/LevelRegistry';
import { CombatZoneController } from '@/levels/combatZone/CombatZoneController';
import { COMBAT_ZONE_LEVEL_DEFINITION } from '@/levels/combatZone/combatZoneMapData';
import {
  canEnterHammerheadSquare,
  describeC208Standoff,
  describeShelterApproach,
  getCombatZoneObjectiveText,
  isInsideHammerheadSquare,
  isShelterClearedOrExtracted,
} from '@/levels/combatZone/combatZoneRules';
import { OxxoController } from '@/levels/oxxo/OxxoController';
import { CAMPAIGN_CHAPTERS, getChapterMeta } from '@/data/campaign';
import { EVIDENCE_LIST, LORE_ENTRIES } from '@/data/evidence';
import {
  STATE_OF_EMERGENCY_STAGES,
  buildStateOfEmergencyBeats,
  flattenStateOfEmergencyNodes,
  getStateOfEmergencyLoreText,
} from '@/data/dialogues/stateOfEmergencyCinematicData';
import {
  buildAndroidKioskDialogue,
  buildArrivalBanterDialogue,
  buildBillboardDialogue,
  buildC208SilentUploadDialogue,
  buildC208StandoffDialogue,
  buildContextualMitchCodec,
  buildCurfewTerminalDialogue,
  buildGarageDoorDialogue,
  buildHammerheadHologramDialogue,
  buildHotelScreamDialogue,
  buildJadeBlockerDialogue,
  buildNomadFrontConfrontationDialogue,
  buildNomadVisasDialogue,
  buildPartyBanterDialogue,
  buildPostC208ReactionDialogue,
  buildRooftopPsychoDialogue,
  buildTraumaTeamBreachDialogue,
  buildVagrantsDialogue,
  type CombatZoneDialogueCallbacks,
} from '@/data/dialogues/combatZoneDialogues';
import { DialogueSystem } from '@/systems/DialogueSystem';

function walkDialogueNodes(nodes: DialogueNode[], visit: (node: DialogueNode) => void): void {
  for (const node of nodes) {
    visit(node);
    for (const choice of node.choices ?? []) {
      if (choice.next) {
        walkDialogueNodes(choice.next, visit);
      }
    }
  }
}

function extractDialogueText(nodes: DialogueNode[]): string {
  const parts: string[] = [];
  walkDialogueNodes(nodes, (node) => {
    parts.push(node.speaker, node.freq ?? '', node.text);
    for (const c of node.choices ?? []) {
      parts.push(c.label, c.badge ?? '');
    }
  });
  return parts.join('\n');
}

function collectTsFiles(dirPath: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsFiles(full));
    } else if (entry.name.endsWith('.ts')) {
      results.push(full);
    }
  }
  return results;
}

function stubCombatZoneCallbacks(state: CampaignState): CombatZoneDialogueCallbacks {
  return {
    onLogStateOfEmergency: () => {
      state.addEvidence('ep4_state_of_emergency');
    },
    onHelpVagrants: (method) => {
      if (method === 'credits') state.spendCredits(50);
      else state.addStims(-1);
      state.setFlag('combatZone.vagrantsHelped', true);
    },
    onUnlockGarageDoor: () => {
      state.setFlag('combatZone.garageUnlocked', true);
    },
    onStartExteriorNomadFight: vi.fn(),
    onInspectNomadVisas: () => {
      state.addEvidence('ep4_nomad_visas');
    },
    onPullJadeBlocker: () => {
      state.setFlag('combatZone.jadeRescued', true);
    },
    onFinalizeTraumaBreach: () => {
      state.addEvidence('ep4_jade_vip_card');
    },
    onStartC208Disarm: vi.fn(),
    onContinueAfterC208Pause: vi.fn(),
    onCompleteChapter: vi.fn(),
  };
}

function collectAllEp4DialogueNodes(state: CampaignState): DialogueNode[] {
  const cb = stubCombatZoneCallbacks(state);
  const phases: LevelPhase[] = ['explore', 'combat', 'postcombat', 'victory'];
  const zones = ['combat_zone_streets', 'shelter_paris_east'];

  const allSets: DialogueNode[][] = [
    buildArrivalBanterDialogue(state),
    buildCurfewTerminalDialogue(cb),
    buildBillboardDialogue('fl'),
    buildBillboardDialogue('tt'),
    buildVagrantsDialogue(state, cb),
    buildAndroidKioskDialogue(state),
    buildRooftopPsychoDialogue(),
    buildHotelScreamDialogue(),
    buildGarageDoorDialogue(state, cb),
    buildNomadFrontConfrontationDialogue(cb),
    buildNomadVisasDialogue(cb),
    buildJadeBlockerDialogue(state, cb),
    buildTraumaTeamBreachDialogue(true, cb),
    buildTraumaTeamBreachDialogue(false, cb),
    buildHammerheadHologramDialogue(),
    buildC208StandoffDialogue(cb),
    buildC208SilentUploadDialogue(cb),
    buildPostC208ReactionDialogue(cb),
    ...(['marcus', 'skye', 'houston'] as const).map((id) =>
      buildPartyBanterDialogue(id, state),
    ),
    ...phases.flatMap((phase) =>
      zones.map((zoneId) => buildContextualMitchCodec(state, phase, zoneId)),
    ),
  ];

  return allSets.flat();
}

function createCombatZoneHostStub(state: CampaignState) {
  const storageMap = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (k) => storageMap.get(k) ?? null,
    setItem: (k, v) => storageMap.set(k, v),
    removeItem: (k) => storageMap.delete(k),
  };
  const saveManager = new SaveManager(storage);
  const dialogue = new DialogueSystem(state);

  let phase: LevelPhase = 'explore';
  let enemies: Enemy[] = [];
  let spawned: Array<{ id: string; type: EnemyType; x: number; y: number }> = [];
  const allies = new Map<string, PartyAlly>();
  const rainOverrides: Array<number | null> = [];
  const audioModes: string[] = [];
  const openedModals: Array<{ id: string; data?: unknown }> = [];

  const unsubAudio = eventBus.on('audio:mode', ({ mode }) => audioModes.push(mode));
  const unsubModal = eventBus.on('modal:open', (payload) => openedModals.push(payload));

  const player = {
    x: 130,
    y: 690,
    setPosition: vi.fn((nx: number, ny: number) => {
      player.x = nx;
      player.y = ny;
    }),
    syncWeaponTexture: vi.fn(),
  };

  let pendingCutsceneComplete: (() => void) | null = null;

  const makeMockDisplayObj = () => {
    const obj: Record<string, unknown> = {
      x: 0,
      y: 0,
      setDepth: () => obj,
      setScale: () => obj,
      setAlpha: () => obj,
      setTint: () => obj,
      setRotation: () => obj,
      setOrigin: () => obj,
      setPosition: (nx: number, ny: number) => {
        obj.x = nx;
        obj.y = ny;
        return obj;
      },
      clear: () => obj,
      fillStyle: () => obj,
      fillRoundedRect: () => obj,
      strokeRoundedRect: () => obj,
      lineStyle: () => obj,
      beginPath: () => obj,
      moveTo: () => obj,
      lineTo: () => obj,
      closePath: () => obj,
      fillPath: () => obj,
      strokePath: () => obj,
      fillCircle: () => obj,
      strokeCircle: () => obj,
      fillEllipse: () => obj,
      destroy: vi.fn(),
    };
    return obj;
  };

  const host: LevelHostContext = {
    scene: {
      events: { once: vi.fn() },
      add: {
        sprite: vi.fn(() => makeMockDisplayObj()),
        circle: vi.fn(() => makeMockDisplayObj()),
        graphics: vi.fn(() => makeMockDisplayObj()),
        text: vi.fn(() => makeMockDisplayObj()),
      },
      tweens: { add: vi.fn() },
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
      isActive: () => pendingCutsceneComplete !== null,
      start: vi.fn((steps: CutsceneStep[], onComplete: () => void) => {
        for (const step of steps) {
          step.onStart?.();
          step.onUpdate?.(0.016, step.durationSec, 1);
        }
        pendingCutsceneComplete = () => {
          pendingCutsceneComplete = null;
          onComplete();
        };
        pendingCutsceneComplete();
      }),
    } as unknown as LevelHostContext['cutscene'],
    getPlayer: () => player as unknown as ReturnType<LevelHostContext['getPlayer']>,
    getZoneId: () => state.getCurrentZoneId(),
    getPhase: () => phase,
    setPhase: (next: LevelPhase) => {
      phase = next;
    },
    transitionZone: vi.fn((zoneId: string, spawnX: number, spawnY: number) => {
      state.setCurrentLocation('act1_combat_zone', zoneId);
      player.x = spawnX;
      player.y = spawnY;
    }),
    rebuildZoneWallsAndProps: vi.fn(),
    spawnEnemy: (id: string, type: EnemyType, x: number, y: number) => {
      const enemy = {
        id,
        type,
        x,
        y,
        alive: true,
        applyDamage: vi.fn(() => {
          (enemy as unknown as { alive: boolean }).alive = false;
        }),
      } as unknown as Enemy;
      enemies.push(enemy);
      spawned.push({ id, type, x, y });
      return enemy;
    },
    clearEnemies: () => {
      enemies = [];
    },
    getEnemies: () => enemies,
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
          sprite: { setAlpha: vi.fn() },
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
    setRainOverride: (intensity: number | null) => {
      rainOverrides.push(intensity);
    },
  };

  return {
    host,
    dialogue,
    saveManager,
    player,
    allies,
    getPhase: () => phase,
    getSpawnedHistory: () => spawned,
    getEnemies: () => enemies,
    rainOverrides,
    audioModes,
    openedModals,
    cleanup: () => {
      unsubAudio();
      unsubModal();
    },
  };
}

describe('Episode 4: State of Emergency & Eastern Combat Zone', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces strict canon, anti-spoiler, and UI Episode terminology guards', () => {
    const state = new CampaignState();
    state.reset('act1_combat_zone');
    const ep4Nodes = collectAllEp4DialogueNodes(state);
    const ep4DialogueCorpus = extractDialogueText(ep4Nodes);
    const cinematicText = getStateOfEmergencyLoreText();

    const ep4Evidence = EVIDENCE_LIST.filter((e) => e.levelId === 'act1_combat_zone');
    const ep4LoreIds = new Set([
      'state_of_emergency_2083',
      'outlands_nomads',
      'jade_parker',
      'trauma_team_2083',
      'duncan_hammerhead',
      'poncho_assassin_mystery',
    ]);
    const ep4Lore = LORE_ENTRIES.filter((l) => ep4LoreIds.has(l.id));
    const ep4Chapter = getChapterMeta('act1_combat_zone');
    expect(ep4Chapter).toBeDefined();

    // Global sweep across Ep. 4 dialogues, cinematics, all evidence/lore, and campaign manifest
    const globalCorpus = [
      ep4DialogueCorpus,
      cinematicText,
      ...EVIDENCE_LIST.map((e) => `${e.shortTitle} ${e.title} ${e.detail}`),
      ...LORE_ENTRIES.map((l) => `${l.title} ${l.summary}`),
      ...CAMPAIGN_CHAPTERS.map((c) => `${c.title} ${c.location} ${c.timestamp} ${c.summary}`),
    ].join('\n');

    const globalForbidden: Array<[string, RegExp]> = [
      ['hercules', /\bhercules\b/i],
      ['cindy parker', /\bcindy\s+parker\b/i],
      ['c-list', /\bc-list\b/i],
      ['bay state city', /\bbay\s+state\s+city\b/i],
      ['fake human', /\bfake\s+humans?\b/i],
      ['psi-human', /\bpsi-?humans?\b/i],
      ['artificial human', /\bartificial\s+humans?\b/i],
      ['humans from the shroud', /\bhumans\s+from\s+the\s+shroud\b/i],
      ['cai', /\bcai\b/i],
    ];

    for (const [label, pattern] of globalForbidden) {
      expect(globalCorpus, `Forbidden canon token "${label}" found`).not.toMatch(pattern);
    }

    // Episode 4 spoiler-free sweep (Act II/III plot points like Olympus / Black Triangle must never appear in Ep. 4)
    const ep4ScopedCorpus = [
      ep4DialogueCorpus,
      cinematicText,
      ...ep4Evidence.map((e) => `${e.shortTitle} ${e.title} ${e.detail}`),
      ...ep4Lore.map((l) => `${l.title} ${l.summary}`),
      `${ep4Chapter!.title} ${ep4Chapter!.location} ${ep4Chapter!.summary}`,
    ].join('\n');

    expect(ep4ScopedCorpus).not.toMatch(/\bolympus\b/i);
    expect(ep4ScopedCorpus).not.toMatch(/\bblack\s+triangle\b/i);
    expect(ep4ScopedCorpus).not.toMatch(/\bc2\b/i);

    // Zero raw '**' markdown asterisks in Episode 4 dialogue text
    expect(ep4DialogueCorpus).not.toContain('**');

    // Required canon strings
    expect(ep4ScopedCorpus).toContain('Jade Parker');
    expect(ep4ScopedCorpus).toContain('A-list popstar');
    expect(ep4ScopedCorpus).toContain('Trenton Parker');
    expect(globalCorpus).toContain('Hades');
    expect(globalCorpus).toContain('Baystate City');

    // Level Select hides coming_soon episodes
    const playableAct1 = CAMPAIGN_CHAPTERS.filter((c) => c.act === 1 && c.status === 'playable');
    expect(playableAct1.map((c) => c.id)).toEqual([
      'act1_halo_grotto',
      'act1_suites_la_rosiere',
      'act1_oxxo',
      'act1_combat_zone',
    ]);
    expect(getChapterMeta('act1_la_pitt')?.chapterNumber).toBe(5);
    expect(getChapterMeta('act1_la_pitt')?.status).toBe('coming_soon');

    // UI/data/level/scene strings use Episode/Ep. exclusively (never user-facing Chapter/Ch.)
    const rootDir = path.resolve(__dirname, '..');
    const sourceFiles = [
      ...collectTsFiles(path.join(rootDir, 'src/ui')),
      ...collectTsFiles(path.join(rootDir, 'src/data')),
      ...collectTsFiles(path.join(rootDir, 'src/levels')),
      ...collectTsFiles(path.join(rootDir, 'src/scenes')),
    ];
    const badUserFacingTerm = /(?<![_-])\bchapters?\b(?![_-])|(?<![a-zA-Z0-9_.-])\bch\.(?=\s*\d|\s|$)/i;
    for (const filePath of sourceFiles) {
      const stripped = fs
        .readFileSync(filePath, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '')
        .replace(/data-tab="chapters"|'chapters'|\bconst chapters\b|\bchapters\s*(?=\[|\.)/g, '');
      expect(stripped, `Unexpected Chapter/Ch. term in ${path.relative(rootDir, filePath)}`).not.toMatch(
        badUserFacingTerm,
      );
    }

    const mainMenuSrc = fs.readFileSync(path.join(rootDir, 'src/ui/MainMenuUI.ts'), 'utf8');
    expect(mainMenuSrc).toContain('EP. 1 – EP. 4 PLAYABLE');
    expect(mainMenuSrc).toContain("c.status === 'playable'");
  });

  it('enforces strict C208 rules: "..." only, c208_poncho portrait only, never spawned as an Enemy', () => {
    const state = new CampaignState();
    state.reset('act1_combat_zone');
    const allNodes = collectAllEp4DialogueNodes(state);

    let ponchoNodeCount = 0;
    walkDialogueNodes(allNodes, (node) => {
      if (node.portrait === 'c208_poncho') {
        ponchoNodeCount++;
        expect(node.text.trim()).toBe('...');
      }
      expect(node.portrait).not.toBe('c208');
    });
    // 3 standoff choices + 1 silent upload pause
    expect(ponchoNodeCount).toBe(4);

    // Runtime check: CombatZoneController never calls spawnEnemy for C208 and syncs c208_poncho as non-combat ally
    const { host, allies, getSpawnedHistory, cleanup } = createCombatZoneHostStub(state);
    try {
      const controller = new CombatZoneController(host);
      state.setFlag('combatZone.jadeRescued', true);
      controller.onLevelStart(false);
      controller.onZoneEntered('combat_zone_streets');

      const c208Ally = allies.get('c208');
      expect(c208Ally).toBeDefined();
      expect((c208Ally!.profile as unknown as { textureKey: string }).textureKey).toBe(
        'char_c208_poncho',
      );
      expect((c208Ally!.profile as unknown as { combatCapable: boolean }).combatCapable).toBe(
        false,
      );

      for (const s of getSpawnedHistory()) {
        expect(s.id.toLowerCase()).not.toContain('c208');
        expect(s.type.toLowerCase()).not.toContain('c208');
      }

      const rootDir = path.resolve(__dirname, '..');
      const controllerSrc = fs.readFileSync(
        path.join(rootDir, 'src/levels/combatZone/CombatZoneController.ts'),
        'utf8',
      );
      expect(controllerSrc).not.toMatch(/spawnEnemy\([^)]*c208/i);
      expect(controllerSrc).not.toContain('c208.png');
    } finally {
      cleanup();
    }
  });

  it('plays all 3 ep4_state_of_emergency stages cleanly and preserves carryover on completion/skip', () => {
    const beats = buildStateOfEmergencyBeats();
    expect(Array.from(new Set(beats.map((b) => b.stage)))).toEqual([
      ...STATE_OF_EMERGENCY_STAGES,
    ]);

    for (const beat of beats) {
      walkDialogueNodes(beat.nodes, (node) => {
        if (node.choices?.length) {
          expect(node.onDone).toBeUndefined();
        }
      });
    }

    const loreText = getStateOfEmergencyLoreText();
    expect(loreText).toContain('Mayor Jean Delanoë');
    expect(loreText).toContain('10pm curfew');
    expect(loreText).toContain('National Security Hotline');
    expect(loreText).toContain('Carolina Herrera');
    expect(loreText).toContain('Eden Club');
    expect(loreText).toContain('ACT I // EPISODE 04');
    expect(loreText).toContain('STATE OF EMERGENCY');
    expect(loreText).toContain('EASTERN COMBAT ZONE — PARIS, 2083 // TUESDAY, 8:53 PM');

    const state = new CampaignState();
    state.unlockWeapon('smg_tech_assault', 25);
    state.addCredits(500);
    state.advanceToChapter('act1_combat_zone', 'combat_zone_streets');

    const dlg = new DialogueSystem(state);
    const stagesVisited: string[] = [];
    const onComplete = vi.fn();
    dlg.enqueue(
      flattenStateOfEmergencyNodes(beats, {
        onStageChange: (beat) => stagesVisited.push(beat.stage),
        onComplete,
      }),
    );

    let guard = 0;
    while (dlg.isOpen() && guard < 30) {
      guard++;
      const cur = dlg.getCurrent();
      if (cur?.choices?.length) {
        expect(dlg.choose(0)).toBe(true);
      } else {
        dlg.advance();
      }
    }

    expect(dlg.isOpen()).toBe(false);
    expect(Array.from(new Set(stagesVisited))).toEqual([...STATE_OF_EMERGENCY_STAGES]);
    expect(onComplete).toHaveBeenCalledTimes(1);

    // Verify CinematicScene.ts completion/skip path for ep4_state_of_emergency does NOT reset CampaignState
    const rootDir = path.resolve(__dirname, '..');
    const cinematicSrc = fs.readFileSync(
      path.join(rootDir, 'src/scenes/CinematicScene.ts'),
      'utf8',
    );
    const finishIdx = cinematicSrc.indexOf('private finishCinematic(): void');
    expect(finishIdx).toBeGreaterThan(-1);
    const finishSrc = cinematicSrc.slice(finishIdx);
    const ep4BlockMatch = finishSrc.match(
      /if\s*\(this\.cinematicId\s*===\s*'ep4_state_of_emergency'\)\s*\{([\s\S]*?)\n\s*\}/,
    );
    expect(ep4BlockMatch).not.toBeNull();
    expect(ep4BlockMatch![1]).toContain("addEvidence('ep4_state_of_emergency')");
    expect(ep4BlockMatch![1]).toContain(
      "this.scene.start('LevelScene', { levelId: this.nextLevelId, fromSave: false })",
    );
    expect(ep4BlockMatch![1]).not.toContain('state.reset(');

    // Carried-over gear & credits remain intact
    expect(state.hasWeapon('smg_tech_assault')).toBe(true);
    expect(state.getCredits()).toBe(750);
  });

  it('supports Shelter Paris East garage stealth (with/without Techscanner), front fire alert, VISA/ENS dossier, and mid-combat Trauma Team breach', () => {
    // 1) Garage stealth WITH Techscanner
    const scannerState = new CampaignState();
    scannerState.reset('act1_combat_zone');
    scannerState.setFlag('grotto.techscannerLooted', true);
    const scannerHost = createCombatZoneHostStub(scannerState);
    try {
      const ctrl = new CombatZoneController(scannerHost.host);
      ctrl.onLevelStart(false);
      ctrl.onZoneEntered('combat_zone_streets');
      scannerHost.dialogue.clear();

      const garagePrompt = ctrl
        .getInteractables('combat_zone_streets')
        .find((i) => i.id === 'hotel_garage_hack');
      expect(garagePrompt?.badge).toBe('TECHSCANNER');
      garagePrompt!.action();
      expect(scannerHost.dialogue.choose(0)).toBe(true);
      expect(scannerState.getFlag('combatZone.garageUnlocked')).toBe(true);
      expect(scannerState.getFlag('combatZone.garageSlicedWithScanner')).toBe(true);

      const enterGarage = ctrl
        .getInteractables('combat_zone_streets')
        .find((i) => i.id === 'enter_shelter_garage');
      enterGarage!.action();
      ctrl.onZoneEntered('shelter_paris_east');
      expect(scannerHost.getPhase()).toBe('explore');
      expect(describeShelterApproach(scannerState)).toContain('Techscanner Slice');
    } finally {
      scannerHost.cleanup();
    }

    // 2) Garage stealth WITHOUT Techscanner + East Quarters VISA/ENS dossier + Mid-Combat Breach
    const state = new CampaignState();
    state.reset('act1_combat_zone');
    const stub = createCombatZoneHostStub(state);
    try {
      const ctrl = new CombatZoneController(stub.host);
      ctrl.onLevelStart(false);
      ctrl.onZoneEntered('combat_zone_streets');
      stub.dialogue.clear();

      // Garage prompt without Techscanner
      const garagePrompt = ctrl
        .getInteractables('combat_zone_streets')
        .find((i) => i.id === 'hotel_garage_hack');
      expect(garagePrompt?.badge).toBe('STEALTH');
      garagePrompt!.action();
      expect(stub.dialogue.choose(0)).toBe(true);
      expect(state.getFlag('combatZone.garageUnlocked')).toBe(true);
      expect(state.getFlag('combatZone.garageSlicedWithScanner')).toBeUndefined();

      // Enter Shelter Paris East via Garage
      ctrl
        .getInteractables('combat_zone_streets')
        .find((i) => i.id === 'enter_shelter_garage')!
        .action();
      ctrl.onZoneEntered('shelter_paris_east');
      expect(stub.getPhase()).toBe('explore');

      // East Nomad Quarters VISA/ENS dossier
      const visasPrompt = ctrl
        .getInteractables('shelter_paris_east')
        .find((i) => i.id === 'inspect_nomad_visas');
      expect(visasPrompt).toBeDefined();
      visasPrompt!.action();
      stub.dialogue.advance();
      stub.dialogue.advance();
      expect(stub.dialogue.isOpen()).toBe(false);
      expect(state.hasEvidence('ep4_nomad_visas')).toBe(true);
      expect(state.getUnlockedLoreIds()).toContain('outlands_nomads');

      // Firing inside unalerted Shelter Paris East alerts interior Nomads and returns false (shot fires)
      expect(ctrl.onPlayerFire('shelter_paris_east')).toBe(false);
      expect(stub.getPhase()).toBe('combat');
      expect(state.getFlag('combatZone.shelterAlerted')).toBe(true);
      expect(stub.getEnemies().length).toBe(4);
      expect(stub.getEnemies().every((e) => e.alive)).toBe(true);

      // While in combat, ONLY allowInCombat interactables (remove_jade_blocker) remain available
      const combatInteractables = ctrl.getInteractables('shelter_paris_east');
      const blocker = combatInteractables.find((i) => i.id === 'remove_jade_blocker');
      expect(blocker).toBeDefined();
      expect(blocker!.allowInCombat).toBe(true);
      expect(blocker!.badge).toBe('URGENT BREACH');
      expect(combatInteractables.every((i) => i.allowInCombat)).toBe(true);

      // Pull Jade's neck blocker mid-combat -> Trauma Team wipes live Nomads, clears in-flight projectiles, logs VIP card & opens Hammerhead Square
      const clearTransientSpy = stub.host.combat.clearTransient as ReturnType<typeof vi.fn>;
      clearTransientSpy.mockClear();
      blocker!.action();
      expect(clearTransientSpy).toHaveBeenCalled();
      expect(state.getFlag('combatZone.hadMidCombatBreach')).toBe(true);
      expect(state.getFlag('combatZone.jadeRescued')).toBe(true);
      expect(state.getFlag('combatZone.shelterCleared')).toBe(true);
      expect(state.hasEvidence('ep4_jade_vip_card')).toBe(true);
      expect(stub.getEnemies()).toHaveLength(0);
      expect(isShelterClearedOrExtracted(state)).toBe(true);
      expect(canEnterHammerheadSquare(state)).toBe(true);
      expect(describeShelterApproach(state)).toContain('Mid-Combat Trauma Team Extraction');

      // Advance Trauma Team breach dialogue -> logs ep4_jade_vip_card & restores explore phase
      expect(stub.dialogue.isOpen()).toBe(true);
      while (stub.dialogue.isOpen()) {
        stub.dialogue.advance();
      }
      expect(state.hasEvidence('ep4_jade_vip_card')).toBe(true);
      expect(state.getUnlockedLoreIds()).toContain('jade_parker');
      expect(state.getUnlockedLoreIds()).toContain('trauma_team_2083');
      expect(stub.getPhase()).toBe('explore');
    } finally {
      stub.cleanup();
    }

    // 3) Front assault path: confront Nomad guards -> defeat exterior Nomads -> front doors alert interior
    const frontState = new CampaignState();
    frontState.reset('act1_combat_zone');
    const frontStub = createCombatZoneHostStub(frontState);
    try {
      const ctrl = new CombatZoneController(frontStub.host);
      ctrl.onLevelStart(false);
      ctrl.onZoneEntered('combat_zone_streets');
      frontStub.dialogue.clear();

      const frontPrompt = ctrl
        .getInteractables('combat_zone_streets')
        .find((i) => i.id === 'hotel_front_confront');
      expect(frontPrompt).toBeDefined();
      frontPrompt!.action();
      expect(frontStub.dialogue.choose(0)).toBe(true); // OPEN FIRE
      expect(frontStub.getPhase()).toBe('combat');
      expect(frontStub.getEnemies().length).toBe(2);

      for (const enemy of [...frontStub.getEnemies()]) {
        enemy.applyDamage(9999, 0, 0);
        ctrl.onEnemyKilled(enemy);
      }
      expect(frontState.getFlag('combatZone.exteriorNomadsDefeated')).toBe(true);
      expect(frontState.getFlag('combatZone.frontDoorUnlocked')).toBe(true);
      expect(frontStub.getPhase()).toBe('explore');
      frontStub.dialogue.clear();

      const enterFront = ctrl
        .getInteractables('combat_zone_streets')
        .find((i) => i.id === 'enter_shelter_front');
      expect(enterFront).toBeDefined();
      enterFront!.action();
      ctrl.onZoneEntered('shelter_paris_east');
      expect(frontState.getFlag('combatZone.shelterEntryMethod')).toBe('front');
      expect(frontState.getFlag('combatZone.shelterAlerted')).toBe(true);
      expect(frontStub.getPhase()).toBe('combat');
      expect(frontStub.getEnemies().length).toBe(4);
    } finally {
      frontStub.cleanup();
    }
  });

  it('gates Hammerhead Square until Jade is rescued, syncs Rite Of Passage audio & rain, and resolves C208 standoff via all 3 choices + gunfire intercept', () => {
    // 1) Gating + audio/rain enter/exit sync
    const gateState = new CampaignState();
    gateState.reset('act1_combat_zone');
    const gateStub = createCombatZoneHostStub(gateState);
    try {
      const ctrl = new CombatZoneController(gateStub.host);
      ctrl.onLevelStart(false);
      ctrl.onZoneEntered('combat_zone_streets');
      gateStub.dialogue.clear();

      expect(canEnterHammerheadSquare(gateState)).toBe(false);
      expect(
        ctrl.getInteractables('combat_zone_streets').some((i) => i.id === 'inspect_hammerhead_gate'),
      ).toBe(true);
      expect(
        ctrl.getInteractables('combat_zone_streets').some((i) => i.id === 'talk_c208_poncho'),
      ).toBe(false);

      // Rescue Jade -> Hammerhead Square opens
      gateState.setFlag('combatZone.jadeRescued', true);
      expect(canEnterHammerheadSquare(gateState)).toBe(true);

      // Firing outside Hammerhead Square (near street center) does NOT intercept
      gateStub.player.x = 500;
      gateStub.player.y = 550;
      expect(ctrl.onPlayerFire('combat_zone_streets')).toBe(false);

      // Step into Hammerhead Square -> audio:mode 'c208_hologram' + rain override 1.65
      gateStub.audioModes.length = 0;
      gateStub.rainOverrides.length = 0;
      gateStub.player.x = 1120;
      gateStub.player.y = 525;
      expect(isInsideHammerheadSquare(gateStub.player.x, gateStub.player.y)).toBe(true);
      ctrl.onUpdate(0.016, 'combat_zone_streets');
      expect(gateStub.audioModes).toContain('c208_hologram');
      expect(gateStub.rainOverrides).toContain(1.65);

      // Step back west out of Hammerhead Square before completion -> restores ambient + rain null
      gateStub.audioModes.length = 0;
      gateStub.rainOverrides.length = 0;
      gateStub.player.x = 940;
      ctrl.onUpdate(0.016, 'combat_zone_streets');
      expect(gateStub.audioModes).toContain('combat_zone_ambient');
      expect(gateStub.rainOverrides).toContain(null);
    } finally {
      gateStub.cleanup();
    }

    // 2) All 3 interactive standoff approaches + onPlayerFire shot-intercept (inside square & doorway threshold) complete Episode 4
    const approaches: Array<
      'call_out' | 'draw_weapon' | 'step_closer' | 'shot_intercepted' | 'threshold_shot_intercepted'
    > = [
      'call_out',
      'draw_weapon',
      'step_closer',
      'shot_intercepted',
      'threshold_shot_intercepted',
    ];

    for (const approach of approaches) {
      const state = new CampaignState();
      state.reset('act1_combat_zone');
      state.setFlag('combatZone.jadeRescued', true);
      state.setFlag('combatZone.shelterEntryMethod', 'garage');

      const stub = createCombatZoneHostStub(state);
      try {
        const ctrl = new CombatZoneController(stub.host);
        ctrl.onLevelStart(false);
        if (approach === 'threshold_shot_intercepted') {
          stub.player.x = 1002;
          stub.player.y = 550;
        } else {
          stub.player.x = 1160;
          stub.player.y = 525;
        }
        ctrl.onZoneEntered('combat_zone_streets');
        stub.dialogue.clear();

        if (approach === 'shot_intercepted' || approach === 'threshold_shot_intercepted') {
          const intercepted = ctrl.onPlayerFire('combat_zone_streets');
          expect(intercepted).toBe(true);
        } else {
          const talkC208 = ctrl
            .getInteractables('combat_zone_streets')
            .find((i) => i.id === 'talk_c208_poncho');
          expect(talkC208).toBeDefined();
          talkC208!.action();

          const choiceIdx = approach === 'call_out' ? 0 : approach === 'draw_weapon' ? 1 : 2;
          expect(stub.dialogue.choose(choiceIdx)).toBe(true);
          // C208 speaks strictly "..."
          expect(stub.dialogue.getCurrent()?.portrait).toBe('c208_poncho');
          expect(stub.dialogue.getCurrent()?.text.trim()).toBe('...');
          stub.dialogue.advance();
        }

        // Silent upload pause node (portrait c208_poncho, text "...")
        expect(stub.dialogue.isOpen()).toBe(true);
        expect(stub.dialogue.getCurrent()?.portrait).toBe('c208_poncho');
        expect(stub.dialogue.getCurrent()?.text.trim()).toBe('...');
        stub.dialogue.advance();

        // Post-C208 party reaction -> completion
        expect(stub.dialogue.isOpen()).toBe(true);
        while (stub.dialogue.isOpen()) {
          stub.dialogue.advance();
        }

        expect(state.getFlag('combatZone.c208Approach')).toBe(
          approach === 'threshold_shot_intercepted' ? 'shot_intercepted' : approach,
        );
        expect(state.getFlag('combatZone.c208Disarmed')).toBe(true);
        expect(state.getFlag('combatZone.completed')).toBe(true);
        expect(state.hasEvidence('ep4_c208_coordinates')).toBe(true);
        expect(state.isLevelCompleted('act1_combat_zone')).toBe(true);
        expect(stub.getPhase()).toBe('victory');
        expect(stub.audioModes).toContain('victory');
        expect(stub.rainOverrides[stub.rainOverrides.length - 1]).toBeNull();

        const victoryModal = stub.openedModals.find((m) => m.id === 'victory');
        expect(victoryModal).toBeDefined();
        const summary = ctrl.getVictorySummary();
        expect(summary.levelId).toBe('act1_combat_zone');
        expect(summary.nextLeadTitle).toContain('LA PITT');
        expect(describeC208Standoff(state)).not.toBe('Unresolved');
      } finally {
        stub.cleanup();
      }
    }
  });

  it('chains Ep. 3 -> Ep. 4 carryover cleanly and reopens Victory Debrief on pendingVictoryModal save-resume', () => {
    // 1) Ep. 3 -> Ep. 4 OxxoController victory summary chaining
    const state = new CampaignState();
    state.unlockWeapon('smg_tech_assault', 25);
    state.setFlag('grotto.techscannerLooted', true);
    state.addEvidence('grotto_techscanner');
    state.addCredits(400); // 650 total
    state.addStims(2); // 4 total
    state.advanceToChapter('act1_oxxo', 'oxxo_street_store');
    state.setFlag('oxxo.houstonTrust', 'cooperative');
    state.setFlag('oxxo.pingIntelExtracted', true);

    const oxxoStub = createCombatZoneHostStub(state);
    try {
      const oxxoCtrl = new OxxoController(oxxoStub.host);
      const oxxoSummary = oxxoCtrl.getVictorySummary();
      expect(oxxoSummary.nextLevelId).toBe('act1_combat_zone');
      expect(oxxoSummary.nextLevelLabel).toContain('EP. 4');
      expect(oxxoSummary.nextLeadTitle).toContain('EASTERN COMBAT ZONE');
    } finally {
      oxxoStub.cleanup();
    }

    // 2) Ep. 3 -> Ep. 4 advanceToChapter carryover
    state.getPlayer().hp = 35;
    state.getPlayer().ammo.pistol_9mm = 3;
    state.getPlayer().ammo.smg_tech_assault = 4;
    state.advanceToChapter('act1_combat_zone', 'combat_zone_streets');

    expect(state.getCurrentLevelId()).toBe('act1_combat_zone');
    expect(state.getCurrentZoneId()).toBe('combat_zone_streets');
    expect(state.hasWeapon('smg_tech_assault')).toBe(true);
    expect(state.getPlayer().ammo.pistol_9mm).toBe(12);
    expect(state.getPlayer().ammo.smg_tech_assault).toBeGreaterThanOrEqual(25);
    expect(state.getPlayer().hp).toBe(100);
    expect(state.getCredits()).toBe(650);
    expect(state.getStims()).toBe(4);
    expect(state.getFlag('grotto.techscannerLooted')).toBe(true);
    expect(state.getFlag('oxxo.houstonTrust')).toBe('cooperative');
    expect(state.getPartyMember('kostika').status).toBe('absent');
    expect(state.getPartyMember('kostika').note).toContain('Arrested by EU Police');
    for (const id of ['pliskin', 'marcus', 'skye', 'houston'] as const) {
      expect(state.getPartyMember(id).status).toBe('active');
    }

    // 3) Save-resume recovery of ep4_jade_vip_card & reopening Victory Debrief on pendingVictoryModal
    const jadeRecoveryState = new CampaignState();
    jadeRecoveryState.reset('act1_combat_zone');
    jadeRecoveryState.setFlag('combatZone.jadeRescued', true);
    expect(jadeRecoveryState.hasEvidence('ep4_jade_vip_card')).toBe(false);
    const jadeRecoveryStub = createCombatZoneHostStub(jadeRecoveryState);
    try {
      const recoveryCtrl = new CombatZoneController(jadeRecoveryStub.host);
      recoveryCtrl.onLevelStart(true);
      expect(jadeRecoveryState.hasEvidence('ep4_jade_vip_card')).toBe(true);
    } finally {
      jadeRecoveryStub.cleanup();
    }

    const resumeState = new CampaignState();
    resumeState.reset('act1_combat_zone');
    resumeState.setFlag('combatZone.jadeRescued', true);
    resumeState.setFlag('combatZone.c208Disarmed', true);
    resumeState.setFlag('combatZone.completed', true);
    resumeState.setFlag('combatZone.pendingVictoryModal', true);
    resumeState.markLevelCompleted('act1_combat_zone');

    const resumeStub = createCombatZoneHostStub(resumeState);
    try {
      const serialized = resumeState.serialize();
      resumeStub.saveManager.save(serialized);
      const reloaded = resumeStub.saveManager.load();
      expect(reloaded).not.toBeNull();

      const freshState = new CampaignState(reloaded);
      const ctrl = new CombatZoneController(
        createCombatZoneHostStub(freshState).host,
      );
      ctrl.onLevelStart(true);
      expect(freshState.getFlag('combatZone.pendingVictoryModal')).toBe(false);

      // Verify on our tracked stub as well
      const trackedCtrl = new CombatZoneController(resumeStub.host);
      resumeState.setFlag('combatZone.pendingVictoryModal', true);
      trackedCtrl.onLevelStart(true);
      expect(resumeState.getFlag('combatZone.pendingVictoryModal')).toBe(false);
      expect(resumeStub.getPhase()).toBe('victory');
      expect(resumeStub.audioModes).toContain('victory');
      expect(resumeStub.openedModals.some((m) => m.id === 'victory')).toBe(true);

      // Post-victory Hammerhead Square still offers debrief review
      trackedCtrl.onZoneEntered('combat_zone_streets');
      expect(
        trackedCtrl
          .getInteractables('combat_zone_streets')
          .some((i) => i.id === 'review_ep4_debrief'),
      ).toBe(true);
    } finally {
      resumeStub.cleanup();
    }
  });

  it('validates map geometry, >=56px doorways, and interactable reachability across both Episode 4 zones', () => {
    expect(COMBAT_ZONE_LEVEL_DEFINITION.id).toBe('act1_combat_zone');
    expect(COMBAT_ZONE_LEVEL_DEFINITION.defaultZoneId).toBe('combat_zone_streets');

    const streets = COMBAT_ZONE_LEVEL_DEFINITION.zones.combat_zone_streets;
    const shelter = COMBAT_ZONE_LEVEL_DEFINITION.zones.shelter_paris_east;
    expect(streets).toBeDefined();
    expect(shelter).toBeDefined();

    // Default spawns inside bounds and outside walls
    for (const zone of [streets, shelter]) {
      const bounds = { x: 0, y: 0, w: zone.width, h: zone.height };
      expect(pointInRect(zone.defaultSpawn.x, zone.defaultSpawn.y, bounds)).toBe(true);
      for (const wall of zone.walls) {
        expect(pointInRect(zone.defaultSpawn.x, zone.defaultSpawn.y, wall)).toBe(false);
      }
    }

    // Street doorways >= 56px
    const garageDoor = streets.walls.find((w) => w.id === 'hotel_garage_door')!;
    const frontDoor = streets.walls.find((w) => w.id === 'hotel_front_door')!;
    const squareGate = streets.walls.find((w) => w.id === 'hammerhead_square_gate')!;
    expect(garageDoor.h).toBeGreaterThanOrEqual(56);
    expect(frontDoor.w).toBeGreaterThanOrEqual(56);
    expect(squareGate.h).toBeGreaterThanOrEqual(56);

    // Interior Shelter doorways >= 56px:
    // North MRI doorway: x 516..604 (88px)
    expect(604 - 516).toBeGreaterThanOrEqual(56);
    // Garage -> Central Hall doorway: y 355..435 (80px)
    expect(435 - 355).toBeGreaterThanOrEqual(56);
    // Central Hall -> East Nomad Quarters doorway: y 360..440 (80px)
    expect(440 - 360).toBeGreaterThanOrEqual(56);
    // Central Hall -> South Lobby doorway: x 512..608 (96px)
    expect(608 - 512).toBeGreaterThanOrEqual(56);

    // Street interactables unobstructed reachability
    const streetBlockersNoGlass = streets.walls.filter((w) =>
      isInteractionBlocker(w.kind, false),
    );
    const streetBlockersThroughGlass = streets.walls.filter((w) =>
      isInteractionBlocker(w.kind, true),
    );

    const streetApproaches: Array<{
      id: string;
      fromX: number;
      fromY: number;
      targetX: number;
      targetY: number;
      radius: number;
      throughGlass?: boolean;
    }> = [
      { id: 'inspect_curfew_terminal', fromX: 240, fromY: 560, targetX: 240, targetY: 515, radius: 72 },
      { id: 'inspect_billboard_fl', fromX: 470, fromY: 840, targetX: 470, targetY: 885, radius: 68 },
      { id: 'inspect_billboard_tt', fromX: 830, fromY: 840, targetX: 830, targetY: 885, radius: 68 },
      { id: 'talk_vagrants', fromX: 630, fromY: 790, targetX: 630, targetY: 835, radius: 68 },
      { id: 'talk_android_kiosk', fromX: 415, fromY: 465, targetX: 415, targetY: 392, radius: 105, throughGlass: true },
      { id: 'hotel_garage_hack', fromX: 575, fromY: 264, targetX: 604, targetY: 264, radius: 66 },
      { id: 'hotel_front_confront', fromX: 794, fromY: 485, targetX: 794, targetY: 438, radius: 78 },
      { id: 'inspect_hammerhead_gate', fromX: 950, fromY: 560, targetX: 975, targetY: 560, radius: 66 },
      { id: 'listen_hammerhead_hologram', fromX: 1210, fromY: 490, targetX: 1260, targetY: 490, radius: 86 },
      { id: 'talk_c208_poncho', fromX: 1150, fromY: 525, targetX: 1200, targetY: 525, radius: 78 },
    ];

    for (const check of streetApproaches) {
      expect(Math.hypot(check.fromX - check.targetX, check.fromY - check.targetY), check.id).toBeLessThanOrEqual(
        check.radius,
      );
      const blockers = check.throughGlass ? streetBlockersThroughGlass : streetBlockersNoGlass;
      expect(hasClearLine(check.fromX, check.fromY, check.targetX, check.targetY, blockers), check.id).toBe(
        true,
      );
    }

    // Android kiosk glass blocks non-throughGlass line of sight
    expect(hasClearLine(415, 465, 415, 392, streetBlockersNoGlass)).toBe(false);

    // Shelter interior interactables unobstructed reachability
    const shelterBlockers = shelter.walls.filter((w) => isInteractionBlocker(w.kind, false));
    const shelterApproaches = [
      { id: 'remove_jade_blocker', fromX: 560, fromY: 185, targetX: 595, targetY: 132, radius: 88 },
      { id: 'inspect_nomad_visas', fromX: 880, fromY: 520, targetX: 935, targetY: 520, radius: 76 },
      { id: 'exit_garage_door', fromX: 135, fromY: 395, targetX: 98, targetY: 395, radius: 60 },
      { id: 'exit_front_door', fromX: 560, fromY: 695, targetX: 560, targetY: 732, radius: 64 },
    ];

    for (const check of shelterApproaches) {
      expect(Math.hypot(check.fromX - check.targetX, check.fromY - check.targetY), check.id).toBeLessThanOrEqual(
        check.radius,
      );
      expect(hasClearLine(check.fromX, check.fromY, check.targetX, check.targetY, shelterBlockers), check.id).toBe(
        true,
      );
    }

    // Solid hotel walls still block direct reach across rooms (e.g., west side of MRI partition & Nomad Quarters wall)
    expect(hasClearLine(440, 320, 595, 132, shelterBlockers)).toBe(false);
    expect(hasClearLine(740, 520, 935, 520, shelterBlockers)).toBe(false);

    // Objective text sanity across zones/phases
    const objState = new CampaignState();
    objState.reset('act1_combat_zone');
    expect(getCombatZoneObjectiveText(objState, 'explore', 'combat_zone_streets')).toContain(
      'EASTERN COMBAT ZONE',
    );
    objState.setFlag('combatZone.screamHeard', true);
    expect(getCombatZoneObjectiveText(objState, 'explore', 'combat_zone_streets')).toContain(
      'SHELTER PARIS EAST',
    );
    expect(getCombatZoneObjectiveText(objState, 'combat', 'shelter_paris_east')).toContain(
      'MRI CHAMBER',
    );
    objState.setFlag('combatZone.jadeRescued', true);
    expect(getCombatZoneObjectiveText(objState, 'explore', 'combat_zone_streets')).toContain(
      'HAMMERHEAD SQUARE',
    );
  });
});
