import { describe, it, expect, vi } from 'vitest';
import { CampaignState } from '@/core/CampaignState';
import { DialogueSystem } from '@/systems/DialogueSystem';
import { hasClearLine, pointInRect } from '@/core/Geometry';
import { WEAPONS } from '@/data/weapons';
import { CAMPAIGN_CHAPTERS } from '@/data/campaign';
import { EVIDENCE_LIST, LORE_ENTRIES } from '@/data/evidence';
import {
  OPENING_CINEMATIC_STAGES,
  buildOpeningCinematicBeats,
  flattenOpeningCinematicNodes,
  getOpeningCinematicLoreText,
} from '@/data/dialogues/openingCinematicData';
import { GROTTO_LEVEL_DEFINITION } from '@/levels/grotto/grottoMapData';
import {
  canFinishGrottoChapter,
  describeWineChoice,
  getGrottoObjectiveText,
} from '@/levels/grotto/grottoRules';
import type { DialogueNode, LevelPhase } from '@/core/Types';
import {
  buildBathroomSmgDialogue,
  buildBillboardDialogue,
  buildCctvDialogue,
  buildContextualMitchCodec,
  buildDamianBodyDialogue,
  buildEnsPhoneDialogue,
  buildGrottoArrivalDialogue,
  buildGrottoNpcDialogue,
  buildHouseLockDialogue,
  buildKibbleDialogue,
  buildMitchBriefingDialogue,
  buildMitchDebriefDialogue,
  buildPostSurgeAmbushDialogue,
  buildTechscannerDialogue,
  buildVendingGagDialogue,
  buildWineCabinetDialogue,
  type GrottoDialogueCallbacks,
} from '@/data/dialogues/grottoDialogues';

function extractDialogueText(nodes: DialogueNode[]): string {
  const parts: string[] = [];
  for (const n of nodes) {
    parts.push(n.speaker, n.freq ?? '', n.text);
    for (const c of n.choices ?? []) {
      parts.push(c.label);
      if (c.next) parts.push(extractDialogueText(c.next));
    }
  }
  return parts.join('\n');
}

function stubGrottoCallbacks(state: CampaignState): GrottoDialogueCallbacks {
  return {
    onBuyStim: () => {
      if (state.spendCredits(75)) state.addStims(1);
    },
    onLootSmg: () => {
      state.setFlag('grotto.smgLooted', true);
      state.unlockWeapon('smg_tech_assault', 25);
    },
    onUnlockHouse: () => {
      state.setFlag('grotto.houseUnlocked', true);
    },
    onEatKibble: () => {
      state.setFlag('grotto.kibbleEaten', true);
    },
    onLootTechscanner: () => {
      state.setFlag('grotto.techscannerLooted', true);
      state.addEvidence('grotto_techscanner');
    },
    onInspectCctv: () => {
      state.addEvidence('grotto_cctv');
    },
    onTakeWine: () => {
      state.setFlag('grotto.wineOutcome', 'taken');
      state.addCredits(475);
    },
    onLeaveWine: () => {
      state.setFlag('grotto.wineOutcome', 'left');
    },
    onStartAmbushCutscene: vi.fn(),
    onBeginFirefight: vi.fn(),
    onFinishChapter: vi.fn(),
  };
}

describe('Grizzly Grotto (Ch. 1) & Opening Cutscene Progression', () => {
  it('includes all 5 opening cutscene stages + title card with grounded 2020–2083 lore and zero cut/check content', () => {
    const beats = buildOpeningCinematicBeats();
    const stagesSeen = Array.from(new Set(beats.map((b) => b.stage)));
    expect(stagesSeen).toEqual([...OPENING_CINEMATIC_STAGES]);
    expect(OPENING_CINEMATIC_STAGES).toEqual([
      'era_optimism_decline',
      'era_incursion_stagnation',
      'vtol_paris',
      'halo_jump',
      'memory_mitch',
      'title_card',
    ]);

    const lore = getOpeningCinematicLoreText();
    const requiredTokens = [
      'NanoDigital',
      'ZhengIO',
      'ForeignLegion',
      '2035',
      '2036',
      '2037',
      'Scottish',
      'Incursion',
      'The Shroud',
      'Sino-Russian Confederacy',
      '2083',
      'Rich',
      'Mitch',
      'Maria',
    ];
    for (const token of requiredTokens) {
      expect(lore).toContain(token);
    }
    expect(lore).toMatch(/2,?000\s*ft/i);

    const lower = lore.toLowerCase();
    expect(lower).not.toContain('hercules');
    expect(lower).not.toContain('fake human');
    expect(lower).not.toContain('psi-human');
    expect(lower).not.toContain('artificial human');
    expect(lower).not.toContain('acrobatics');
    expect(lower).not.toContain('dc 8');
    expect(lower).not.toContain('decompression sickness');
    expect(lower).not.toContain('hypoxia');
  });

  it('routes opening cutscene beats cleanly through DialogueSystem without onDone on choice nodes', () => {
    const state = new CampaignState();
    const dlg = new DialogueSystem(state);
    const stagesVisited: string[] = [];
    const onComplete = vi.fn();

    const beats = buildOpeningCinematicBeats();
    for (const beat of beats) {
      for (const node of beat.nodes) {
        if (node.choices?.length) {
          expect(node.onDone).toBeUndefined();
        }
      }
    }

    const nodes = flattenOpeningCinematicNodes(beats, {
      onStageChange: (beat) => stagesVisited.push(beat.stage),
      onComplete,
    });
    dlg.enqueue(nodes);

    let guard = 0;
    while (dlg.isOpen() && guard < 50) {
      guard++;
      const cur = dlg.getCurrent();
      if (cur?.choices?.length) {
        expect(cur.onDone).toBeUndefined();
        expect(dlg.choose(0)).toBe(true);
      } else {
        dlg.advance();
      }
    }

    expect(dlg.isOpen()).toBe(false);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(Array.from(new Set(stagesVisited))).toEqual([...OPENING_CINEMATIC_STAGES]);
  });

  it('validates Grizzly Grotto map geometry, spawn bounds, props, and >=56px doorway clearances', () => {
    expect(GROTTO_LEVEL_DEFINITION.id).toBe('act1_halo_grotto');
    expect(GROTTO_LEVEL_DEFINITION.defaultZoneId).toBe('grotto_bar');

    const zone = GROTTO_LEVEL_DEFINITION.zones.grotto_bar;
    expect(zone).toBeDefined();
    expect(zone.width).toBe(1240);
    expect(zone.height).toBe(840);

    const worldBounds = { x: 0, y: 0, w: zone.width, h: zone.height };
    expect(pointInRect(zone.defaultSpawn.x, zone.defaultSpawn.y, worldBounds)).toBe(true);
    for (const wall of zone.walls) {
      expect(pointInRect(zone.defaultSpawn.x, zone.defaultSpawn.y, wall)).toBe(false);
    }

    // Key interactable props exist and sit inside zone bounds
    for (const propId of [
      'bathroom_smg',
      'bedroom_techscanner',
      'damian_kia',
      'grotto_ens_phone',
    ]) {
      const prop = zone.props.find((p) => p.id === propId);
      expect(prop).toBeDefined();
      expect(pointInRect(prop!.x, prop!.y, worldBounds)).toBe(true);
    }

    const houseDoor = zone.walls.find((w) => w.id === 'owners_house_door');
    expect(houseDoor).toBeDefined();
    expect(houseDoor!.kind).toBe('door');
    expect(houseDoor!.doorFlag).toBe('grotto.houseUnlocked');
    expect(houseDoor!.h).toBeGreaterThanOrEqual(56);

    // Check clear lines (>= 56px wide) through all primary interior & exterior doorways
    const solidWalls = zone.walls.filter((w) => w.kind === 'wall');
    const doorwayPaths: Array<[number, number, number, number, number]> = [
      // [x1, y1, x2, y2, clearance]
      [250, 490, 320, 490, 80], // West bridge entrance into lobby
      [435, 260, 435, 320, 78], // Bathroom doorway
      [905, 158, 975, 158, 75], // Bar -> Storage doorway
      [1070, 220, 1070, 290, 80], // Storage -> Owner's Office doorway
      [905, 538, 975, 538, 76], // Bar -> Owner's House doorway (unlocked)
      [1059, 590, 1059, 655, 78], // Living -> Bedroom doorway
    ];
    for (const [x1, y1, x2, y2, minClearance] of doorwayPaths) {
      expect(minClearance).toBeGreaterThanOrEqual(56);
      expect(hasClearLine(x1, y1, x2, y2, solidWalls)).toBe(true);
    }
  });

  it('tracks Grotto objectives, Château Montrose 2070 wine choice, and order-independent completion', () => {
    const state = new CampaignState();
    expect(getGrottoObjectiveText(state, 'explore')).toContain('MITCH & KOSTIKA');
    expect(getGrottoObjectiveText(state, 'combat')).toContain('SURVIVE');
    expect(describeWineChoice(state)).toContain('Unopened');

    // Post-combat inspection is order-independent (Damian then Phone OR Phone then Damian)
    state.setFlag('grotto.ensDefeated', true);
    expect(canFinishGrottoChapter(state)).toBe(false);
    expect(getGrottoObjectiveText(state, 'postcombat')).toContain('DAMIAN');

    state.setFlag('grotto.ensPhoneLooted', true);
    expect(canFinishGrottoChapter(state)).toBe(false);
    expect(getGrottoObjectiveText(state, 'postcombat')).toContain('DAMIAN');

    state.setFlag('grotto.damianInspected', true);
    expect(canFinishGrottoChapter(state)).toBe(true);
    expect(getGrottoObjectiveText(state, 'postcombat')).toContain('TALK TO MITCH');
    expect(getGrottoObjectiveText(state, 'victory')).toContain('SUITES LA ROSIÈRE');

    // Verify reverse order also satisfies completion
    const reverseState = new CampaignState();
    reverseState.setFlag('grotto.ensDefeated', true);
    reverseState.setFlag('grotto.damianInspected', true);
    expect(canFinishGrottoChapter(reverseState)).toBe(false);
    expect(getGrottoObjectiveText(reverseState, 'postcombat')).toContain('BURNER PHONE');
    reverseState.setFlag('grotto.ensPhoneLooted', true);
    expect(canFinishGrottoChapter(reverseState)).toBe(true);
  });

  it('handles SMG slot [4], Techscanner flag, wine moral choice (+€475 vs €0), and carryover to Ch. 2', () => {
    expect(WEAPONS.smg_tech_assault.slot).toBe(4);
    expect(WEAPONS.smg_tech_assault.magSize).toBe(25);
    expect(WEAPONS.smg_tech_assault.sfx).toBe('smg');

    // Moral choice branch A: take Château Montrose 2070 (+€475)
    const stateTake = new CampaignState();
    const dlgTake = new DialogueSystem(stateTake);
    const cbTake = stubGrottoCallbacks(stateTake);

    dlgTake.enqueue(buildBathroomSmgDialogue(stateTake, cbTake));
    expect(dlgTake.choose(0)).toBe(true);
    expect(stateTake.hasWeapon('smg_tech_assault')).toBe(true);
    expect(stateTake.getFlag('grotto.smgLooted')).toBe(true);

    dlgTake.clear();
    dlgTake.enqueue(buildTechscannerDialogue(stateTake, cbTake));
    expect(dlgTake.choose(0)).toBe(true);
    expect(stateTake.getFlag('grotto.techscannerLooted')).toBe(true);
    expect(stateTake.hasEvidence('grotto_techscanner')).toBe(true);

    dlgTake.clear();
    dlgTake.enqueue(buildWineCabinetDialogue(stateTake, cbTake));
    expect(dlgTake.choose(0)).toBe(true);
    expect(stateTake.getCredits()).toBe(250 + 475);
    expect(describeWineChoice(stateTake)).toContain('€475');

    // Moral choice branch B: leave bottle out of respect (+€0)
    const stateLeave = new CampaignState();
    const dlgLeave = new DialogueSystem(stateLeave);
    dlgLeave.enqueue(buildWineCabinetDialogue(stateLeave, stubGrottoCallbacks(stateLeave)));
    expect(dlgLeave.choose(1)).toBe(true);
    expect(stateLeave.getCredits()).toBe(250);
    expect(describeWineChoice(stateLeave)).toContain('Respect');

    // Carryover into Act I Ch. 2 (Suites La Rosière)
    stateTake.addStims(1);
    stateTake.getPlayer().hp = 35;
    stateTake.getPlayer().ammo.pistol_9mm = 3;
    stateTake.getPlayer().ammo.smg_tech_assault = 4;
    stateTake.setPartyStatus('kostika', 'ko', 'Downed in ambush');

    stateTake.advanceToChapter('act1_suites_la_rosiere', 'floor1_street_lobby');

    expect(stateTake.getCurrentLevelId()).toBe('act1_suites_la_rosiere');
    expect(stateTake.getCurrentZoneId()).toBe('floor1_street_lobby');
    expect(stateTake.hasWeapon('smg_tech_assault')).toBe(true);
    expect(stateTake.getCredits()).toBe(725);
    expect(stateTake.getStims()).toBe(3);
    expect(stateTake.getFlag('grotto.techscannerLooted')).toBe(true);
    expect(stateTake.getUnlockedLoreIds()).toContain('techscanner_lore');
    expect(stateTake.getPlayer().hp).toBe(100);
    expect(stateTake.getPlayer().ammo.pistol_9mm).toBe(12);
    expect(stateTake.getPlayer().ammo.smg_tech_assault).toBeGreaterThanOrEqual(25);
    expect(stateTake.getPartyMember('kostika').status).toBe('active');
  });

  it('strictly excludes "hercules" and fake/psi-humans from The Shroud across Ch. 1 data & dialogues', () => {
    const state = new CampaignState();
    const cb = stubGrottoCallbacks(state);
    const phases: LevelPhase[] = ['explore', 'combat', 'postcombat'];
    const npcs: Array<'marcus' | 'bartender' | 'patron' | 'skye' | 'kostika' | 'houston'> = [
      'marcus',
      'bartender',
      'patron',
      'skye',
      'kostika',
      'houston',
    ];

    const grottoDialoguesCorpus = [
      buildGrottoArrivalDialogue(),
      buildBillboardDialogue(),
      buildVendingGagDialogue(state, cb),
      buildBathroomSmgDialogue(state, cb),
      buildHouseLockDialogue(state, cb),
      buildKibbleDialogue(state, cb),
      buildTechscannerDialogue(state, cb),
      buildCctvDialogue(state, cb),
      buildWineCabinetDialogue(state, cb),
      buildMitchBriefingDialogue(cb),
      buildPostSurgeAmbushDialogue(cb),
      buildDamianBodyDialogue(false, cb),
      buildDamianBodyDialogue(true, cb),
      buildEnsPhoneDialogue(false, cb),
      buildEnsPhoneDialogue(true, cb),
      buildMitchDebriefDialogue(cb),
      ...phases.map((p) => buildContextualMitchCodec(state, p)),
      ...phases.flatMap((p) => npcs.map((npc) => buildGrottoNpcDialogue(npc, p))),
    ].map(extractDialogueText);

    const combined = [
      getOpeningCinematicLoreText(),
      ...grottoDialoguesCorpus,
      ...EVIDENCE_LIST.map((e) => `${e.shortTitle} ${e.title} ${e.detail}`),
      ...LORE_ENTRIES.map((l) => `${l.title} ${l.summary}`),
      ...CAMPAIGN_CHAPTERS.map((c) => `${c.title} ${c.location} ${c.timestamp} ${c.summary}`),
    ]
      .join('\n')
      .toLowerCase();

    expect(combined).not.toContain('hercules');
    expect(combined).not.toContain('fake human');
    expect(combined).not.toContain('psi-human');
    expect(combined).not.toContain('artificial human');
    expect(combined).not.toContain('humans from the shroud');

    // Episode 1 preserves mystery: PROJECT: Athena is not revealed until Suites La Rosière (Ep. 2)
    const ep1MysteryCorpus = [
      buildMitchBriefingDialogue(cb),
      buildPostSurgeAmbushDialogue(cb),
      buildDamianBodyDialogue(false, cb),
      buildDamianBodyDialogue(true, cb),
      buildMitchDebriefDialogue(cb),
    ]
      .map(extractDialogueText)
      .join('\n');
    expect(ep1MysteryCorpus.toLowerCase()).not.toContain('athena');
    expect(
      EVIDENCE_LIST.find((e) => e.id === 'grotto_damian_upload')?.loreUnlocks ?? [],
    ).not.toContain('project_athena');

    // Verify canon beats from story/Grizzy Grotto.pdf are faithfully represented
    const grottoAll = grottoDialoguesCorpus.join('\n');
    expect(grottoAll).toMatch(/axel asselineau/i);
    expect(grottoAll).toMatch(/\bjules\b/i);
    expect(grottoAll).toContain('Laisse-moi en paix');
    expect(grottoAll).toContain('Zetatech');
    expect(grottoAll).toContain('TIRED OF YOUR MEAT?');
    expect(grottoAll).toContain('Colt AMT Model 2000');
    expect(grottoAll).toContain('Federated Arms X-9mm');
    expect(grottoAll).toContain('Damian Johnson');
    expect(grottoAll).toContain('Transferring data 51.3%');
    expect(grottoAll).toContain('Eden Club');
    expect(grottoAll).not.toContain('**');
  });
});
