import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Math: {
      Linear: (a: number, b: number, t: number) => a + (b - a) * t,
    },
  },
}));

import { CampaignState } from '@/core/CampaignState';
import { SaveManager } from '@/core/SaveManager';
import type { StorageLike } from '@/core/SettingsManager';
import { hasClearLine, isInteractionBlocker, pointInRect } from '@/core/Geometry';
import type { DialogueNode, EnemyType, LevelPhase } from '@/core/Types';
import type { Enemy } from '@/entities/Enemy';
import type { PartyAlly } from '@/entities/PartyAlly';
import type { LevelHostContext, PartySpawnConfig } from '@/levels/LevelRegistry';
import { OxxoController } from '@/levels/oxxo/OxxoController';
import { CAMPAIGN_CHAPTERS } from '@/data/campaign';
import { EVIDENCE_LIST, LORE_ENTRIES } from '@/data/evidence';
import {
  MITCH_DISCOVERY_STAGES,
  buildMitchDiscoveryBeats,
  flattenMitchDiscoveryNodes,
  getMitchDiscoveryLoreText,
} from '@/data/dialogues/mitchDiscoveryCinematicData';
import {
  buildBarracksRecruitDialogue,
  buildContextualMitchCodec,
  buildCyberPsychoStickupDialogue,
  buildEastAlleyDoorDialogue,
  buildHoustonInterrogationDialogue,
  buildLaPittFlyersDialogue,
  buildMitchTaxiSpawnDialogue,
  buildOxxoPromoScreenDialogue,
  buildPartyBanterDialogue,
  buildPsychoChromeDialogue,
  buildSoldiersCoffeeDialogue,
  buildVercingetorixDialogue,
  buildZhanPingDialogue,
  type OxxoDialogueCallbacks,
} from '@/data/dialogues/oxxoDialogues';
import { OXXO_LEVEL_DEFINITION } from '@/levels/oxxo/oxxoMapData';
import {
  canTriggerMitchDiscovery,
  describeBarracksApproach,
  describeHoustonTrust,
  getOxxoObjectiveText,
  isBarracksResolved,
  validateOxxoPassphrase,
  type HoustonTrustStance,
} from '@/levels/oxxo/oxxoRules';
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

function stubOxxoCallbacks(state: CampaignState): OxxoDialogueCallbacks {
  return {
    onSetHoustonTrust: (stance) => {
      state.setFlag('oxxo.houstonTrust', stance);
      state.setFlag('oxxo.interrogationDone', true);
      state.addEvidence('oxxo_houston_stance');
      if (stance === 'cooperative') {
        state.addStims(1);
        state.setFlag('oxxo.alleyIntelShared', true);
      }
    },
    onFreeCoffee: () => {
      state.setFlag('oxxo.coffeeClaimed', true);
      state.getPlayer().hp = Math.min(state.getPlayer().maxHp, state.getPlayer().hp + 5);
    },
    onPassphraseResult: (passed, _choiceId) => {
      if (passed) {
        state.setFlag('oxxo.barracksUnlocked', true);
        state.setFlag('oxxo.barracksEntryMethod', 'undercover');
      } else {
        state.setFlag('oxxo.passphraseFailed', true);
      }
    },
    onExtractPingIntel: () => {
      state.setFlag('oxxo.pingIntelExtracted', true);
      state.addEvidence('oxxo_ping_intel');
    },
    onInspectVercingetorix: () => {
      state.setFlag('oxxo.vercingetorixInspected', true);
    },
    onInspectLaPittFlyers: () => {
      state.setFlag('oxxo.flyersInspected', true);
    },
    onAmbushBarracks: () => {
      state.setFlag('oxxo.barracksAmbushed', true);
      state.setFlag('oxxo.activeEncounter', 'barracks');
    },
    onInspectPsychoChrome: () => {
      state.addEvidence('oxxo_psycho_chrome');
    },
    onStartPsychoCombat: vi.fn(),
    onLaunchMitchDiscovery: vi.fn(),
  };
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

describe('OXXO Convenience Store (Ep. 3) & Mitch’s Discovery Progression', () => {
  it.each<HoustonTrustStance>(['cooperative', 'cautious', 'suspicious'])(
    'handles Pliskin–Houston interrogation trust stance "%s" cleanly without choice+onDone conflicts',
    (stance) => {
      const state = new CampaignState();
      const dlg = new DialogueSystem(state);
      const cb = stubOxxoCallbacks(state);
      const baseStims = state.getStims();

      const nodes = buildHoustonInterrogationDialogue(cb);
      walkDialogueNodes(nodes, (node) => {
        if (node.choices?.length) {
          expect(node.onDone).toBeUndefined();
        }
      });

      dlg.enqueue(nodes);
      // Advance narration intro -> press-or-decide question -> pick direct stance decision (index 2)
      dlg.advance();
      expect(dlg.choose(2)).toBe(true);

      const stanceIndex = stance === 'cooperative' ? 0 : stance === 'cautious' ? 1 : 2;
      expect(dlg.choose(stanceIndex)).toBe(true);
      dlg.advance();
      expect(dlg.isOpen()).toBe(false);

      expect(state.getFlag('oxxo.houstonTrust')).toBe(stance);
      expect(state.getFlag('oxxo.interrogationDone')).toBe(true);
      expect(state.hasEvidence('oxxo_houston_stance')).toBe(true);

      if (stance === 'cooperative') {
        expect(state.getStims()).toBe(baseStims + 1);
        expect(state.getFlag('oxxo.alleyIntelShared')).toBe(true);
        expect(describeHoustonTrust(state)).toContain('+1 Stim');
      } else {
        expect(state.getStims()).toBe(baseStims);
        expect(state.getFlag('oxxo.alleyIntelShared')).toBeUndefined();
      }
    },
  );

  it('supports multi-topic interrogation branches before setting Houston trust', () => {
    for (const topicIdx of [0, 1]) {
      const state = new CampaignState();
      const dlg = new DialogueSystem(state);
      dlg.enqueue(buildHoustonInterrogationDialogue(stubOxxoCallbacks(state)));
      dlg.advance();
      expect(dlg.choose(topicIdx)).toBe(true);
      dlg.advance(); // Houston's topic answer -> trustChoiceNode
      expect(dlg.choose(0)).toBe(true); // cooperative
      dlg.advance();
      expect(dlg.isOpen()).toBe(false);
      expect(state.getFlag('oxxo.houstonTrust')).toBe('cooperative');
      expect(state.getStims()).toBe(3);
    }
  });

  it('sets Kostika absent (EU Custody) and carries over Ep. 1 -> Ep. 2 -> Ep. 3 gear, credits, and Techscanner', () => {
    // Ep. 1: Grizzly Grotto gear & credits
    const state = new CampaignState();
    state.unlockWeapon('smg_tech_assault', 25);
    state.setFlag('grotto.smgLooted', true);
    state.setFlag('grotto.techscannerLooted', true);
    state.addEvidence('grotto_techscanner');
    state.addStims(1); // 3 total
    state.addCredits(475); // 725 total

    // Ep. 1 -> Ep. 2: Suites La Rosière
    state.advanceToChapter('act1_suites_la_rosiere', 'floor1_street_lobby');
    expect(state.spendCredits(50)).toBe(true); // 675 remaining
    state.addEvidence('server');
    state.getPlayer().hp = 42;
    state.getPlayer().ammo.pistol_9mm = 2;
    state.getPlayer().ammo.smg_tech_assault = 6;
    state.setPartyStatus('kostika', 'ko', 'Knocked out in lobby');

    // Ep. 2 -> Ep. 3: OXXO Convenience Store
    state.advanceToChapter('act1_oxxo', 'oxxo_street_store');
    expect(state.getCurrentLevelId()).toBe('act1_oxxo');
    expect(state.getCurrentZoneId()).toBe('oxxo_street_store');

    const kostika = state.getPartyMember('kostika');
    expect(kostika.status).toBe('absent');
    expect(kostika.note).toContain('Arrested by EU Police');
    for (const id of ['pliskin', 'marcus', 'skye', 'houston'] as const) {
      expect(state.getPartyMember(id).status).toBe('active');
    }

    expect(state.hasWeapon('smg_tech_assault')).toBe(true);
    expect(state.getPlayer().ammo.smg_tech_assault).toBeGreaterThanOrEqual(25);
    expect(state.getPlayer().ammo.pistol_9mm).toBe(12);
    expect(state.getPlayer().hp).toBe(100);
    expect(state.getCredits()).toBe(675);
    expect(state.getStims()).toBe(3);
    expect(state.getFlag('grotto.techscannerLooted')).toBe(true);
    expect(state.hasEvidence('grotto_techscanner')).toBe(true);
    expect(state.hasEvidence('server')).toBe(true);
    expect(state.getUnlockedLoreIds()).toContain('techscanner_lore');
    expect(state.getUnlockedLoreIds()).toContain('hades');

    // Direct Episode 3 launch via reset('act1_oxxo')
    state.reset('act1_oxxo');
    expect(state.getCurrentLevelId()).toBe('act1_oxxo');
    expect(state.getCurrentZoneId()).toBe('oxxo_street_store');
    expect(state.getPartyMember('kostika').status).toBe('absent');
    expect(state.getPartyMember('kostika').note).toContain('Arrested by EU Police');
    for (const id of ['pliskin', 'marcus', 'skye', 'houston'] as const) {
      expect(state.getPartyMember(id).status).toBe('active');
    }
  });

  it('validates the OXXO passphrase, Zhan Ping’s 5 canon ENS intel points, and dual barracks resolution', () => {
    expect(validateOxxoPassphrase('caesar')).toBe(true);
    for (const wrong of ['vercingetorix', 'brutus', 'bituitus', '', 'CAESAR']) {
      expect(validateOxxoPassphrase(wrong)).toBe(false);
    }

    // Wrong passphrase branch locks Ping out without unlocking barracks
    const wrongState = new CampaignState();
    wrongState.setFlag('oxxo.psychoDefeated', true);
    const wrongDlg = new DialogueSystem(wrongState);
    wrongDlg.enqueue(buildZhanPingDialogue(wrongState, stubOxxoCallbacks(wrongState)));
    expect(wrongDlg.choose(0)).toBe(true); // "Give me the No-week Special."
    expect(wrongDlg.choose(1)).toBe(true); // "Then it must be Vercingetorix."
    expect(wrongState.getFlag('oxxo.passphraseFailed')).toBe(true);
    expect(wrongState.getFlag('oxxo.barracksUnlocked')).toBeUndefined();

    // Correct passphrase ("caesar") unlocks undercover barracks & yields 5 ENS intel points
    const state = new CampaignState();
    state.setFlag('oxxo.psychoDefeated', true);
    const cb = stubOxxoCallbacks(state);
    const dlg = new DialogueSystem(state);

    dlg.enqueue(buildZhanPingDialogue(state, cb));
    expect(dlg.choose(0)).toBe(true); // "Give me the No-week Special."
    expect(dlg.choose(0)).toBe(true); // "Then it must be Caesar."
    dlg.advance();
    expect(dlg.isOpen()).toBe(false);
    expect(state.getFlag('oxxo.barracksUnlocked')).toBe(true);
    expect(describeBarracksApproach(state)).toContain('Caesar');

    // Undercover inspection resolves barracks once painting or flyers are inspected
    expect(isBarracksResolved(state)).toBe(false);
    state.setFlag('oxxo.vercingetorixInspected', true);
    expect(isBarracksResolved(state)).toBe(true);
    expect(canTriggerMitchDiscovery(state)).toBe(false); // still needs Ping's intel

    // Question Zhan Ping post-unlock to extract all 5 canon ENS intel points
    const pingPostNodes = buildZhanPingDialogue(state, cb);
    const pingText = extractDialogueText(pingPostNodes);
    for (const token of [
      'Vercingetorix',
      'Shroud',
      'psychic',
      'Old Gods',
      'Toutatis',
      'Dis Pater',
      'European Union',
      'Roman Empire',
      'France',
      'Gaul',
      'Bituitus',
      'La Pitt',
    ]) {
      expect(pingText).toContain(token);
    }

    dlg.enqueue(pingPostNodes);
    expect(dlg.choose(0)).toBe(true); // EXTRACT INTEL
    dlg.advance();
    dlg.advance();
    dlg.advance();
    expect(dlg.isOpen()).toBe(false);

    expect(state.getFlag('oxxo.pingIntelExtracted')).toBe(true);
    expect(state.hasEvidence('oxxo_ping_intel')).toBe(true);
    expect(canTriggerMitchDiscovery(state)).toBe(true);

    // Undercover ambush or East Alley breach remains unresolved until barracks squad is defeated
    state.setFlag('oxxo.barracksAmbushed', true);
    expect(isBarracksResolved(state)).toBe(false);
    expect(canTriggerMitchDiscovery(state)).toBe(false);

    state.setFlag('oxxo.barracksCleared', true);
    expect(isBarracksResolved(state)).toBe(true);
    expect(canTriggerMitchDiscovery(state)).toBe(true);

    const alleyState = new CampaignState();
    alleyState.setFlag('oxxo.psychoDefeated', true);
    alleyState.setFlag('oxxo.pingIntelExtracted', true);
    alleyState.setFlag('oxxo.barracksEntryMethod', 'alley_breach');
    alleyState.setFlag('oxxo.activeEncounter', 'barracks');
    expect(isBarracksResolved(alleyState)).toBe(false);
    expect(canTriggerMitchDiscovery(alleyState)).toBe(false);
    alleyState.setFlag('oxxo.activeEncounter', '');
    alleyState.setFlag('oxxo.barracksCleared', true);
    expect(isBarracksResolved(alleyState)).toBe(true);
    expect(canTriggerMitchDiscovery(alleyState)).toBe(true);
    expect(describeBarracksApproach(alleyState)).toContain('East Alley');
  });

  it('validates OXXO geometry, >=56px doorways/clearances, and isInteractionBlocker reachability', () => {
    expect(OXXO_LEVEL_DEFINITION.id).toBe('act1_oxxo');
    expect(OXXO_LEVEL_DEFINITION.defaultZoneId).toBe('oxxo_street_store');

    const zone = OXXO_LEVEL_DEFINITION.zones.oxxo_street_store;
    expect(zone).toBeDefined();
    const worldBounds = { x: 0, y: 0, w: zone.width, h: zone.height };

    expect(pointInRect(zone.defaultSpawn.x, zone.defaultSpawn.y, worldBounds)).toBe(true);
    for (const wall of zone.walls) {
      expect(pointInRect(zone.defaultSpawn.x, zone.defaultSpawn.y, wall)).toBe(false);
    }

    // All doorways >= 56px
    const alleyDoor = zone.walls.find((w) => w.id === 'barracks_alley_door');
    const frontDoor = zone.walls.find((w) => w.id === 'barracks_front_door');
    expect(alleyDoor?.kind).toBe('door');
    expect(alleyDoor!.h).toBeGreaterThanOrEqual(56);
    expect(frontDoor?.kind).toBe('door');
    expect(frontDoor!.w).toBeGreaterThanOrEqual(56);

    // Storefront sliding entrance gap (between glass_left right-edge 420 and glass_right x 516)
    const glassLeft = zone.walls.find((w) => w.id === 'oxxo_glass_left')!;
    const glassRight = zone.walls.find((w) => w.id === 'oxxo_glass_right')!;
    expect(glassRight.x - (glassLeft.x + glassLeft.w)).toBeGreaterThanOrEqual(56);

    // Counter clearance >= 56px from west storefront wall (x: 140..160)
    const counter = zone.walls.find((w) => w.id === 'oxxo_counter')!;
    expect(counter.x - 160).toBeGreaterThanOrEqual(56);

    // isInteractionBlocker semantics
    expect(isInteractionBlocker('wall', true)).toBe(true);
    expect(isInteractionBlocker('door', true)).toBe(true);
    expect(isInteractionBlocker('glass', false)).toBe(true);
    expect(isInteractionBlocker('glass', true)).toBe(false);
    expect(isInteractionBlocker('counter', false)).toBe(false);
    expect(isInteractionBlocker('cover', false)).toBe(false);
    expect(isInteractionBlocker('railing', false)).toBe(false);

    // Street -> promo screens through glass (allowed when throughGlass: true, blocked when false)
    const blockersThroughGlass = zone.walls.filter((w) => isInteractionBlocker(w.kind, true));
    const blockersNoGlass = zone.walls.filter((w) => isInteractionBlocker(w.kind, false));
    expect(hasClearLine(340, 505, 340, 468, blockersThroughGlass)).toBe(true);
    expect(hasClearLine(626, 505, 626, 468, blockersThroughGlass)).toBe(true);
    expect(hasClearLine(340, 505, 340, 468, blockersNoGlass)).toBe(false);

    // Across waist-high counter/cover to Zhan Ping, Hot Food, Coffee, and La Pitt flyers
    expect(hasClearLine(295, 345, 295, 274, blockersNoGlass)).toBe(true); // Zhan Ping across counter
    expect(hasClearLine(765, 370, 825, 370, blockersNoGlass)).toBe(true); // Hot Food warmer
    expect(hasClearLine(765, 305, 825, 305, blockersNoGlass)).toBe(true); // Coffee machine
    expect(hasClearLine(620, 389, 825, 370, blockersNoGlass)).toBe(true); // Across aisle cover -> Hot Food
    expect(hasClearLine(753, 120, 753, 161, blockersNoGlass)).toBe(true); // Flyers across table (north)
    expect(hasClearLine(753, 200, 753, 161, blockersNoGlass)).toBe(true); // Flyers across table (south)
    expect(hasClearLine(700, 161, 753, 161, blockersNoGlass)).toBe(true); // Flyers across table (west)

    // Solid partition wall still blocks reaching barracks props from storefront directly
    expect(hasClearLine(753, 290, 753, 161, blockersNoGlass)).toBe(false);
  });

  it('validates mitchDiscoveryCinematicData beats, oath choices, +€2,000 transfer, and Episode 3 scope', () => {
    const state = new CampaignState();
    const dlg = new DialogueSystem(state);
    const stagesVisited: string[] = [];
    const onGrantTransfer = vi.fn();
    const onComplete = vi.fn();

    const beats = buildMitchDiscoveryBeats();
    expect(beats.map((b) => b.stage)).toContain('mitch_dgsi_mystery');
    expect(beats.map((b) => b.stage)).toContain('mitch_maria_confession');
    expect(beats.map((b) => b.stage)).toContain('ep3_title_outro');
    expect(Array.from(new Set(beats.map((b) => b.stage)))).toEqual([...MITCH_DISCOVERY_STAGES]);

    const transferBeat = beats.find((b) => b.id === 'mitch_eurocredit_transfer');
    expect(transferBeat?.sfx).toBe('cash_transfer');
    expect(transferBeat?.cue).toBe('transfer');

    for (const beat of beats) {
      walkDialogueNodes(beat.nodes, (node) => {
        if (node.choices?.length) {
          expect(node.onDone).toBeUndefined();
        }
      });
    }

    const lore = getMitchDiscoveryLoreText();
    for (const required of [
      'DGSI',
      'Maria',
      'unborn son',
      'oncoming train',
      'Project Athena',
      'No mercy for the wicked. No compromise.',
      '€2,000',
      'EPISODE 03 COMPLETE',
      'OXXO & MITCH’S DISCOVERY',
      'LA PITT — EAST SIDE COMBAT ZONE',
    ]) {
      expect(lore).toContain(required);
    }

    // Mayor Delanoë / State of Emergency broadcast is reserved for Episode 4's intro
    const lowerLore = lore.toLowerCase();
    expect(lowerLore).not.toContain('delano');
    expect(lowerLore).not.toContain('state of emergency');

    const nodes = flattenMitchDiscoveryNodes(beats, {
      onStageChange: (beat) => stagesVisited.push(beat.stage),
      onGrantTransfer,
      onComplete,
    });
    dlg.enqueue(nodes);

    let guard = 0;
    while (dlg.isOpen() && guard < 40) {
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
    expect(onGrantTransfer).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(Array.from(new Set(stagesVisited))).toEqual([...MITCH_DISCOVERY_STAGES]);
  });

  it('enforces canon lore, Mitch portrait/sprite palette (#5a3825 / #18181b), and zero user-facing "Chapter"/"Ch." strings', () => {
    const state = new CampaignState();
    const cb = stubOxxoCallbacks(state);
    const phases: LevelPhase[] = ['explore', 'combat', 'postcombat'];

    const dialogueCorpus = [
      buildHoustonInterrogationDialogue(cb),
      buildOxxoPromoScreenDialogue('meat'),
      buildOxxoPromoScreenDialogue('coffee'),
      buildSoldiersCoffeeDialogue(),
      buildCyberPsychoStickupDialogue(cb),
      buildPsychoChromeDialogue(state, cb),
      buildZhanPingDialogue(state, cb),
      buildEastAlleyDoorDialogue(state, vi.fn()),
      buildVercingetorixDialogue(cb),
      buildLaPittFlyersDialogue(cb),
      buildBarracksRecruitDialogue(state, cb),
      buildMitchTaxiSpawnDialogue(cb),
      ...phases.map((p) => buildContextualMitchCodec(state, p)),
      ...(['marcus', 'skye', 'houston'] as const).map((id) =>
        buildPartyBanterDialogue(id, state),
      ),
    ].map(extractDialogueText);

    const combinedLore = [
      getMitchDiscoveryLoreText(),
      ...dialogueCorpus,
      ...EVIDENCE_LIST.map((e) => `${e.shortTitle} ${e.title} ${e.detail}`),
      ...LORE_ENTRIES.map((l) => `${l.title} ${l.summary}`),
      ...CAMPAIGN_CHAPTERS.map((c) => `${c.title} ${c.location} ${c.timestamp} ${c.summary}`),
    ]
      .join('\n')
      .toLowerCase();

    expect(combinedLore).not.toContain('hercules');
    expect(combinedLore).not.toContain('fake human');
    expect(combinedLore).not.toContain('psi-human');
    expect(combinedLore).not.toContain('artificial human');
    expect(combinedLore).not.toContain('humans from the shroud');

    // User-facing UI/data/level/scene terminology check: zero "Chapter" or "Ch."
    const rootDir = path.resolve(__dirname, '..');
    const sourceFiles = [
      ...collectTsFiles(path.join(rootDir, 'src/ui')),
      ...collectTsFiles(path.join(rootDir, 'src/data')),
      ...collectTsFiles(path.join(rootDir, 'src/levels')),
      ...collectTsFiles(path.join(rootDir, 'src/scenes')),
    ];
    expect(sourceFiles.length).toBeGreaterThan(0);

    const badUserFacingTerm = /(?<![_-])\bchapters?\b(?![_-])|(?<![a-zA-Z0-9_.-])\bch\.(?=\s*\d|\s|$)/i;
    for (const filePath of sourceFiles) {
      const stripped = fs
        .readFileSync(filePath, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '')
        // Exclude internal TypeScript tab-union / symbol / DOM data-attribute tokens
        .replace(/data-tab="chapters"|'chapters'|\bconst chapters\b|\bchapters\s*(?=\[|\.)/g, '');
      expect(stripped, `Unexpected Chapter/Ch. term in ${path.relative(rootDir, filePath)}`).not.toMatch(
        badUserFacingTerm,
      );
    }

    // Verify Mitch's exact skin (#5a3825) & hair (#18181b) in PortraitRenderer.ts & TextureFactory.ts
    const portraitSrc = fs.readFileSync(
      path.join(rootDir, 'src/assets/PortraitRenderer.ts'),
      'utf8',
    );
    const textureSrc = fs.readFileSync(
      path.join(rootDir, 'src/assets/TextureFactory.ts'),
      'utf8',
    );
    expect(portraitSrc).toMatch(/mitch:\s*\{[\s\S]*?skin:\s*'#5a3825'[\s\S]*?hair:\s*'#18181b'/);
    expect(textureSrc).toMatch(/'char_mitch'[\s\S]*?skin:\s*'#5a3825'[\s\S]*?hair:\s*'#18181b'/);

    // Objective text sanity across phases
    expect(getOxxoObjectiveText(state, 'explore')).toContain('INTERROGATE HOUSTON');
    expect(getOxxoObjectiveText(state, 'combat')).toContain('CYBER-PSYCHO');
    expect(getOxxoObjectiveText(state, 'victory')).toContain('LA PITT');
  });
});

function createOxxoHostStub(state: CampaignState) {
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
  let spawned: Array<{ id: string; type: EnemyType }> = [];
  const allies = new Map<string, PartyAlly>();
  const player = {
    x: 350,
    y: 530,
    setPosition: vi.fn((nx: number, ny: number) => {
      player.x = nx;
      player.y = ny;
    }),
    syncWeaponTexture: vi.fn(),
  };

  const host: LevelHostContext = {
    scene: {} as LevelHostContext['scene'],
    state,
    saveManager,
    dialogue,
    combat: {
      clearTransient: vi.fn(),
      spawnFloatingText: vi.fn(),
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
      const enemy = { id, x, y, alive: true } as unknown as Enemy;
      enemies.push(enemy);
      spawned.push({ id, type });
      return enemy;
    },
    clearEnemies: () => {
      enemies = [];
      spawned = [];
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
          profile: {
            name: s.customProfile?.name ?? s.id,
            accentHex: s.customProfile?.accentHex ?? 0xffffff,
          },
        } as unknown as PartyAlly);
      }
    },
    getPartyAllies: () => allies,
    refreshHUD: vi.fn(),
    setCameraOverride: vi.fn(),
    clearCameraOverride: vi.fn(),
  };

  return { host, dialogue, getPhase: () => phase, getSpawned: () => spawned };
}

describe('OxxoController Save/Resume Regressions', () => {
  it('re-triggers Houston interrogation on onLevelStart(true) and talk_houston fallback when interrogationDone is unset', () => {
    const state = new CampaignState();
    state.reset('act1_oxxo');
    const { host, dialogue } = createOxxoHostStub(state);
    const controller = new OxxoController(host);

    // Resuming from save before Houston interrogation is completed must re-open interrogation
    controller.onLevelStart(true);
    expect(state.getPartyMember('kostika').status).toBe('absent');
    expect(dialogue.isOpen()).toBe(true);
    expect(dialogue.getCurrent()?.freq).toBe('OXXO CURB');

    // If dialogue is cleared before completion, talk_houston exposes the interrogation fallback
    dialogue.clear();
    controller.onZoneEntered('oxxo_street_store');
    const houstonPrompt = controller
      .getInteractables('oxxo_street_store')
      .find((item) => item.id === 'talk_houston');
    expect(houstonPrompt).toBeDefined();
    expect(houstonPrompt!.label).toBe('INTERROGATE HOUSTON [VERGE]');
    expect(houstonPrompt!.badge).toBe('OBJECTIVE');

    houstonPrompt!.action();
    expect(dialogue.isOpen()).toBe(true);
    expect(dialogue.getCurrent()?.freq).toBe('OXXO CURB');

    // Once interrogation is completed, resuming from save does NOT re-trigger interrogation
    dialogue.clear();
    state.setFlag('oxxo.interrogationDone', true);
    state.setFlag('oxxo.houstonTrust', 'cautious');
    controller.onLevelStart(true);
    expect(dialogue.isOpen()).toBe(false);

    const houstonBanter = controller
      .getInteractables('oxxo_street_store')
      .find((item) => item.id === 'talk_houston');
    expect(houstonBanter?.label).toBe('TALK TO HOUSTON');
    expect(houstonBanter?.badge).toBeUndefined();
  });

  it('recovers Cyber-Psycho stickup via onZoneEntered + onUpdate when resumed with convoyTriggered and no activeEncounter', () => {
    const state = new CampaignState();
    state.reset('act1_oxxo');
    state.setFlag('oxxo.interrogationDone', true);
    state.setFlag('oxxo.houstonTrust', 'cooperative');
    state.setFlag('oxxo.convoyTriggered', true);

    const { host, dialogue, getPhase, getSpawned } = createOxxoHostStub(state);
    const controller = new OxxoController(host);

    controller.onLevelStart(true);
    controller.onZoneEntered('oxxo_street_store');
    expect(getPhase()).toBe('explore');
    expect(getSpawned()).toHaveLength(0);
    expect(dialogue.isOpen()).toBe(false);

    // First onUpdate recovers the stickup dialogue without repeating on subsequent frames
    controller.onUpdate(0.016, 'oxxo_street_store');
    expect(dialogue.isOpen()).toBe(true);
    expect(dialogue.getCurrent()?.speaker).toBe('CYBER-PSYCHO');

    const firstNode = dialogue.getCurrent();
    controller.onUpdate(0.016, 'oxxo_street_store');
    expect(dialogue.getCurrent()).toBe(firstNode);

    // Advancing the 2-line stickup triggers handleStartPsychoCombat()
    dialogue.advance();
    expect(dialogue.getCurrent()?.freq).toBe('STICKUP');
    dialogue.advance();
    expect(dialogue.isOpen()).toBe(false);

    expect(state.getFlag('oxxo.activeEncounter')).toBe('psycho');
    expect(getPhase()).toBe('combat');
    expect(getSpawned().some((e) => e.type === 'cyber_psycho')).toBe(true);
  });
});
