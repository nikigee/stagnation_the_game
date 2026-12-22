import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Math: {
      Linear: (a: number, b: number, t: number) => a + (b - a) * t,
      Clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v)),
      Distance: {
        Between: (x1: number, y1: number, x2: number, y2: number) => Math.hypot(x2 - x1, y2 - y1),
      },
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
import type { Turret } from '@/entities/Turret';
import type { LevelHostContext, PartySpawnConfig } from '@/levels/LevelRegistry';
import { ENEMIES } from '@/data/enemies';
import { WEAPONS, WEAPON_SLOT_ORDER } from '@/data/weapons';
import { CombatSystem } from '@/systems/CombatSystem';
import { SettingsManager } from '@/core/SettingsManager';
import { EVIDENCE_LIST, LORE_ENTRIES } from '@/data/evidence';
import { getChapterMeta } from '@/data/campaign';
import { DialogueSystem } from '@/systems/DialogueSystem';
import { CombatZoneController } from '@/levels/combatZone/CombatZoneController';
import { LaPittController } from '@/levels/laPitt/LaPittController';
import { LA_PITT_LEVEL_DEFINITION } from '@/levels/laPitt/laPittMapData';
import {
  FN_RAL_PRICE,
  SUBDERMAL_ARMOR_BONUS_HP,
  SUBDERMAL_ARMOR_PRICE,
  canOpenHideoutTunnel,
  describeBlackMarketUpgrades,
  describeHideoutRoute,
  getLaPittObjectiveText,
} from '@/levels/laPitt/laPittRules';
import {
  buildArmorDealerDialogue,
  buildArmsDealerDialogue,
  buildBituitusConfessionDialogue,
  buildBituitusParleyDialogue,
  buildBituitusPhase2Dialogue,
  buildC208RiverRpgDialogue,
  buildContextualMitchCodec,
  buildCornerGuardDialogue,
  buildGamblingTableDialogue,
  buildLaPittOpeningDialogue,
  buildLouisDialogue,
  buildLuxuryAvDialogue,
  buildMadameDialogue,
  buildMetroClinicDialogue,
  buildMetroShakedownDialogue,
  buildPartyBanterDialogue,
  buildRaveClearedDialogue,
  buildRaveEntryDialogue,
  buildSupplyGuardsDialogue,
  buildTouristBarDialogue,
  buildTunnelKeypadDialogue,
  type LaPittDialogueCallbacks,
} from '@/data/dialogues/laPittDialogues';
import {
  RIVERBED_EPILOGUE_STAGES,
  buildRiverbedEpilogueBeats,
  flattenRiverbedEpilogueNodes,
  getRiverbedEpilogueLoreText,
} from '@/data/dialogues/riverbedEpilogueCinematicData';

function walkNodes(nodes: DialogueNode[], visit: (node: DialogueNode) => void): void {
  for (const node of nodes) {
    visit(node);
    for (const c of node.choices ?? []) {
      if (c.next) walkNodes(c.next, visit);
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

function stubLaPittCallbacks(): LaPittDialogueCallbacks {
  return {
    onBuyFnRal: vi.fn(),
    onBuyArmor: vi.fn(),
    onBuyStim: vi.fn(),
    onBuyAmmo: vi.fn(),
    onGamble: vi.fn(),
    onSupplyEavesdrop: vi.fn(),
    onSupplyBribe: vi.fn(),
    onStartSupplyAmbush: vi.fn(),
    onTriggerRaveTrap: vi.fn(),
    onStartMetroShakedown: vi.fn(),
    onPayMetroShakedown: vi.fn(),
    onDonateMetroClinic: vi.fn(),
    onClinicPatchUp: vi.fn(),
    onLouisTrustEarned: vi.fn(),
    onMadameTraceCode: vi.fn(),
    onUnlockTunnel: vi.fn(),
    onEnterPenthouse: vi.fn(),
    onStartBituitusBossFight: vi.fn(),
    onBituitusConfessionLogged: vi.fn(),
    onStartC208RpgClimax: vi.fn(),
    onFireC208Rpg: vi.fn(),
  };
}

function collectAllEp5Nodes(state: CampaignState): DialogueNode[] {
  const cb = stubLaPittCallbacks();
  const phases: LevelPhase[] = ['explore', 'combat', 'victory'];
  const zones = ['la_pitt_surface', 'la_pitt_metro', 'bituitus_penthouse'];

  return [
    ...buildLaPittOpeningDialogue(),
    ...buildCornerGuardDialogue(),
    ...buildArmsDealerDialogue(state, cb),
    ...buildArmorDealerDialogue(state, cb),
    ...buildTouristBarDialogue(),
    ...buildGamblingTableDialogue(state, cb),
    ...buildLuxuryAvDialogue(),
    ...buildSupplyGuardsDialogue(state, cb),
    ...buildRaveEntryDialogue(cb),
    ...buildRaveClearedDialogue(),
    ...buildTunnelKeypadDialogue(state, cb),
    ...buildLouisDialogue(state, cb),
    ...buildMetroShakedownDialogue(state, cb),
    ...buildMetroClinicDialogue(state, cb),
    ...buildMadameDialogue(state, cb),
    ...buildBituitusParleyDialogue(cb),
    ...buildBituitusPhase2Dialogue(),
    ...buildBituitusConfessionDialogue(cb),
    ...buildC208RiverRpgDialogue(cb),
    ...(['marcus', 'skye', 'houston'] as const).flatMap((m) =>
      zones.flatMap((z) => buildPartyBanterDialogue(m, state, z)),
    ),
    ...phases.flatMap((p) => zones.flatMap((z) => buildContextualMitchCodec(state, p, z))),
    ...flattenRiverbedEpilogueNodes(buildRiverbedEpilogueBeats()),
  ];
}

function createLaPittHostStub(state: CampaignState) {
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
  let turret: Turret | null = null;
  const spawnedHistory: Array<{ id: string; type: EnemyType; x: number; y: number }> = [];
  const allies = new Map<string, PartyAlly>();
  const audioModes: string[] = [];
  const openedModals: Array<{ id: string; data?: unknown }> = [];
  const launchedCinematics: Array<{ cinematicId: string; nextLevelId?: string; preserveState?: boolean }> = [];

  const unsubAudio = eventBus.on('audio:mode', ({ mode }) => audioModes.push(mode));
  const unsubModal = eventBus.on('modal:open', (p) => openedModals.push(p));
  const unsubCin = eventBus.on('scene:launch-cinematic', (p) => launchedCinematics.push(p));

  const player = {
    x: 140,
    y: 740,
    setPosition: vi.fn((nx: number, ny: number) => {
      player.x = nx;
      player.y = ny;
    }),
    switchWeapon: vi.fn(),
    syncWeaponTexture: vi.fn(),
  };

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
      setVisible: () => obj,
      setPosition: (nx: number, ny: number) => {
        obj.x = nx;
        obj.y = ny;
        return obj;
      },
      clear: () => obj,
      fillStyle: () => obj,
      fillRect: () => obj,
      fillTriangle: () => obj,
      lineStyle: () => obj,
      lineBetween: () => obj,
      strokeCircle: () => obj,
      beginPath: () => obj,
      moveTo: () => obj,
      lineTo: () => obj,
      strokePath: () => obj,
      clearTint: () => obj,
      destroy: vi.fn(),
    };
    return obj;
  };

  const host: LevelHostContext = {
    scene: {
      events: { once: vi.fn() },
      time: { delayedCall: vi.fn() },
      cameras: { main: { flash: vi.fn(), fadeOut: vi.fn(), shake: vi.fn() } },
      add: {
        image: vi.fn(() => makeMockDisplayObj()),
        sprite: vi.fn(() => makeMockDisplayObj()),
        rectangle: vi.fn(() => makeMockDisplayObj()),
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
    transitionZone: vi.fn((zoneId: string, spawnX: number, spawnY: number) => {
      state.setCurrentLocation('act1_la_pitt', zoneId);
      player.x = spawnX;
      player.y = spawnY;
    }),
    rebuildZoneWallsAndProps: vi.fn(),
    spawnEnemy: (id: string, type: EnemyType, x: number, y: number) => {
      const spec = ENEMIES[type];
      const enemy = {
        id,
        spec,
        x,
        y,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        alive: true,
        destroy: vi.fn(),
      } as unknown as Enemy;
      enemies.push(enemy);
      spawnedHistory.push({ id, type, x, y });
      return enemy;
    },
    clearEnemies: () => {
      enemies = [];
    },
    getEnemies: () => enemies,
    setTurret: (next: Turret | null) => {
      turret = next;
    },
    getTurret: () => turret,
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
    getPhase: () => phase,
    getTurret: () => turret,
    getEnemies: () => enemies,
    spawnedHistory,
    audioModes,
    openedModals,
    launchedCinematics,
    cleanup: () => {
      unsubAudio();
      unsubModal();
      unsubCin();
    },
  };
}

describe('Episode 5: La Pitt — Black Market, Metro, Bituitus Boss & Riverbed Epilogue', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces strict canon, anti-spoiler, Pliskin-POV, and verbatim opening guards', () => {
    const state = new CampaignState();
    state.reset('act1_la_pitt');

    const ep5Nodes = collectAllEp5Nodes(state);
    const ep5Text = extractText(ep5Nodes);
    const epilogueText = getRiverbedEpilogueLoreText();
    const ep5Evidence = EVIDENCE_LIST.filter((e) => e.levelId === 'act1_la_pitt');
    const ep5LoreIds = new Set([
      'louis_hobo_king',
      'eric_dupond_pons',
      'madame_psychic',
      'bituitus_fixer',
      'nanodigital_ens_conspiracy',
      'notre_dame_threat',
      'foreignlegion_rayner',
    ]);
    const ep5Lore = LORE_ENTRIES.filter((l) => ep5LoreIds.has(l.id));
    const ep5Meta = getChapterMeta('act1_la_pitt');

    expect(ep5Meta).toBeDefined();
    expect(ep5Meta!.status).toBe('playable');
    expect(ep5Evidence).toHaveLength(5);
    expect(ep5Lore).toHaveLength(7);

    const corpus = [
      ep5Text,
      epilogueText,
      ...ep5Evidence.map((e) => `${e.shortTitle} ${e.title} ${e.detail}`),
      ...ep5Lore.map((l) => `${l.title} ${l.summary}`),
      `${ep5Meta!.title} ${ep5Meta!.location} ${ep5Meta!.summary}`,
    ].join('\n');

    // Forbidden canon mistakes, future Act II/III spoilers, and Houston private mission leaks
    const forbidden: Array<[string, RegExp]> = [
      ['hercules', /\bhercules\b/i],
      ['cindy parker', /\bcindy\s+parker\b/i],
      ['carolina herrera', /\bcarolina\s+herrera\b/i],
      ['c-list', /\bc-list\b/i],
      ['bay state city', /\bbay\s+state\s+city\b/i],
      ['fake human', /\bfake\s+humans?\b/i],
      ['psi-human', /\bpsi-?humans?\b/i],
      ['olympus', /\bolympus\b/i],
      ['black triangle', /\bblack\s+triangle\b/i],
      ['high council', /\bhigh\s+council\b/i],
      ['cai', /\bcai\b/i],
      ['mission update', /mission\s+update/i],
      ['unassigned', /\bunassigned\b/i],
    ];
    for (const [label, pattern] of forbidden) {
      expect(corpus, `Forbidden token "${label}" leaked into Ep. 5`).not.toMatch(pattern);
    }

    // No 4th-wall "Episode 6" in dialogue speech
    expect(ep5Text).not.toMatch(/\bepisode\s+6\b/i);

    // Verbatim opening conversation from examples/episode5_marcus_pliskin.md
    const openingText = extractText(buildLaPittOpeningDialogue());
    expect(openingText).toContain('Neo-Jacobins');
    expect(openingText).toContain('7-11');
    expect(openingText).toContain('Greek');
    expect(openingText).toContain('privacy-conscious');
    expect(openingText).toContain('Takes it all in');

    // Required canon lore across Louis, Madame, Bituitus, and Riverbed Epilogue
    expect(corpus).toContain('Joy de Bolle');
    expect(corpus).toContain('Eric Dupond');
    expect(corpus).toContain('Caesar’s Empire');
    expect(corpus).toContain('NanoDigital');
    expect(corpus).toContain('PROJECT: Athena');
    expect(corpus).toMatch(/super AI/i);
    expect(corpus).toContain('Notre Dame');
    expect(corpus).toContain('FOREIGNLEGION');
    expect(corpus).toContain('Rayner');
    expect(corpus).toContain('Eiffel Tower');

    // Strict C208 rules: ONLY '...' text, c208_poncho portrait, c208.png preserved untouched
    const c208Nodes: DialogueNode[] = [];
    walkNodes(ep5Nodes, (node) => {
      if (node.portrait === 'c208_poncho' || node.speaker.toLowerCase().includes('c208')) {
        c208Nodes.push(node);
      }
    });
    expect(c208Nodes.length).toBeGreaterThanOrEqual(1);
    for (const node of c208Nodes) {
      expect(node.portrait).toBe('c208_poncho');
      expect(node.text).toBe('...');
    }
    expect(
      fs.existsSync(path.resolve(__dirname, '../src/assets/portraits/c208.png')),
    ).toBe(true);
    expect(RIVERBED_EPILOGUE_STAGES).toEqual([
      'ep5_riverbed_recap',
      'ep5_foreignlegion_rayner',
      'ep5_title_outro',
    ]);
  });

  it('supports all multi-route hideout leads (Louis + Madame, Supply Patrol, and The Rave Override)', () => {
    // Route A: Louis + Madame
    const s1 = new CampaignState();
    s1.reset('act1_la_pitt');
    expect(canOpenHideoutTunnel(s1)).toBe(false);
    s1.setFlag('laPitt.louisLocationKnown', true);
    expect(canOpenHideoutTunnel(s1)).toBe(false);
    expect(getLaPittObjectiveText(s1, 'explore', 'la_pitt_surface')).toMatch(/KEYPAD CODE/i);
    s1.setFlag('laPitt.madameCodeTraced', true);
    expect(canOpenHideoutTunnel(s1)).toBe(true);
    expect(describeHideoutRoute(s1)).toContain('Louis');
    expect(describeHideoutRoute(s1)).toContain('Madame');

    // Route B: The Rave Master Override opens tunnel solo
    const s2 = new CampaignState();
    s2.reset('act1_la_pitt');
    s2.setFlag('laPitt.raveOverrideLooted', true);
    expect(canOpenHideoutTunnel(s2)).toBe(true);
    expect(describeHideoutRoute(s2)).toContain('The Rave');

    // Route C: ENS Supply Patrol eavesdrop/loot
    const s3 = new CampaignState();
    s3.reset('act1_la_pitt');
    s3.setFlag('laPitt.supplyLocationKnown', true);
    s3.setFlag('laPitt.supplyCodeLooted', true);
    expect(canOpenHideoutTunnel(s3)).toBe(true);
    expect(describeHideoutRoute(s3)).toContain('ENS Supply Patrol');
  });

  it('purchases FN-RAL [Slot 5] and permanent Subdermal Armor (+35 Max HP) and carries over from Ep. 4', () => {
    // Verify Ep. 4 Victory chains into Ep. 5
    const ep4State = new CampaignState();
    ep4State.reset('act1_combat_zone');
    ep4State.addCredits(2500);
    const ep4Env = createLaPittHostStub(ep4State);
    const ep4Ctrl = new CombatZoneController(ep4Env.host);
    const ep4Summary = ep4Ctrl.getVictorySummary();
    expect(ep4Summary.nextLevelId).toBe('act1_la_pitt');
    expect(ep4Summary.nextLevelLabel).toContain('LA PITT');
    ep4Env.cleanup();

    // Advance Ep. 4 -> Ep. 5 preserving credits & absent Kostika
    ep4State.advanceToChapter('act1_la_pitt', 'la_pitt_surface');
    expect(ep4State.getCredits()).toBeGreaterThanOrEqual(2500);
    expect(ep4State.getPartyMember('kostika').status).toBe('absent');

    // Verify FN-RAL weapon spec is Slot 5
    expect(WEAPON_SLOT_ORDER).toContain('rifle_fn_ral');
    expect(WEAPONS.rifle_fn_ral.slot).toBe(5);

    const env = createLaPittHostStub(ep4State);
    const ctrl = new LaPittController(env.host);
    ctrl.onZoneEntered('la_pitt_surface');

    const startCredits = ep4State.getCredits();
    const startMaxHp = ep4State.getPlayer().maxHp;

    // Trigger Arms Dealer -> buy FN-RAL
    const armsShop = ctrl
      .getInteractables('la_pitt_surface')
      .find((i) => i.id === 'shop_arms_dealer')!;
    armsShop.action();
    env.dialogue.choose(0);
    expect(ep4State.hasWeapon('rifle_fn_ral')).toBe(true);
    expect(ep4State.getPlayer().ammo.rifle_fn_ral).toBe(40);
    expect(ep4State.getCredits()).toBe(startCredits - FN_RAL_PRICE);

    env.dialogue.clear();

    // Trigger Armor Dealer -> buy Subdermal Kevlar (+35 Max HP)
    const armorShop = ctrl
      .getInteractables('la_pitt_surface')
      .find((i) => i.id === 'shop_armor_dealer')!;
    armorShop.action();
    env.dialogue.choose(0);
    expect(ep4State.getPlayer().maxHp).toBe(startMaxHp + SUBDERMAL_ARMOR_BONUS_HP);
    expect(ep4State.getPlayer().hp).toBe(startMaxHp + SUBDERMAL_ARMOR_BONUS_HP);
    expect(ep4State.getCredits()).toBe(startCredits - FN_RAL_PRICE - SUBDERMAL_ARMOR_PRICE);
    expect(describeBlackMarketUpgrades(ep4State)).toContain('FN-RAL');
    expect(describeBlackMarketUpgrades(ep4State)).toContain('Subdermal Armor');

    // Max HP upgrade survives future chapter advance!
    ep4State.advanceToChapter('act1_eiffel_tower', 'eiffel_plaza');
    expect(ep4State.getPlayer().maxHp).toBe(startMaxHp + SUBDERMAL_ARMOR_BONUS_HP);
    expect(ep4State.hasWeapon('rifle_fn_ral')).toBe(true);

    env.cleanup();
  });

  it('runs Bituitus multi-phase boss fight -> Phase 2 turret/breachers -> confession -> C208 RPG -> Riverbed Epilogue & save-resume', () => {
    const state = new CampaignState();
    state.reset('act1_la_pitt');
    state.setCurrentLocation('act1_la_pitt', 'bituitus_penthouse');
    state.setFlag('laPitt.openingPlayed', true);

    const env = createLaPittHostStub(state);
    const ctrl = new LaPittController(env.host);
    ctrl.onZoneEntered('bituitus_penthouse');

    // Parley triggers when confronting Bituitus
    const confront = ctrl
      .getInteractables('bituitus_penthouse')
      .find((i) => i.id === 'confront_bituitus')!;
    confront.action();

    // Advance parley to choice and refuse bribe -> starts boss fight
    while (env.dialogue.isOpen() && !(env.dialogue.getCurrent()?.choices?.length)) {
      env.dialogue.advance();
    }
    env.dialogue.choose(0);
    env.dialogue.clear();

    expect(env.getPhase()).toBe('combat');
    expect(env.audioModes).toContain('boss_bituitus');
    const boss = env.getEnemies().find((e) => e.spec.type === 'bituitus_boss')!;
    expect(boss).toBeDefined();

    // Verify Phase 1 Boss Bar Snapshot
    const bar1 = ctrl.getBossBarSnapshot();
    expect(bar1).not.toBeNull();
    expect(bar1?.phase).toBe(1);
    expect(bar1?.hp).toBe(340);

    // Drop Bituitus below 50% HP -> triggers Phase 2 (Ceiling Laser Turret + 2 Breachers!)
    boss.hp = 150;
    ctrl.onUpdate(0.016, 'bituitus_penthouse');

    const bar2 = ctrl.getBossBarSnapshot();
    expect(bar2?.phase).toBe(2);
    expect(env.getTurret()).not.toBeNull();
    expect(env.spawnedHistory.filter((s) => s.type === 'ens_breacher')).toHaveLength(2);
    env.dialogue.clear();

    // Defeat Bituitus -> clears turret & guards, enqueues confession!
    boss.hp = 0;
    boss.alive = false;
    ctrl.onEnemyKilled(boss);

    expect(env.getPhase()).toBe('explore');
    expect(env.getTurret()).toBeNull();
    expect(state.getFlag('laPitt.bituitusDefeated')).toBe(true);
    expect(env.dialogue.isOpen()).toBe(true);

    // Advance through Bituitus's confession & C208's silent RPG climax!
    let guardSteps = 0;
    while (env.dialogue.isOpen() && guardSteps < 40) {
      env.dialogue.advance();
      guardSteps++;
    }

    expect(state.hasEvidence('ep5_nanodigital_athena')).toBe(true);
    expect(state.hasEvidence('ep5_notre_dame_plot')).toBe(true);
    expect(state.getFlag('laPitt.glassShattered')).toBe(true);
    expect(state.getFlag('laPitt.c208RpgFired')).toBe(true);
    expect(env.launchedCinematics).toContainEqual({
      cinematicId: 'ep5_riverbed_rayner',
      nextLevelId: 'act1_la_pitt',
      preserveState: true,
    });

    // C208 is NEVER spawned as an Enemy!
    expect(
      env.spawnedHistory.some((s) => s.id.toLowerCase().includes('c208')),
    ).toBe(false);

    // Simulate returning from Riverbed Epilogue CinematicScene (pendingVictoryModal)
    state.setFlag('laPitt.completed', true);
    state.setFlag('laPitt.pendingVictoryModal', true);
    ctrl.onLevelStart(true);
    expect(state.isLevelCompleted('act1_la_pitt')).toBe(true);
    expect(env.openedModals.some((m) => m.id === 'victory')).toBe(true);

    env.cleanup();
  });

  it('validates 3-zone La Pitt map geometry, clear spawns, and panoramic glass shatter flag', () => {
    for (const [zoneId, zone] of Object.entries(LA_PITT_LEVEL_DEFINITION.zones)) {
      const sp = zone.defaultSpawn;
      expect(sp.x, `${zoneId} spawn x`).toBeGreaterThan(24);
      expect(sp.x, `${zoneId} spawn x`).toBeLessThan(zone.width - 24);
      expect(sp.y, `${zoneId} spawn y`).toBeGreaterThan(24);
      expect(sp.y, `${zoneId} spawn y`).toBeLessThan(zone.height - 24);

      for (const wall of zone.walls) {
        if (wall.doorFlag) continue;
        expect(
          pointInRect(sp.x, sp.y, wall),
          `${zoneId} default spawn inside wall`,
        ).toBe(false);
      }
    }

    const glassWall = LA_PITT_LEVEL_DEFINITION.zones.bituitus_penthouse.walls.find(
      (w) => w.id === 'penthouse_panoramic_glass',
    );
    expect(glassWall).toBeDefined();
    expect(glassWall!.kind).toBe('glass');
    expect(glassWall!.doorFlag).toBe('laPitt.glassShattered');
    expect(glassWall!.blocksSight).toBe(false);
  });

  it('does not crash CombatSystem.update when killing Bituitus mid-projectile-loop triggers clearTransient()', () => {
    const state = new CampaignState();
    state.reset('act1_la_pitt');
    const storageMap = new Map<string, string>();
    const settings = new SettingsManager({
      getItem: (k) => storageMap.get(k) ?? null,
      setItem: (k, v) => storageMap.set(k, v),
      removeItem: (k) => storageMap.delete(k),
    });

    const mkObj = () => {
      const o: Record<string, unknown> = {
        setDepth: () => o,
        setStrokeStyle: () => o,
        setTint: () => o,
        setScale: () => o,
        setRotation: () => o,
        setAlpha: () => o,
        setPosition: () => o,
        destroy: vi.fn(),
      };
      return o;
    };
    const mockScene = {
      cameras: { main: { shake: vi.fn() } },
      add: {
        circle: vi.fn(() => mkObj()),
        image: vi.fn(() => mkObj()),
        text: vi.fn(() => mkObj()),
      },
      tweens: { add: vi.fn() },
    } as unknown as Phaser.Scene;

    const combat = new CombatSystem(mockScene, state, settings);
    // Fire multiple ally & enemy projectiles so projectiles[] has several items in flight
    combat.fireAllySupportShot(500, 440, 0, 0x00f0ff, 25);
    combat.fireAllySupportShot(500, 440, 0, 0x00f0ff, 25);
    combat.fireAllySupportShot(880, 440, 0, 0x00f0ff, 40); // hits boss on this tick!

    const boss = {
      id: 'bituitus_boss',
      spec: ENEMIES.bituitus_boss,
      x: 895,
      y: 440,
      hp: 20,
      maxHp: 340,
      alive: true,
      applyDamage: vi.fn(() => {
        boss.alive = false;
        return true;
      }),
    } as unknown as Enemy;

    const player = { x: 400, y: 440, radius: 14, takeDamage: vi.fn(() => false) };
    let bossKilledCalls = 0;

    // Previously threw TypeError: Cannot read properties of undefined (reading 'x')
    // when clearTransient() wiped projectiles[] while the backward for-loop continued!
    expect(() =>
      combat.update(
        0.016,
        player as unknown as Parameters<CombatSystem['update']>[1],
        [boss],
        null,
        [],
        vi.fn(),
        () => {
          bossKilledCalls++;
          combat.clearTransient();
        },
        vi.fn(),
        vi.fn(),
      ),
    ).not.toThrow();

    expect(bossKilledCalls).toBe(1);
  });
});
