import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Math: {
      Linear: (a: number, b: number, t: number) => a + (b - a) * t,
      Clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v)),
      Distance: {
        Between: (x1: number, y1: number, x2: number, y2: number) =>
          Math.hypot(x2 - x1, y2 - y1),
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
import type { LevelHostContext, PartySpawnConfig } from '@/levels/LevelRegistry';
import { DialogueSystem } from '@/systems/DialogueSystem';
import { ENEMIES } from '@/data/enemies';
import { WEAPONS, WEAPON_SLOT_ORDER } from '@/data/weapons';
import { EVIDENCE_LIST, LORE_ENTRIES } from '@/data/evidence';
import { getChapterMeta } from '@/data/campaign';
import { EiffelTowerController } from '@/levels/eiffelTower/EiffelTowerController';
import { NotreDameController } from '@/levels/notreDame/NotreDameController';
import { NOTRE_DAME_LEVEL_DEFINITION } from '@/levels/notreDame/notreDameMapData';
import {
  AIRLINER_HIJACK_DURATION_SEC,
  C208_DUEL_DURATION_SEC,
  describeAirlinerOutcome,
  describeCryptArmoryStatus,
  describePlazaEntryRoute,
  formatAirlinerTimer,
  getCryptRelaysDestroyedCount,
  getHijackConsolesSeveredCount,
  isAirlinerSaved,
} from '@/levels/notreDame/notreDameRules';
import {
  buildAirlinerSavedDialogue,
  buildBridgeEscapeDialogue,
  buildCloisterGrateDialogue,
  buildContextualMitchCodec,
  buildCryptArmoryLockDialogue,
  buildDropCrateDialogue,
  buildEnsBannerDialogue,
  buildEuCordonDialogue,
  buildHoustonSkewerRescueDialogue,
  buildLockedChoirGateDialogue,
  buildMitchInFlightCatchupDialogue,
  buildNaveMedsDialogue,
  buildPartyBanterDialogue,
  buildPlazaArrivalDialogue,
  buildPostVercingetorixClimaxDialogue,
  buildRailCarbinePickupDialogue,
  buildRelayDestructionDialogue,
  buildShrineDialogue,
  buildVercingetorixConfrontationDialogue,
  type NotreDameDialogueCallbacks,
} from '@/data/dialogues/notreDameDialogues';
import {
  ACT1_FINALE_STAGES,
  buildAct1FinaleBeats,
  flattenAct1FinaleNodes,
  getAct1FinaleLoreText,
} from '@/data/dialogues/act1FinaleCinematicData';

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

function stubCallbacks(): NotreDameDialogueCallbacks {
  return {
    onUnlockCloister: vi.fn(),
    onLootDropCrate: vi.fn(),
    onInspectBanner: vi.fn(),
    onLootNaveMeds: vi.fn(),
    onUnlockCryptArmory: vi.fn(),
    onLootRailCarbine: vi.fn(),
    onDestroyRelay: vi.fn(),
    onStartVercingetorixFight: vi.fn(),
    onSeverHijackConsole: vi.fn(),
    onVercStandUpGlowing: vi.fn(),
    onC208PlasmaArrive: vi.fn(),
    onC208ExecuteVercingetorix: vi.fn(),
    onMitchPlaneExplode: vi.fn(),
    onBeginC208Duel: vi.fn(),
    onC208SkewerHouston: vi.fn(),
    onPliskinStimHouston: vi.fn(),
    onBeginHoustonDragEscape: vi.fn(),
    onFinishBridgeEscape: vi.fn(),
  };
}

function createNotreDameHostStub(state: CampaignState) {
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
  let turret: { alive: boolean; destroy: () => void } | null = null;
  const allies = new Map<string, PartyAlly>();
  const audioModes: string[] = [];
  const launchedCinematics: Array<{ cinematicId: string; nextLevelId?: string }> = [];
  const openedModals: Array<{ id: string; data?: unknown }> = [];
  const pursuitTunings: Array<{ id: string; speedScale: number; cooldownScale: number }> = [];

  const unsubAudio = eventBus.on('audio:mode', ({ mode }) => audioModes.push(mode));
  const unsubCin = eventBus.on('scene:launch-cinematic', (p) =>
    launchedCinematics.push({ cinematicId: p.cinematicId, nextLevelId: p.nextLevelId }),
  );
  const unsubModal = eventBus.on('modal:open', (p) => openedModals.push(p));

  const player = {
    x: 215,
    y: 700,
    dragging: false,
    setPosition: vi.fn((nx: number, ny: number) => {
      player.x = nx;
      player.y = ny;
    }),
    setDragMode: vi.fn((d: boolean) => {
      player.dragging = d;
    }),
    syncWeaponTexture: vi.fn(),
  };

  const makeMockObj = () => {
    const obj: Record<string, unknown> = {
      setDepth: () => obj,
      setScale: () => obj,
      setAlpha: () => obj,
      setStrokeStyle: () => obj,
      clear: () => obj,
      lineStyle: () => obj,
      lineBetween: () => obj,
      fillStyle: () => obj,
      fillCircle: () => obj,
      strokeCircle: () => obj,
      destroy: vi.fn(),
    };
    return obj;
  };

  const host: LevelHostContext = {
    scene: {
      events: { once: vi.fn(), on: vi.fn(), off: vi.fn() },
      add: {
        graphics: vi.fn(() => makeMockObj()),
        circle: vi.fn(() => makeMockObj()),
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
    transitionZone: vi.fn((zoneId: string, sx: number, sy: number) => {
      state.setCurrentLocation('act1_notre_dame', zoneId);
      player.x = sx;
      player.y = sy;
    }),
    rebuildZoneWallsAndProps: vi.fn(),
    spawnEnemy: (id: string, type: EnemyType, x: number, y: number) => {
      const spec = ENEMIES[type];
      const mockEnemy = {
        id,
        spec,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        x,
        y,
        alive: true,
        setPursuitTuning: (speedScale: number, cooldownScale = 1) => {
          pursuitTunings.push({ id, speedScale, cooldownScale });
        },
        applyDamage: (dmg: number) => {
          if (spec.type === 'c208_hunter') return false;
          mockEnemy.hp -= dmg;
          if (mockEnemy.hp <= 0) {
            mockEnemy.alive = false;
            return true;
          }
          return false;
        },
        destroy: vi.fn(),
      };
      const enemy = mockEnemy as unknown as Enemy;
      enemies.push(enemy);
      return enemy;
    },
    clearEnemies: () => {
      enemies = [];
    },
    getEnemies: () => enemies,
    setTurret: (t) => {
      turret = t as unknown as typeof turret;
    },
    getTurret: () => turret as unknown as ReturnType<LevelHostContext['getTurret']>,
    syncPartyAllies: (spawns: PartySpawnConfig[]) => {
      allies.clear();
      for (const s of spawns) {
        allies.set(s.id, {
          x: s.x,
          y: s.y,
          setPosition: vi.fn((nx: number, ny: number) => {
            const ally = allies.get(s.id) as unknown as { x: number; y: number } | undefined;
            if (ally) {
              ally.x = nx;
              ally.y = ny;
            }
          }),
          setRotation: vi.fn(),
          setKO: vi.fn(),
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
    getEnemies: () => enemies,
    audioModes,
    launchedCinematics,
    openedModals,
    pursuitTunings,
    cleanup: () => {
      unsubAudio();
      unsubCin();
      unsubModal();
    },
  };
}

describe('Episode 7: Notre Dame Finale (Act I Climax)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces verbatim examples/episode7_verc_talk.md, strict portraits (c208 & hades_anon), and anti-spoiler canon guards', () => {
    const state = new CampaignState();
    state.reset('act1_notre_dame');
    const cb = stubCallbacks();

    const vercNodes = buildVercingetorixConfrontationDialogue(cb);
    const postVercNodes = buildPostVercingetorixClimaxDialogue(cb);
    const skewerNodes = buildHoustonSkewerRescueDialogue(cb);
    const finaleBeats = buildAct1FinaleBeats(state);

    // 1) Pre-fight confrontation verbatim check (cross-checked against examples/episode7_verc_talk.md if present)
    const rootDir = path.resolve(__dirname, '..');
    const talksPath = path.join(rootDir, 'examples/episode7_verc_talk.md');
    expect(vercNodes).toHaveLength(33);
    if (fs.existsSync(talksPath)) {
      const scriptRaw = fs.readFileSync(talksPath, 'utf8');
      const preFightPart = scriptRaw.split('// after the fight')[0] ?? scriptRaw;
      const expectedPreLines = preFightPart
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('//'))
        .map((l) => l.replace(/^[A-Z]+:\s*/, '').trim());

      expect(vercNodes).toHaveLength(expectedPreLines.length);
      expectedPreLines.forEach((line, idx) => {
        expect(vercNodes[idx].text).toBe(`“${line}”`);
      });
    }

    // 2) Post-fight verbatim script & C208's chilling first spoken line ("I know.")
    const postVercText = extractText(postVercNodes);
    expect(postVercText).toContain("“*Cough* Ugh. You think... you think you've won here?”");
    expect(postVercText).toContain('Relying on the system that *they* control to stop them');
    expect(postVercText).toContain('He stands up, his eyes glowing with a bright, purple energy.');
    expect(postVercText).toContain('A stream of plasma abruptly builds in the middle of the chamber.');
    expect(postVercText).toContain('“And you... who are you? Answer me!”');
    expect(postVercText).toContain('She locks her blades between Vercingetorix’s neck in a cross shape. Decapitating him instantly.');
    expect(postVercText).toContain('“Listen. I know what this is. It’s Ol—”');
    expect(postVercText).toContain("“We don't have to fight.”");
    expect(postVercText).toContain('She eyes you up, as if you were a plaything...');

    const c208Spoken = postVercNodes.filter((n) => n.portrait === 'c208');
    expect(c208Spoken).toHaveLength(1);
    expect(c208Spoken[0].speaker).toBe('C208');
    expect(c208Spoken[0].text).toBe('“I know.”');
    expect(ENEMIES.c208_hunter.name).toBe('C208');

    // 3) Act I Finale Hades transmission uses strictly 'hades_anon' — NEVER unmasked 'hades'!
    const allFinaleNodes = finaleBeats.flatMap((b) => b.nodes);
    let hadesAnonCount = 0;
    walkNodes(allFinaleNodes, (node) => {
      if (node.portrait === 'hades_anon') hadesAnonCount++;
      expect(node.portrait as string).not.toBe('hades');
    });
    expect(hadesAnonCount).toBeGreaterThanOrEqual(8);

    const finaleCorpus = getAct1FinaleLoreText(state);
    expect(finaleCorpus).toContain('You watch as Notre Dame burns across the river.');
    expect(finaleCorpus).toContain("The chat window embedded in the virus inside of Skye's mind. Hades is online.");
    expect(finaleCorpus).toContain("“Nope. I am annoyed, though. Without him, that virus can never be finished. And in its unstable state, it'll burn your friend's mind unless we find a way to deploy it.”");
    expect(finaleCorpus).toContain('“Question is, renegade. What are you willing to do to stay alive?”');
    expect(finaleCorpus).toContain('“Come to Baystate City. You manage to find me? We have business.');
    expect(finaleCorpus).toContain("“But that's where NanoDigital's HQ is located... we're going to the home of the people hunting us?”");
    expect(finaleCorpus).toContain("“I don't trust this 'Hades'. Athena... Hades... funny, isn't it?”");
    expect(finaleCorpus).toContain('“Lucky for us, I know a guy who can get us across the Atlantic, no questions asked.”');
    expect(finaleCorpus).not.toContain('\\*');
    expect(finaleCorpus).not.toMatch(/cyberborg|netrunenr/i);

    // 4) Collect full Ep. 7 dialogue + cinematic + evidence + lore + manifest corpus
    const allEp7Nodes: DialogueNode[] = [
      ...buildPlazaArrivalDialogue(state),
      ...buildDropCrateDialogue(state, cb),
      ...buildEuCordonDialogue(),
      ...buildEnsBannerDialogue(cb),
      ...buildCloisterGrateDialogue(state, cb),
      ...buildShrineDialogue('toutatis'),
      ...buildShrineDialogue('dis_pater'),
      ...buildNaveMedsDialogue(state, cb),
      ...buildLockedChoirGateDialogue(state),
      ...buildMitchInFlightCatchupDialogue(),
      ...buildCryptArmoryLockDialogue(state, cb),
      ...buildRailCarbinePickupDialogue(state, cb),
      ...buildRelayDestructionDialogue('alpha', state, cb),
      ...buildRelayDestructionDialogue('beta', state, cb),
      ...vercNodes,
      ...buildAirlinerSavedDialogue(),
      ...postVercNodes,
      ...skewerNodes,
      ...buildBridgeEscapeDialogue(cb),
      ...(['marcus', 'skye', 'houston'] as const).map((id) =>
        buildPartyBanterDialogue(id, state),
      ).flat(),
      ...buildContextualMitchCodec(state, 'notre_dame_plaza', 'explore'),
      ...buildContextualMitchCodec(state, 'notre_dame_sanctuary', 'combat'),
    ];

    const mitchDeadState = new CampaignState();
    mitchDeadState.reset('act1_notre_dame');
    mitchDeadState.setFlag('notreDame.mitchLost', true);
    const deadCodec = buildContextualMitchCodec(
      mitchDeadState,
      'notre_dame_sanctuary',
      'explore',
    );
    expect(deadCodec[0].text).toContain('140.85 is dead');

    const ep7Evidence = EVIDENCE_LIST.filter((e) => e.levelId === 'act1_notre_dame');
    expect(ep7Evidence).toHaveLength(5);
    const ep7Meta = getChapterMeta('act1_notre_dame');
    expect(ep7Meta?.status).toBe('playable');

    const ep7LoreIds = new Set([
      'notre_dame_ruins_2083',
      'vercingetorix_prophet',
      'athena_shroud_servers',
      'c208_unmasked_assassin',
      'hades_extraction_pact',
    ]);
    const ep7Lore = LORE_ENTRIES.filter((l) => ep7LoreIds.has(l.id));
    expect(ep7Lore).toHaveLength(5);

    const corpus = [
      extractText(allEp7Nodes),
      finaleCorpus,
      ...ep7Evidence.map((e) => `${e.shortTitle} ${e.title} ${e.detail}`),
      ...ep7Lore.map((l) => `${l.title} ${l.summary}`),
      `${ep7Meta!.title} ${ep7Meta!.location} ${ep7Meta!.summary}`,
    ].join('\n');

    const forbidden: Array<[string, RegExp]> = [
      ['olympus', /\bolympus\b/i],
      ['high council', /\bhigh\s+council\b/i],
      ['black triangle', /\bblack\s+triangle\b/i],
      ['cai', /\bcai\b/i],
      ['mel', /\bmel\b/i],
      ['hercules', /\bhercules\b/i],
      ['cindy parker', /\bcindy\s+parker\b/i],
      ['carolina herrera', /\bcarolina\s+herrera\b/i],
      ['bay state city', /\bbay\s+state\s+city\b/i],
      ['athena 2.0', /athena\s*2\.0/i],
      ['giving plane a soul', /plane\s+a\s+soul|airliner\s+a\s+soul/i],
      ['princess', /\bprincess\b/i],
      ['kuroshita', /\bkuroshita\b/i],
    ];
    for (const [label, pattern] of forbidden) {
      expect(corpus, `Forbidden spoiler/canon token "${label}" leaked`).not.toMatch(pattern);
    }

    expect(corpus).toContain('It’s Ol—');
    expect(corpus).toContain('Baystate City');
    expect(corpus).toContain('END OF ACT I — PARIS');
    expect(corpus).toContain('NEXT: ACT II — BAYSTATE CITY');
  });

  it('validates all 4 Notre Dame zone maps, spawns, west reverse doorways, and Slot [6] M-88 Rail-Carbine', () => {
    expect(WEAPON_SLOT_ORDER).toContain('rail_carbine_m88');
    expect(WEAPONS.rail_carbine_m88.slot).toBe(6);
    expect(WEAPONS.rail_carbine_m88.damage).toBe(54);

    const zones = Object.values(NOTRE_DAME_LEVEL_DEFINITION.zones);
    expect(zones.map((z) => z.id)).toEqual([
      'notre_dame_plaza',
      'notre_dame_nave',
      'notre_dame_crypt',
      'notre_dame_sanctuary',
    ]);

    for (const z of zones) {
      for (const wall of z.walls) {
        expect(
          pointInRect(z.defaultSpawn.x, z.defaultSpawn.y, wall),
          `Spawn inside wall in ${z.id}`,
        ).toBe(false);
      }
    }

    // West reverse escape doorways exist for Sanctuary -> Nave -> Plaza
    expect(
      NOTRE_DAME_LEVEL_DEFINITION.zones.notre_dame_sanctuary.walls.some(
        (w) => w.id === 'sanctuary_west_choir_exit',
      ),
    ).toBe(true);
    expect(
      NOTRE_DAME_LEVEL_DEFINITION.zones.notre_dame_nave.walls.some(
        (w) => w.id === 'nave_west_portal',
      ),
    ).toBe(true);
  });

  it('plays full revamped Notre Dame Finale: Boss + Consoles -> Post-Verc Monologue -> 30s Unwinnable Duel -> Houston Skewer/Stim -> 3-Zone Half-Speed Drag Escape to Pont au Double -> Hades Finale', () => {
    // Verify Ep. 6 chains cleanly to Ep. 7
    const state = new CampaignState();
    state.reset('act1_eiffel_tower');
    state.unlockWeapon('rifle_fn_ral', 20);
    state.setFlag('grotto.techscannerLooted', true);
    state.setFlag('eiffel.dealTerms', 'kostika_guarantee');
    state.setFlag('eiffel.toldEnoraNanoDigital', true);
    const ep6Env = createNotreDameHostStub(state);
    const ep6Ctrl = new EiffelTowerController(ep6Env.host);
    expect(ep6Ctrl.getVictorySummary().nextLevelId).toBe('act1_notre_dame');
    ep6Env.cleanup();

    state.advanceToChapter('act1_notre_dame', 'notre_dame_plaza');
    const env = createNotreDameHostStub(state);
    const ctrl = new NotreDameController(env.host);

    // ---- ZONE 1: PARVIS PLAZA (Arrival + Route B Cloister Techscanner bypass) ----
    ctrl.onZoneEntered('notre_dame_plaza');
    ctrl.onLevelStart(false);
    while (env.dialogue.isOpen()) env.dialogue.advance();

    const stimsBefore = state.getStims();
    ctrl
      .getInteractables('notre_dame_plaza')
      .find((i) => i.id === 'plaza_cloister_lock')!
      .action();
    expect(env.dialogue.choose(0)).toBe(true);
    while (env.dialogue.isOpen()) env.dialogue.advance();
    expect(state.getStims()).toBe(stimsBefore + 1);

    ctrl
      .getInteractables('notre_dame_plaza')
      .find((i) => i.id === 'enter_nave_cloister')!
      .action();
    expect(describePlazaEntryRoute(state)).toContain('Techscanner');

    // ---- ZONE 2: GRAND NAVE (Multi-squad combat -> Mitch warm in-flight call) ----
    ctrl.onZoneEntered('notre_dame_nave');
    env.player.x = 450;
    ctrl.onUpdate(0.016, 'notre_dame_nave');
    for (const e of [...env.getEnemies()]) {
      e.applyDamage(9999, 0, 0);
      ctrl.onEnemyKilled(e);
    }
    expect(state.getFlag('notreDame.mitchCatchupDone')).toBe(true);
    while (env.dialogue.isOpen()) {
      const cur = env.dialogue.getCurrent();
      if (cur?.choices?.length) env.dialogue.choose(0);
      else env.dialogue.advance();
    }

    // ---- ZONE 3: OSSUARY CRYPT (2 Shroud Relays + Hidden M-88 Rail-Carbine [6]) ----
    ctrl
      .getInteractables('notre_dame_nave')
      .find((i) => i.id === 'descend_to_crypt')!
      .action();
    ctrl.onZoneEntered('notre_dame_crypt');

    ctrl
      .getInteractables('notre_dame_crypt')
      .find((i) => i.id === 'unlock_crypt_armory')!
      .action();
    env.dialogue.choose(0);
    while (env.dialogue.isOpen()) env.dialogue.advance();
    ctrl
      .getInteractables('notre_dame_crypt')
      .find((i) => i.id === 'loot_rail_carbine')!
      .action();
    while (env.dialogue.isOpen()) env.dialogue.advance();
    expect(state.hasWeapon('rail_carbine_m88')).toBe(true);
    expect(describeCryptArmoryStatus(state)).toContain('M-88 Rail-Carbine');

    ctrl
      .getInteractables('notre_dame_crypt')
      .find((i) => i.id === 'destroy_relay_alpha')!
      .action();
    while (env.dialogue.isOpen()) env.dialogue.advance();
    ctrl
      .getInteractables('notre_dame_crypt')
      .find((i) => i.id === 'destroy_relay_beta')!
      .action();
    while (env.dialogue.isOpen()) env.dialogue.advance();
    expect(getCryptRelaysDestroyedCount(state)).toBe(2);
    expect(state.getFlag('notreDame.choirGateOpen')).toBe(true);

    // ---- ZONE 4: HIGH ALTAR SANCTUARY (Confrontation -> Boss -> Consoles) ----
    ctrl.onZoneEntered('notre_dame_nave');
    ctrl
      .getInteractables('notre_dame_nave')
      .find((i) => i.id === 'enter_high_altar')!
      .action();
    ctrl.onZoneEntered('notre_dame_sanctuary');

    env.player.x = 380;
    ctrl.onUpdate(0.016, 'notre_dame_sanctuary');
    expect(env.dialogue.getCurrent()?.text).toBe('“Well. I was expecting this.”');
    while (env.dialogue.isOpen()) env.dialogue.advance();

    expect(state.getFlag('notreDame.bossActive')).toBe(true);
    expect(formatAirlinerTimer(AIRLINER_HIJACK_DURATION_SEC)).toBe('03:00');

    const boss = env.getEnemies().find((e) => e.spec.type === 'vercingetorix_boss')!;
    boss.hp = 10;
    ctrl.onUpdate(0.016, 'notre_dame_sanctuary');
    expect(boss.hp).toBeGreaterThan(10); // Shroud shield holds until both consoles severed!

    // Sever West & East Airliner Hijack Consoles mid-combat
    ctrl
      .getInteractables('notre_dame_sanctuary')
      .find((i) => i.id === 'hijack_console_west')!
      .action();
    expect(getHijackConsolesSeveredCount(state)).toBe(1);
    ctrl
      .getInteractables('notre_dame_sanctuary')
      .find((i) => i.id === 'hijack_console_east')!
      .action();
    expect(isAirlinerSaved(state)).toBe(true);
    expect(describeAirlinerOutcome(state)).toContain('Parliament Saved');

    // Advancing Pilot Radio -> Post-Vercingetorix Monologue -> Plasma C208 -> Decapitation -> Mitch Cutoff -> "I know." -> 30s Duel!
    while (env.dialogue.isOpen()) env.dialogue.advance();

    // ---- 30-SECOND UNWINNABLE BULLET-DEFLECTING DUEL ----
    expect(state.getFlag('notreDame.mitchLost')).toBe(true);
    expect(state.getFlag('notreDame.vercExecuted')).toBe(true);
    expect(state.getFlag('notreDame.c208DuelActive')).toBe(true);
    expect(env.audioModes).toContain('c208_pursuit');
    expect(ctrl.getObjectiveText()).toBe('SURVIVE C208 [00:30]');
    expect(ctrl.getBossBarSnapshot()?.name).toBe('C208');

    const duelHunter = env.getEnemies().find((e) => e.spec.type === 'c208_hunter')!;
    expect(duelHunter).toBeDefined();
    expect(duelHunter.applyDamage(999, 0, 0)).toBe(false);
    expect(duelHunter.alive).toBe(true);

    // Tick 30 seconds -> triggers Houston Skewer & Emergency Stimpack Cutscene!
    ctrl.onUpdate(C208_DUEL_DURATION_SEC, 'notre_dame_sanctuary');
    expect(state.getFlag('notreDame.c208DuelActive')).toBe(false);
    expect(env.dialogue.isOpen()).toBe(true);
    while (env.dialogue.isOpen()) env.dialogue.advance();

    // ---- 3-ZONE HALF-SPEED DRAG ESCAPE WITH INJURED HOUSTON ----
    expect(state.getPartyMember('houston').status).toBe('injured');
    expect(state.getFlag('notreDame.draggingHouston')).toBe(true);
    expect(ctrl.getBossBarSnapshot()?.name).toBe('C208');
    expect(env.player.dragging).toBe(true);
    // C208 chase speed (~130 px/s) is slightly faster than drag walk (117.5 px/s) but outrunnable via heave-dashes (~151 px/s)
    const dragTuning = env.pursuitTunings.find((t) => t.id.startsWith('c208_hunter_notre_dame_'));
    expect(dragTuning).toBeDefined();
    const chaseSpeed = ENEMIES.c208_hunter.speed * dragTuning!.speedScale;
    expect(chaseSpeed).toBeGreaterThan(117.5);
    expect(chaseSpeed).toBeLessThan(150);

    // Leg 1: Sanctuary -> drag west to Choir Gate (x <= 135) -> auto-transitions to Grand Nave!
    expect(ctrl.getObjectiveText()).toContain('GRAND NAVE');
    env.player.x = 120;
    env.player.y = 580;
    ctrl.onUpdate(0.016, 'notre_dame_sanctuary');
    expect(state.getCurrentZoneId()).toBe('notre_dame_nave');

    // Leg 2: Grand Nave -> enters with drag mode active & checkpoint restart safe!
    ctrl.onZoneEntered('notre_dame_nave');
    expect(env.player.dragging).toBe(true);
    expect(ctrl.getObjectiveText()).toContain('OUT OF NOTRE DAME');
    // Test checkpoint restart mid-drag in Nave preserves draggingHouston cleanly!
    ctrl.onRestartEncounter();
    expect(state.getFlag('notreDame.draggingHouston')).toBe(true);
    expect(env.player.dragging).toBe(true);

    // Drag west to Nave Grand Portal (x <= 135) -> auto-transitions to Parvis Plaza!
    env.player.x = 120;
    env.player.y = 750;
    ctrl.onUpdate(0.016, 'notre_dame_nave');
    expect(state.getCurrentZoneId()).toBe('notre_dame_plaza');

    // Leg 3: Parvis Plaza -> drag west all the way to Pont au Double bridge (x <= 460)!
    ctrl.onZoneEntered('notre_dame_plaza');
    expect(env.player.dragging).toBe(true);
    expect(ctrl.getObjectiveText()).toContain('PONT AU DOUBLE');
    env.player.x = 410;
    env.player.y = 700;
    ctrl.onUpdate(0.016, 'notre_dame_plaza');

    // Drag mode clears cleanly & bridge escape dialogue launches ep7_act1_finale!
    expect(state.getFlag('notreDame.draggingHouston')).toBe(false);
    expect(env.player.dragging).toBe(false);
    expect(env.dialogue.isOpen()).toBe(true);
    while (env.dialogue.isOpen()) env.dialogue.advance();

    expect(env.launchedCinematics).toContainEqual({
      cinematicId: 'ep7_act1_finale',
      nextLevelId: 'act1_notre_dame',
    });

    // Walk all 3 stages of ep7_act1_finale cleanly!
    const finaleStages: string[] = [];
    const onFinaleDone = vi.fn();
    const finaleDlg = new DialogueSystem(state);
    finaleDlg.enqueue(
      flattenAct1FinaleNodes(buildAct1FinaleBeats(state), {
        onStageChange: (b) => finaleStages.push(b.stage),
        onComplete: onFinaleDone,
      }),
    );
    while (finaleDlg.isOpen()) {
      const cur = finaleDlg.getCurrent();
      if (cur?.choices?.length) finaleDlg.choose(0);
      else finaleDlg.advance();
    }
    expect(finaleStages).toEqual([...ACT1_FINALE_STAGES]);
    expect(onFinaleDone).toHaveBeenCalledTimes(1);

    ctrl.onLevelStart(true);
    expect(env.openedModals.some((m) => m.id === 'victory')).toBe(true);

    env.cleanup();
  });
});
