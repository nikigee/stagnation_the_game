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
import type { DialogueNode, EnemyType, LevelPhase } from '@/core/Types';
import type { CutsceneStep } from '@/systems/CutsceneSystem';
import type { Enemy } from '@/entities/Enemy';
import type { PartyAlly } from '@/entities/PartyAlly';
import type { LevelHostContext, PartySpawnConfig } from '@/levels/LevelRegistry';
import { CombatZoneController } from '@/levels/combatZone/CombatZoneController';
import { COMBAT_ZONE_LEVEL_DEFINITION } from '@/levels/combatZone/combatZoneMapData';
import {
  TRAUMA_SURVIVAL_DURATION_SEC,
  canEnterHammerheadSquare,
  describeC208Standoff,
  describeShelterApproach,
  formatCountdownMMSS,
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
  buildC208FinalSilenceDialogue,
  buildC208SilentUploadDialogue,
  buildC208StandoffDialogue,
  buildContextualMitchCodec,
  buildCurfewTerminalDialogue,
  buildGarageDoorDialogue,
  buildHammerheadEntranceCutsceneDialogue,
  buildHammerheadHologramDialogue,
  buildHotelScreamDialogue,
  buildJadeBlockerDialogue,
  buildNomadFrontConfrontationDialogue,
  buildNomadVisasDialogue,
  buildPartyBanterDialogue,
  buildPostC208ReactionDialogue,
  buildRooftopPsychoDialogue,
  buildTraumaSurvivalStartDialogue,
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
    onHostageIdentified: () => {
      state.setFlag('combatZone.hostageIdentified', true);
    },
    onPullJadeBlocker: () => {
      state.setFlag('combatZone.survivalActive', true);
    },
    onBeginSurvivalWaves: vi.fn(),
    onFinalizeTraumaBreach: () => {
      state.setFlag('combatZone.jadeRescued', true);
      state.addEvidence('ep4_jade_vip_card');
    },
    onRevealHammerhead: () => {
      state.setFlag('combatZone.hammerheadRevealed', true);
    },
    onFocusAttentionOnC208: vi.fn(),
    onFinishHologramIntro: () => {
      state.setFlag('combatZone.hologramMonologueDone', true);
    },
    onStartC208Disarm: vi.fn(),
    onContinueAfterC208Pause: vi.fn(),
    onC208Vanish: vi.fn(),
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
    buildTraumaSurvivalStartDialogue(cb),
    buildTraumaTeamBreachDialogue(true, cb),
    buildTraumaTeamBreachDialogue(false, cb),
    buildHammerheadEntranceCutsceneDialogue(cb),
    buildHammerheadHologramDialogue(),
    buildC208StandoffDialogue(cb),
    buildC208SilentUploadDialogue(cb),
    buildC208FinalSilenceDialogue(cb),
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
    x: 165,
    y: 1140,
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
      setText: () => obj,
      setColor: () => obj,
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

  it('enforces strict canon, anti-spoiler, reveal pacing, and UI Episode terminology guards', () => {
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
      ['carolina herrera', /\bcarolina\s+herrera\b/i],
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

    // Episode 4 spoiler-free & in-universe immersion sweep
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
    expect(ep4DialogueCorpus).not.toContain('**');
    // No fourth-wall "Episode 5" in dialogue, and no VIP/backstage card given by Jade Parker
    expect(ep4DialogueCorpus).not.toMatch(/\bepisode\s+\d+\b/i);
    expect(ep4DialogueCorpus).not.toMatch(/\bvip\b|\bbackstage\b/i);

    // Arrival banter covers Mitch's La Pitt reminder + Houston asking French street-kid Marcus
    const arrivalText = extractDialogueText(buildArrivalBanterDialogue(state));
    expect(arrivalText).toContain('La Pitt');
    expect(arrivalText).toMatch(/French local|street-kid/i);
    expect(arrivalText).toMatch(/no idea|avoid going too deep/i);

    // Jade Parker speaks only weakly ("...thank you...") during extraction
    const breachNodes = buildTraumaTeamBreachDialogue(true, stubCombatZoneCallbacks(state));
    const jadeSpoken = breachNodes.filter(
      (n) => n.portrait === 'jade_parker' && n.text.includes('“'),
    );
    expect(jadeSpoken).toHaveLength(1);
    expect(jadeSpoken[0].text).toBe('“...thank you...”');

    // Required canon strings
    expect(ep4ScopedCorpus).toContain('Jade Parker');
    expect(ep4ScopedCorpus).toContain('A-list popstar');
    expect(ep4ScopedCorpus).toContain('Trenton Parker');
    expect(globalCorpus).toContain('Hades');
    expect(globalCorpus).toContain('Baystate City');

    // Reveal-pacing guards: NO premature Jade Parker or Hammerhead leaks before discovery!
    expect(ep4Chapter!.summary).not.toMatch(/jade\s+parker/i);
    expect(ep4Chapter!.summary).not.toMatch(/hammerhead/i);

    const preDiscoveryText = [
      extractDialogueText(buildHotelScreamDialogue()),
      extractDialogueText(buildContextualMitchCodec(state, 'explore', 'shelter_paris_east')),
      extractDialogueText(buildContextualMitchCodec(state, 'combat', 'shelter_paris_east')),
      getCombatZoneObjectiveText(state, 'explore', 'shelter_paris_east'),
      getCombatZoneObjectiveText(state, 'combat', 'shelter_paris_east'),
    ].join('\n');
    expect(preDiscoveryText).not.toMatch(/jade/i);
    expect(buildHotelScreamDialogue()[0].portrait).not.toBe('jade_parker');

    // After Jade rescued, BEFORE stepping into Place de l'Est -> NO premature Hammerhead name leaks!
    const postRescuePreSquare = new CampaignState();
    postRescuePreSquare.reset('act1_combat_zone');
    postRescuePreSquare.setFlag('combatZone.hostageIdentified', true);
    postRescuePreSquare.setFlag('combatZone.jadeRescued', true);
    const postRescuePreSquareText = [
      extractDialogueText(buildTraumaTeamBreachDialogue(true, stubCombatZoneCallbacks(postRescuePreSquare))),
      extractDialogueText(buildPartyBanterDialogue('marcus', postRescuePreSquare)),
      extractDialogueText(buildPartyBanterDialogue('houston', postRescuePreSquare)),
      extractDialogueText(buildContextualMitchCodec(postRescuePreSquare, 'explore', 'combat_zone_streets')),
      getCombatZoneObjectiveText(postRescuePreSquare, 'explore', 'combat_zone_streets'),
      ...COMBAT_ZONE_LEVEL_DEFINITION.zones.combat_zone_streets.signs.map((s) => s.text),
    ].join('\n');
    expect(postRescuePreSquareText).not.toMatch(/hammerhead/i);

    // Level Select hides coming_soon episodes (Ep. 1 - Ep. 7 playable; Act II+ hidden)
    const playableAct1 = CAMPAIGN_CHAPTERS.filter((c) => c.act === 1 && c.status === 'playable');
    expect(playableAct1.map((c) => c.id)).toEqual([
      'act1_halo_grotto',
      'act1_suites_la_rosiere',
      'act1_oxxo',
      'act1_combat_zone',
      'act1_la_pitt',
      'act1_eiffel_tower',
      'act1_notre_dame',
    ]);
    expect(getChapterMeta('act1_eiffel_tower')?.chapterNumber).toBe(6);
    expect(getChapterMeta('act1_eiffel_tower')?.status).toBe('playable');
    expect(getChapterMeta('act1_notre_dame')?.chapterNumber).toBe(7);
    expect(getChapterMeta('act1_notre_dame')?.status).toBe('playable');
    expect(getChapterMeta('act2_kuroshita_heist')?.status).toBe('coming_soon');

    // UI/data/level/scene strings use Episode/Ep. exclusively (never user-facing Chapter/Ch.)
    const rootDir = path.resolve(__dirname, '..');
    const sourceFiles = [
      ...collectTsFiles(path.join(rootDir, 'src/ui')),
      ...collectTsFiles(path.join(rootDir, 'src/data')),
      ...collectTsFiles(path.join(rootDir, 'src/levels')),
      ...collectTsFiles(path.join(rootDir, 'src/scenes')),
    ];
    const badUserFacingTerm =
      /(?<![_-])\bchapters?\b(?![_-])|(?<![a-zA-Z0-9_.-])\bch\.(?=\s*\d|\s|$)/i;
    for (const filePath of sourceFiles) {
      const stripped = fs
        .readFileSync(filePath, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '')
        .replace(/data-tab="chapters"|'chapters'|\bconst chapters\b|\bchapters\s*(?=\[|\.)/g, '');
      expect(
        stripped,
        `Unexpected Chapter/Ch. term in ${path.relative(rootDir, filePath)}`,
      ).not.toMatch(badUserFacingTerm);
    }

    const mainMenuSrc = fs.readFileSync(path.join(rootDir, 'src/ui/MainMenuUI.ts'), 'utf8');
    expect(mainMenuSrc).toContain('ACT I COMPLETE (EP. 1 – EP. 7 PLAYABLE)');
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
    // 3 standoff choices + 1 silent upload pause + 1 final silence before vanish
    expect(ponchoNodeCount).toBe(5);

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
    expect(loreText).toMatch(/10\s*pm curfew/i);
    expect(loreText).toContain('National Security Hotline');
    expect(loreText).toContain('Joy de Bolle');
    expect(loreText).toContain('Eden Club');
    expect(loreText).toContain('There was no bombing.');
    expect(loreText).toContain('I thought I saw you there...');
    expect(loreText).toContain('I didn’t know detectives believe in coincidence.');
    expect(loreText).toContain('They don’t.');
    expect(loreText).toContain('ACT I // EPISODE 04');
    expect(loreText).toContain('STATE OF EMERGENCY');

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
    while (dlg.isOpen() && guard < 60) {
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
    expect(state.hasWeapon('smg_tech_assault')).toBe(true);
    expect(state.getCredits()).toBe(750);
  });

  it('supports Shelter Paris East stealth/front approaches, Captive->Jade reveal, and 90-second wave survival culminating in Trauma Team breach', () => {
    // 1) Garage stealth WITH Techscanner + Captive label before identification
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

      ctrl
        .getInteractables('combat_zone_streets')
        .find((i) => i.id === 'enter_shelter_garage')!
        .action();
      ctrl.onZoneEntered('shelter_paris_east');
      expect(scannerHost.getPhase()).toBe('explore');
      // Captive's name is hidden until Pliskin inspects the MRI machine!
      expect(scannerHost.allies.get('jade_parker')?.profile.name).toBe('Captive');
      expect(describeShelterApproach(scannerState)).toContain('Techscanner Slice');
    } finally {
      scannerHost.cleanup();
    }

    // 2) Full 90-second wave survival flow (mid-combat blocker pull -> 4 waves -> Trauma Team AV-4 breach wipes remaining Nomads)
    const state = new CampaignState();
    state.reset('act1_combat_zone');
    const stub = createCombatZoneHostStub(state);
    try {
      const ctrl = new CombatZoneController(stub.host);
      ctrl.onLevelStart(false);
      ctrl.onZoneEntered('combat_zone_streets');
      stub.dialogue.clear();

      // Garage entry without Techscanner
      ctrl
        .getInteractables('combat_zone_streets')
        .find((i) => i.id === 'hotel_garage_hack')!
        .action();
      expect(stub.dialogue.choose(0)).toBe(true);
      ctrl
        .getInteractables('combat_zone_streets')
        .find((i) => i.id === 'enter_shelter_garage')!
        .action();
      ctrl.onZoneEntered('shelter_paris_east');

      // East Quarters VISAs
      ctrl
        .getInteractables('shelter_paris_east')
        .find((i) => i.id === 'inspect_nomad_visas')!
        .action();
      stub.dialogue.advance();
      stub.dialogue.advance();
      expect(state.hasEvidence('ep4_nomad_visas')).toBe(true);

      // Firing alerts hotel Nomads
      expect(ctrl.onPlayerFire('shelter_paris_east')).toBe(false);
      expect(stub.getPhase()).toBe('combat');
      expect(stub.getEnemies().length).toBe(4);

      // Mid-combat MRI interactable still accessible via allowInCombat and does NOT spoil Jade's name yet
      const combatInteractables = ctrl.getInteractables('shelter_paris_east');
      const blocker = combatInteractables.find((i) => i.id === 'remove_jade_blocker');
      expect(blocker).toBeDefined();
      expect(blocker!.allowInCombat).toBe(true);
      expect(blocker!.label).toBe('INSPECT CAPTIVE IN MRI MACHINE');

      // Inspecting identifies Jade Parker and lets Pliskin pull the signal blocker
      blocker!.action();
      expect(state.getFlag('combatZone.hostageIdentified')).toBe(true);
      expect(stub.allies.get('jade_parker')?.profile.name).toBe('Jade Parker');
      expect(stub.dialogue.choose(0)).toBe(true); // Rip the blocker off -> 90s holdout starts!

      // Advance the 3-node Trauma Team dispatch / Nomad swarm alert
      expect(stub.dialogue.isOpen()).toBe(true);
      while (stub.dialogue.isOpen()) {
        stub.dialogue.advance();
      }

      // 90-second survival is now LIVE!
      expect(state.getFlag('combatZone.survivalActive')).toBe(true);
      expect(state.getFlag('combatZone.hadMidCombatBreach')).toBe(true);
      expect(state.getFlag('combatZone.jadeRescued')).toBeFalsy();
      expect(stub.getPhase()).toBe('combat');
      expect(ctrl.getObjectiveText()).toContain('01:30');
      expect(ctrl.getObjectiveText()).toContain('WAVE 1/4');

      // Killing all currently spawned enemies during survival MUST NOT end combat early!
      for (const e of [...stub.getEnemies()]) {
        e.applyDamage(9999, 0, 0);
        ctrl.onEnemyKilled(e);
      }
      expect(stub.getPhase()).toBe('combat');
      expect(state.getFlag('combatZone.jadeRescued')).toBeFalsy();

      // Advance through Waves 2 (68s left), 3 (45s left), and 4 (22s left)
      ctrl.onUpdate(23, 'shelter_paris_east'); // 67s remaining -> Wave 2 spawns!
      expect(ctrl.getObjectiveText()).toContain('WAVE 2/4');
      expect(stub.getEnemies().filter((e) => e.alive).length).toBeGreaterThan(0);

      ctrl.onUpdate(23, 'shelter_paris_east'); // 44s remaining -> Wave 3 spawns!
      expect(ctrl.getObjectiveText()).toContain('WAVE 3/4');

      ctrl.onUpdate(23, 'shelter_paris_east'); // 21s remaining -> Wave 4 spawns!
      expect(ctrl.getObjectiveText()).toContain('WAVE 4/4');
      expect(stub.getEnemies().filter((e) => e.alive).length).toBeGreaterThan(0);

      // Hit 00:00 -> Trauma Team AV-4 breaches and wipes EVERY remaining live Nomad!
      const clearTransientSpy = stub.host.combat.clearTransient as ReturnType<typeof vi.fn>;
      clearTransientSpy.mockClear();
      ctrl.onUpdate(22, 'shelter_paris_east');
      expect(clearTransientSpy).toHaveBeenCalled();
      expect(state.getFlag('combatZone.survivalActive')).toBe(false);
      expect(state.getFlag('combatZone.jadeRescued')).toBe(true);
      expect(state.getFlag('combatZone.shelterCleared')).toBe(true);
      expect(state.hasEvidence('ep4_jade_vip_card')).toBe(true);
      expect(stub.getEnemies()).toHaveLength(0);
      expect(isShelterClearedOrExtracted(state)).toBe(true);
      expect(canEnterHammerheadSquare(state)).toBe(true);
      expect(describeShelterApproach(state)).toContain('90s Mid-Combat Holdout');

      // Complete Trauma Team breach dialogue
      expect(stub.dialogue.isOpen()).toBe(true);
      while (stub.dialogue.isOpen()) {
        stub.dialogue.advance();
      }
      expect(stub.getPhase()).toBe('explore');
      expect(formatCountdownMMSS(TRAUMA_SURVIVAL_DURATION_SEC)).toBe('01:30');
    } finally {
      stub.cleanup();
    }

    // 3) Restart during 90-second survival cleanly resets the holdout at the MRI doorway
    const restartState = new CampaignState();
    restartState.reset('act1_combat_zone');
    restartState.setCurrentLocation('act1_combat_zone', 'shelter_paris_east');
    restartState.setFlag('combatZone.hostageIdentified', true);
    restartState.setFlag('combatZone.survivalActive', true);
    restartState.setFlag('combatZone.activeEncounter', 'trauma_survival');
    restartState.snapshotCheckpoint();
    const restartStub = createCombatZoneHostStub(restartState);
    try {
      const ctrl = new CombatZoneController(restartStub.host);
      ctrl.onZoneEntered('shelter_paris_east');
      ctrl.onUpdate(40, 'shelter_paris_east');
      ctrl.onRestartEncounter();
      expect(restartStub.getPhase()).toBe('combat');
      expect(ctrl.getObjectiveText()).toContain('01:30');
      expect(restartStub.player.x).toBe(560);
      expect(restartStub.player.y).toBe(195);
    } finally {
      restartStub.cleanup();
    }
  });

  it('forces Hammerhead hologram lecture before C208 standoff, syncs Rite Of Passage audio & rain, and resolves drawn-out C208 CQC disarm across all approaches', () => {
    // 1) Gating, mandatory hologram entrance -> focus C208 -> unlock talk_c208_poncho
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

      // Rescue Jade -> East Sector Shutter opens, but C208 standoff is STILL gated until hologram lecture plays!
      gateState.setFlag('combatZone.jadeRescued', true);
      expect(canEnterHammerheadSquare(gateState)).toBe(true);
      expect(
        ctrl.getInteractables('combat_zone_streets').some((i) => i.id === 'talk_c208_poncho'),
      ).toBe(false);
      expect(
        ctrl.getInteractables('combat_zone_streets').some((i) => i.id === 'listen_hammerhead_hologram'),
      ).toBe(false);

      // Cross into Place de l'Est (x >= 2545) -> Rite Of Passage.mp3 plays + mandatory hologram entrance cutscene!
      gateStub.audioModes.length = 0;
      gateStub.rainOverrides.length = 0;
      gateStub.player.x = 2560;
      gateStub.player.y = 950;
      expect(isInsideHammerheadSquare(gateStub.player.x, gateStub.player.y)).toBe(true);
      ctrl.onUpdate(0.016, 'combat_zone_streets');

      expect(gateStub.audioModes).toContain('c208_hologram');
      expect(gateStub.rainOverrides).toContain(1.65);
      expect(gateStub.dialogue.isOpen()).toBe(true);
      expect(gateState.getFlag('combatZone.hammerheadRevealed')).toBeFalsy();

      // Advance through all mandatory hologram monologue + C208 attention pan nodes
      const heardSpeakers: string[] = [];
      while (gateStub.dialogue.isOpen()) {
        heardSpeakers.push(gateStub.dialogue.getCurrent()!.speaker);
        gateStub.dialogue.advance();
      }
      expect(heardSpeakers.some((s) => s.includes('HAMMERHEAD'))).toBe(true);
      expect(gateState.getFlag('combatZone.hammerheadRevealed')).toBe(true);
      expect(gateState.getFlag('combatZone.hologramMonologueDone')).toBe(true);
      // Rain intensified when attention turned to C208
      expect(gateStub.rainOverrides).toContain(2.15);

      // Now BOTH hologram replay AND talk_c208_poncho are unlocked!
      expect(
        ctrl.getInteractables('combat_zone_streets').some((i) => i.id === 'talk_c208_poncho'),
      ).toBe(true);
      expect(
        ctrl.getInteractables('combat_zone_streets').some((i) => i.id === 'listen_hammerhead_hologram'),
      ).toBe(true);

      // Step back west out of Place de l'Est -> restores ambient + rain null
      gateStub.audioModes.length = 0;
      gateStub.rainOverrides.length = 0;
      gateStub.player.x = 2250;
      ctrl.onUpdate(0.016, 'combat_zone_streets');
      expect(gateStub.audioModes).toContain('combat_zone_ambient');
      expect(gateStub.rainOverrides).toContain(null);
    } finally {
      gateStub.cleanup();
    }

    // 2) All 3 standoff choices + gunfire intercept resolve drawn-out C208 disarm & complete Episode 4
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
      state.setFlag('combatZone.hammerheadRevealed', true);
      state.setFlag('combatZone.hologramMonologueDone', true);
      state.setFlag('combatZone.shelterEntryMethod', 'garage');

      const stub = createCombatZoneHostStub(state);
      try {
        const ctrl = new CombatZoneController(stub.host);
        ctrl.onLevelStart(false);
        if (approach === 'threshold_shot_intercepted') {
          stub.player.x = 2350;
          stub.player.y = 960;
        } else {
          stub.player.x = 2720;
          stub.player.y = 780;
        }
        ctrl.onZoneEntered('combat_zone_streets');
        stub.dialogue.clear();

        if (approach === 'shot_intercepted' || approach === 'threshold_shot_intercepted') {
          expect(ctrl.onPlayerFire('combat_zone_streets')).toBe(true);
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
          stub.dialogue.advance(); // tension turn node
          stub.dialogue.advance(); // triggers disarm cutscene
        }

        // Advance through drawn-out CQC disarm aftermath -> optic lock "..." -> data upload -> final "..." -> vanish -> crew reaction
        let sawPonchoSilence = 0;
        let guard = 0;
        while (stub.dialogue.isOpen() && guard < 30) {
          guard++;
          const cur = stub.dialogue.getCurrent();
          if (cur?.portrait === 'c208_poncho') {
            sawPonchoSilence++;
            expect(cur.text.trim()).toBe('...');
          }
          stub.dialogue.advance();
        }

        expect(sawPonchoSilence).toBeGreaterThanOrEqual(2);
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

        expect(stub.openedModals.find((m) => m.id === 'victory')).toBeDefined();
        expect(describeC208Standoff(state)).not.toBe('Unresolved');
      } finally {
        stub.cleanup();
      }
    }
  });

  it('chains Ep. 3 -> Ep. 4 carryover cleanly and reopens Victory Debrief on pendingVictoryModal save-resume', () => {
    const state = new CampaignState();
    state.unlockWeapon('smg_tech_assault', 25);
    state.setFlag('grotto.techscannerLooted', true);
    state.addEvidence('grotto_techscanner');
    state.addCredits(400);
    state.addStims(2);
    state.advanceToChapter('act1_oxxo', 'oxxo_street_store');
    state.setFlag('oxxo.houstonTrust', 'cooperative');
    state.setFlag('oxxo.pingIntelExtracted', true);

    const oxxoStub = createCombatZoneHostStub(state);
    try {
      const oxxoCtrl = new OxxoController(oxxoStub.host);
      const oxxoSummary = oxxoCtrl.getVictorySummary();
      expect(oxxoSummary.nextLevelId).toBe('act1_combat_zone');
      expect(oxxoSummary.nextLevelLabel).toContain('EP. 4');
    } finally {
      oxxoStub.cleanup();
    }

    state.advanceToChapter('act1_combat_zone', 'combat_zone_streets');
    expect(state.getCurrentLevelId()).toBe('act1_combat_zone');
    expect(state.hasWeapon('smg_tech_assault')).toBe(true);
    expect(state.getPartyMember('kostika').status).toBe('absent');

    const resumeState = new CampaignState();
    resumeState.reset('act1_combat_zone');
    resumeState.setFlag('combatZone.jadeRescued', true);
    resumeState.setFlag('combatZone.c208Disarmed', true);
    resumeState.setFlag('combatZone.completed', true);
    resumeState.setFlag('combatZone.pendingVictoryModal', true);
    resumeState.markLevelCompleted('act1_combat_zone');

    const resumeStub = createCombatZoneHostStub(resumeState);
    try {
      const trackedCtrl = new CombatZoneController(resumeStub.host);
      trackedCtrl.onLevelStart(true);
      expect(resumeState.getFlag('combatZone.pendingVictoryModal')).toBe(false);
      expect(resumeStub.getPhase()).toBe('victory');
      expect(resumeStub.openedModals.some((m) => m.id === 'victory')).toBe(true);
    } finally {
      resumeStub.cleanup();
    }
  });

  it('validates expanded 3200x1560 Combat Zone geometry, >=56px doorways, and interactable reachability across both Episode 4 zones', () => {
    expect(COMBAT_ZONE_LEVEL_DEFINITION.id).toBe('act1_combat_zone');
    const streets = COMBAT_ZONE_LEVEL_DEFINITION.zones.combat_zone_streets;
    const shelter = COMBAT_ZONE_LEVEL_DEFINITION.zones.shelter_paris_east;

    // Confirm significantly expanded Combat Zone streets
    expect(streets.width).toBeGreaterThanOrEqual(3000);
    expect(streets.height).toBeGreaterThanOrEqual(1500);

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

    // Street interactables unobstructed reachability on expanded 3200x1560 layout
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
      { id: 'inspect_curfew_terminal', fromX: 355, fromY: 965, targetX: 355, targetY: 915, radius: 76 },
      { id: 'inspect_billboard_fl', fromX: 840, fromY: 1345, targetX: 840, targetY: 1396, radius: 76 },
      { id: 'inspect_billboard_tt', fromX: 1860, fromY: 1345, targetX: 1860, targetY: 1396, radius: 76 },
      { id: 'talk_vagrants', fromX: 1240, fromY: 1360, targetX: 1240, targetY: 1412, radius: 76 },
      { id: 'talk_android_kiosk', fromX: 845, fromY: 835, targetX: 845, targetY: 750, radius: 112, throughGlass: true },
      { id: 'hotel_garage_hack', fromX: 1640, fromY: 398, targetX: 1676, targetY: 398, radius: 70 },
      { id: 'hotel_front_confront', fromX: 1930, fromY: 705, targetX: 1930, targetY: 650, radius: 84 },
      { id: 'inspect_hammerhead_gate', fromX: 2285, fromY: 960, targetX: 2318, targetY: 960, radius: 72 },
      { id: 'listen_hammerhead_hologram', fromX: 2805, fromY: 740, targetX: 2860, targetY: 740, radius: 90 },
      { id: 'talk_c208_poncho', fromX: 2715, fromY: 780, targetX: 2770, targetY: 780, radius: 82 },
    ];

    for (const check of streetApproaches) {
      expect(
        Math.hypot(check.fromX - check.targetX, check.fromY - check.targetY),
        check.id,
      ).toBeLessThanOrEqual(check.radius);
      const blockers = check.throughGlass ? streetBlockersThroughGlass : streetBlockersNoGlass;
      expect(
        hasClearLine(check.fromX, check.fromY, check.targetX, check.targetY, blockers),
        check.id,
      ).toBe(true);
    }

    expect(hasClearLine(845, 835, 845, 750, streetBlockersNoGlass)).toBe(false);

    // Shelter interior interactables & survival spawn points unobstructed
    const shelterBlockers = shelter.walls.filter((w) => isInteractionBlocker(w.kind, false));
    const shelterApproaches = [
      { id: 'remove_jade_blocker', fromX: 560, fromY: 185, targetX: 595, targetY: 132, radius: 88 },
      { id: 'inspect_nomad_visas', fromX: 880, fromY: 520, targetX: 935, targetY: 520, radius: 76 },
      { id: 'exit_garage_door', fromX: 135, fromY: 395, targetX: 98, targetY: 395, radius: 60 },
      { id: 'exit_front_door', fromX: 560, fromY: 695, targetX: 560, targetY: 732, radius: 64 },
    ];

    for (const check of shelterApproaches) {
      expect(
        Math.hypot(check.fromX - check.targetX, check.fromY - check.targetY),
        check.id,
      ).toBeLessThanOrEqual(check.radius);
      expect(
        hasClearLine(check.fromX, check.fromY, check.targetX, check.targetY, shelterBlockers),
        check.id,
      ).toBe(true);
    }

    // All 90-second survival enemy spawn coordinates strictly clear of walls/cover
    const survivalSpawns: Array<[number, number]> = [
      [520, 650],
      [610, 655],
      [560, 670],
      [560, 675],
      [560, 680],
      [525, 675],
      [615, 675],
      [625, 660],
      [185, 395],
      [875, 400],
    ];
    for (const [sx, sy] of survivalSpawns) {
      for (const wall of shelter.walls) {
        expect(pointInRect(sx, sy, wall), `Survival spawn (${sx},${sy}) overlaps wall`).toBe(
          false,
        );
      }
    }
  });
});
