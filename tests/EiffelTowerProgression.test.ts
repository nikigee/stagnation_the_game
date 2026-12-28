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
import { LaPittController } from '@/levels/laPitt/LaPittController';
import { EiffelTowerController } from '@/levels/eiffelTower/EiffelTowerController';
import { EIFFEL_LEVEL_DEFINITION } from '@/levels/eiffelTower/eiffelMapData';
import {
  EIFFEL_ROUNDTABLE_TOPICS,
  ENORA_ADVANCE_CREDITS,
  ENORA_ADVANCE_STIMS,
  ENORA_KOSTIKA_STIMS,
  describeC208Theory,
  describeEnoraDealTerms,
  describeHoustonEiffelTrust,
  describeNanoDigitalDisclosure,
  getDiscussedTopicCount,
} from '@/levels/eiffelTower/eiffelRules';
import {
  buildEiffelAct1EnoraDialogue,
  buildEiffelAct3MitchDepartureDialogue,
  buildEiffelCodecHint,
  buildEiffelRoundtableHubDialogue,
  buildEiffelRoundtableIntroDialogue,
  buildRoundtableTopicDialogue,
  type EiffelDialogueCallbacks,
} from '@/data/dialogues/eiffelTowerDialogues';
import { buildPlazaArrivalDialogue } from '@/data/dialogues/notreDameDialogues';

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

function stubCallbacks(): EiffelDialogueCallbacks {
  return {
    onShowKostikaTablet: vi.fn(),
    onHideKostikaTablet: vi.fn(),
    onLogForeignLegionBounty: vi.fn(),
    onChooseNanoDigitalDisclosure: vi.fn(),
    onChooseDealTerms: vi.fn(),
    onEnoraDepart: vi.fn(),
    onHoustonStepAway: vi.fn(),
    onHoustonReturn: vi.fn(),
    onSelectRoundtableTopic: vi.fn(),
    onSetHoustonTrust: vi.fn(),
    onReturnToRoundtableHub: vi.fn(),
    onStartMitchDepartureCall: vi.fn(),
    onCompleteEpisode: vi.fn(),
  };
}

function createEiffelHostStub(state: CampaignState) {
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
    x: 245,
    y: 420,
    setPosition: vi.fn((nx: number, ny: number) => {
      player.x = nx;
      player.y = ny;
    }),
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
      strokeRect: () => obj,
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

describe('Episode 6: ForeignLegion — Eiffel Tower (Visual Novel & Conspiracy Roundtable)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces strict canon, anti-spoiler, and required Eiffel Tower screenplay beats', () => {
    const state = new CampaignState();
    state.reset('act1_eiffel_tower');
    const cb = stubCallbacks();

    const allNodes: DialogueNode[] = [
      ...buildEiffelAct1EnoraDialogue(cb),
      ...buildEiffelRoundtableIntroDialogue(cb),
      ...buildEiffelRoundtableHubDialogue(state, cb),
      ...EIFFEL_ROUNDTABLE_TOPICS.flatMap((t) => buildRoundtableTopicDialogue(t, state, cb)),
      ...buildEiffelAct3MitchDepartureDialogue(cb),
      ...buildEiffelCodecHint(state),
    ];

    const dialogueText = extractText(allNodes);
    const ep6Evidence = EVIDENCE_LIST.filter((e) => e.levelId === 'act1_eiffel_tower');
    const ep6LoreIds = new Set([
      'vp_enora_foreignlegion',
      'peacetime_pmc_economy',
      'verge_shadow_interest',
      'damian_server_commissioner',
    ]);
    const ep6Lore = LORE_ENTRIES.filter((l) => ep6LoreIds.has(l.id));
    const ep6Meta = getChapterMeta('act1_eiffel_tower');

    expect(ep6Meta).toBeDefined();
    expect(ep6Meta!.status).toBe('playable');
    expect(ep6Evidence).toHaveLength(4);
    expect(ep6Lore).toHaveLength(4);

    const corpus = [
      dialogueText,
      ...ep6Evidence.map((e) => `${e.shortTitle} ${e.title} ${e.detail}`),
      ...ep6Lore.map((l) => `${l.title} ${l.summary}`),
      `${ep6Meta!.title} ${ep6Meta!.location} ${ep6Meta!.summary}`,
    ].join('\n');

    // Zero Act II/III spoilers or deprecated canon terms
    const forbidden: Array<[string, RegExp]> = [
      ['hercules', /\bhercules\b/i],
      ['cindy parker', /\bcindy\s+parker\b/i],
      ['carolina herrera', /\bcarolina\s+herrera\b/i],
      ['bay state city', /\bbay\s+state\s+city\b/i],
      ['fake human', /\bfake\s+humans?\b/i],
      ['olympus', /\bolympus\b/i],
      ['high council', /\bhigh\s+council\b/i],
      ['black triangle', /\bblack\s+triangle\b/i],
      ['cai', /\bcai\b/i],
      ['athena 2.0', /athena\s*2\.0/i],
      ['kuroshita', /\bkuroshita\b/i],
      ['blown up plane spoiler', /plane.*blown up|shoot down mitch/i],
    ];
    for (const [label, pattern] of forbidden) {
      expect(corpus, `Forbidden spoiler/canon token "${label}" leaked`).not.toMatch(pattern);
    }

    // No 4th-wall "Episode 7" inside dialogue speech
    expect(dialogueText).not.toMatch(/\bepisode\s+7\b/i);

    // Verify rewritten Episode 6 screenplay signature beats
    expect(dialogueText).toContain('Your loss, kid.');
    expect(dialogueText).toContain('Is this... real seafood?');
    expect(dialogueText).toContain('Does that surprise you?');
    expect(dialogueText).toContain('soldiers of peace time');
    expect(dialogueText).toContain('pick up some augs');
    expect(dialogueText).toContain('supply and the demand');
    expect(dialogueText).toContain('no smoking');
    expect(dialogueText).toContain('Murder is illegal, you know.');
    expect(dialogueText).toContain('NanoDigital');
    expect(dialogueText).toContain('PROJECT: Athena');
    expect(dialogueText).toContain('Verge');
    expect(dialogueText).toContain('A deal with the devil is no deal at all.');
    expect(dialogueText).toContain('farm terror cells like livestock');
    expect(dialogueText).toContain('C208');
    expect(dialogueText).toContain('2 be C’een');
    expect(dialogueText).toContain('newfound NanoDigital link');
    expect(dialogueText).toContain('Charles de Gaulle');
    expect(dialogueText).toContain('DA’s office');
    expect(dialogueText).toContain('Safe flight, man.');
    expect(dialogueText).toContain('Notre Dame');
  });

  it('plays the complete pure visual-novel flow with zero combat, awarding Mercenary Advance and logging all 4 clues', () => {
    // Verify Ep. 5 chains into Ep. 6 and carries over FN-RAL + Subdermal Armor + Credits
    const state = new CampaignState();
    state.reset('act1_la_pitt');
    state.unlockWeapon('rifle_fn_ral', 35);
    state.getPlayer().maxHp = 135;
    state.setFlag('oxxo.houstonTrust', 'suspicious');
    const ep5Env = createEiffelHostStub(state);
    const ep5Ctrl = new LaPittController(ep5Env.host);
    const ep5Summary = ep5Ctrl.getVictorySummary();
    expect(ep5Summary.nextLevelId).toBe('act1_eiffel_tower');
    expect(ep5Summary.nextLevelLabel).toContain('EIFFEL TOWER');
    ep5Env.cleanup();

    state.advanceToChapter('act1_eiffel_tower', 'eiffel_restaurant');
    expect(state.hasWeapon('rifle_fn_ral')).toBe(true);
    expect(state.getPlayer().maxHp).toBe(135);
    expect(state.getPartyMember('kostika').status).toBe('absent');

    const startCredits = state.getCredits();
    const startStims = state.getStims();

    const env = createEiffelHostStub(state);
    const ctrl = new EiffelTowerController(env.host);
    ctrl.onZoneEntered('eiffel_restaurant');
    ctrl.onLevelStart(false);

    // Weapons disabled in pure VN episode
    expect(ctrl.onPlayerFire('eiffel_restaurant')).toBe(true);
    expect(env.dialogue.isOpen()).toBe(true);

    // Step through Act I: ask optional "You're a soldier?" (choice 0) -> "More work" (choice 0)
    // -> disclose NanoDigital (choice 0) -> haggle Mercenary Advance (choice 0)
    let guard = 0;
    while (env.dialogue.isOpen() && !state.getFlag('eiffel.enoraDeparted') && guard < 110) {
      const cur = env.dialogue.getCurrent();
      if (cur?.choices?.length) {
        env.dialogue.choose(0);
      } else {
        env.dialogue.advance();
      }
      guard++;
    }

    expect(state.getFlag('eiffel.toldEnoraNanoDigital')).toBe(true);
    expect(state.getFlag('eiffel.dealTerms')).toBe('mercenary_advance');
    expect(state.getCredits()).toBe(startCredits + ENORA_ADVANCE_CREDITS);
    expect(state.getStims()).toBe(startStims + ENORA_ADVANCE_STIMS);
    expect(state.getFlag('eiffel.enoraDeparted')).toBe(true);
    expect(env.allies.has('npc_enora')).toBe(false);
    expect(env.allies.has('npc_rayner')).toBe(false);
    expect(env.audioModes).toContain('conspiracy_debrief');

    // Step through Roundtable Intro (Houston steps away to corner) to reach the 4-topic Hub
    guard = 0;
    while (env.dialogue.isOpen() && !(env.dialogue.getCurrent()?.choices?.length) && guard < 40) {
      env.dialogue.advance();
      guard++;
    }
    expect(state.getFlag('eiffel.houstonAway')).toBe(true);

    // Explore ALL 4 conspiracy roundtable threads!
    for (let topicIdx = 0; topicIdx < 4; topicIdx++) {
      expect(env.dialogue.getCurrent()?.freq).toContain('CONSPIRACY ROUNDTABLE');
      env.dialogue.choose(topicIdx);
      let inner = 0;
      while (env.dialogue.isOpen() && inner < 40) {
        const cur = env.dialogue.getCurrent();
        if (cur?.freq?.includes('CONSPIRACY ROUNDTABLE')) break;
        if (cur?.choices?.length) {
          env.dialogue.choose(0);
        } else {
          env.dialogue.advance();
        }
        inner++;
      }
    }

    expect(getDiscussedTopicCount(state)).toBe(4);
    expect(state.getFlag('eiffel.trustHouston')).toBe(true);
    expect(describeNanoDigitalDisclosure(state)).toContain('Disclosed');
    expect(describeEnoraDealTerms(state)).toContain(`$${ENORA_ADVANCE_CREDITS}`);
    expect(describeHoustonEiffelTrust(state)).toContain('Trusted Houston');
    expect(describeC208Theory(state)).toContain('C208');

    // Select choice 4 -> Act III Houston returns pale & Mitch's red-eye flight!
    env.dialogue.choose(4);
    expect(state.getFlag('eiffel.houstonAway')).toBe(false);
    guard = 0;
    while (env.dialogue.isOpen() && guard < 45) {
      const cur = env.dialogue.getCurrent();
      if (cur?.choices?.length) {
        env.dialogue.choose(0);
      } else {
        env.dialogue.advance();
      }
      guard++;
    }

    expect(state.getFlag('eiffel.completed')).toBe(true);
    expect(state.isLevelCompleted('act1_eiffel_tower')).toBe(true);
    expect(state.getEvidenceCount('act1_eiffel_tower')).toBe(4);
    expect(env.openedModals.some((m) => m.id === 'victory')).toBe(true);
    expect(env.spawnEnemySpy).not.toHaveBeenCalled();

    env.cleanup();
  });

  it('supports withholding NanoDigital, Kostika Guarantee, Option C No Deal (Ep. 7 reaction), and save-resume', () => {
    const state = new CampaignState();
    state.reset('act1_eiffel_tower');
    const startCredits = state.getCredits();
    const startStims = state.getStims();

    const env = createEiffelHostStub(state);
    const ctrl = new EiffelTowerController(env.host);
    ctrl.onZoneEntered('eiffel_restaurant');
    ctrl.onLevelStart(false);

    // Choose recruitment option 1 ("More work"), Choice 1 Option 1 (Withhold), Choice 2 Option 1 (Kostika Guarantee)
    let guard = 0;
    while (env.dialogue.isOpen() && !state.getFlag('eiffel.enoraDeparted') && guard < 100) {
      const cur = env.dialogue.getCurrent();
      if (cur?.choices?.length) {
        env.dialogue.choose(1);
      } else {
        env.dialogue.advance();
      }
      guard++;
    }

    expect(state.getFlag('eiffel.toldEnoraNanoDigital')).toBe(false);
    expect(state.getFlag('eiffel.dealTerms')).toBe('kostika_guarantee');
    expect(state.getCredits()).toBe(startCredits);
    expect(state.getStims()).toBe(startStims + ENORA_KOSTIKA_STIMS);
    expect(state.getPartyMember('kostika').note).toContain('release order signed');

    // Simulate reload mid-roundtable -> resumes cleanly at roundtable hub!
    env.dialogue.clear();
    ctrl.onLevelStart(true);
    expect(env.dialogue.isOpen()).toBe(true);
    expect(env.dialogue.getCurrent()?.freq).toContain('CONSPIRACY ROUNDTABLE');
    env.cleanup();

    // Verify Option C ("NOTHING" / 'no_deal') awards $0 & 0 stims and flows into Ep. 7 Rayner banter!
    const stateNoDeal = new CampaignState();
    stateNoDeal.reset('act1_eiffel_tower');
    const c0 = stateNoDeal.getCredits();
    const s0 = stateNoDeal.getStims();
    const envC = createEiffelHostStub(stateNoDeal);
    const ctrlC = new EiffelTowerController(envC.host);
    ctrlC.onZoneEntered('eiffel_restaurant');
    ctrlC.onLevelStart(false);

    guard = 0;
    while (envC.dialogue.isOpen() && !stateNoDeal.getFlag('eiffel.enoraDeparted') && guard < 80) {
      const cur = envC.dialogue.getCurrent();
      if (cur?.choices?.length) {
        // Pick last option on every choice: Refuse -> Withhold -> Option C [NOTHING]
        envC.dialogue.choose(cur.choices.length - 1);
      } else {
        envC.dialogue.advance();
      }
      guard++;
    }

    expect(stateNoDeal.getFlag('eiffel.dealTerms')).toBe('no_deal');
    expect(stateNoDeal.getCredits()).toBe(c0);
    expect(stateNoDeal.getStims()).toBe(s0);
    expect(describeEnoraDealTerms(stateNoDeal)).toContain('Deal With the Devil');
    const ep7ArrivalText = extractText(buildPlazaArrivalDialogue(stateNoDeal));
    expect(ep7ArrivalText).toContain('honourable fool');
    envC.cleanup();
  });

  it('validates eiffel_restaurant map geometry & panoramic observation glass', () => {
    const zone = EIFFEL_LEVEL_DEFINITION.zones.eiffel_restaurant;
    expect(zone.width).toBe(1320);
    expect(zone.height).toBe(840);
    for (const wall of zone.walls) {
      expect(pointInRect(zone.defaultSpawn.x, zone.defaultSpawn.y, wall)).toBe(false);
    }
    const glass = zone.walls.find((w) => w.id === 'eiffel_panoramic_glass');
    expect(glass).toBeDefined();
    expect(glass!.kind).toBe('glass');
    expect(glass!.blocksSight).toBe(false);
  });
});
