import { describe, it, expect } from 'vitest';
import { CampaignState } from '@/core/CampaignState';
import { EVIDENCE_LIST, LORE_ENTRIES } from '@/data/evidence';
import { CAMPAIGN_CHAPTERS } from '@/data/campaign';
import {
  describeSuitesEntryRoute,
  getSuitesObjectiveText,
  shouldTriggerSuitesBreach,
} from '@/levels/suites/suitesRules';
import { SUITES_LEVEL_DEFINITION } from '@/levels/suites/suitesMapData';
import { hasClearLine, isInteractionBlocker } from '@/core/Geometry';

describe('Suites La Rosière Progression & Canon Integrity', () => {
  it('requires at least 4 clues including the Server Rack before triggering the ENS breach', () => {
    const state = new CampaignState();

    // 4 clues WITHOUT server rack should not trigger breach
    state.addEvidence('balcony');
    state.addEvidence('conspiracy');
    state.addEvidence('nopoz');
    state.addEvidence('selfdestruct');
    expect(shouldTriggerSuitesBreach(state)).toBe(false);

    // Adding server rack triggers breach
    state.addEvidence('server');
    expect(shouldTriggerSuitesBreach(state)).toBe(true);

    // Once alerted, never triggers twice
    state.setFlag('suites.breachAlerted', true);
    expect(shouldTriggerSuitesBreach(state)).toBe(false);
  });

  it('describes all 3 infiltration routes accurately (Sav, Side Alley, Overpass Balcony)', () => {
    const state = new CampaignState();
    state.setFlag('suites.entryRoute', 'sav_bluff');
    expect(describeSuitesEntryRoute(state)).toContain('Bluffed');

    state.setFlag('suites.entryRoute', 'sav_bribe');
    expect(describeSuitesEntryRoute(state)).toContain('$50');

    state.setFlag('suites.entryRoute', 'side_alley');
    expect(describeSuitesEntryRoute(state)).toContain('Side Alley');

    state.setFlag('suites.entryRoute', 'balcony_bridge');
    expect(describeSuitesEntryRoute(state)).toContain('Overpass Bridge');
  });

  it('updates dynamic objective prompts accurately across zones and phases', () => {
    const state = new CampaignState();
    expect(getSuitesObjectiveText(state, 'floor1_street_lobby', 'explore')).toContain(
      'INFILTRATE SUITES LA ROSIÈRE',
    );

    state.setFlag('suites.lobbyEntered', true);
    expect(getSuitesObjectiveText(state, 'floor1_street_lobby', 'explore')).toContain(
      'FLOOR 2',
    );

    state.setFlag('suites.breachAlerted', true);
    expect(getSuitesObjectiveText(state, 'floor2_apartment', 'explore')).toContain(
      'RETURN TO FLOOR 1',
    );

    expect(getSuitesObjectiveText(state, 'floor1_street_lobby', 'combat')).toContain(
      'ELIMINATE THE ENS HIT SQUAD',
    );
  });

  it('strictly uses Hades (never the outdated Hercules) across all evidence, lore, and chapters', () => {
    const combinedText = [
      ...EVIDENCE_LIST.map((e) => `${e.title} ${e.detail}`),
      ...LORE_ENTRIES.map((l) => `${l.title} ${l.summary}`),
      ...CAMPAIGN_CHAPTERS.map((c) => `${c.title} ${c.summary}`),
    ]
      .join(' ')
      .toLowerCase();

    expect(combinedText).toContain('hades');
    expect(combinedText).not.toContain('hercules');
  });

  it('exposes Ep. 1–10B (Act I + Act II Episodes 8–10B) as playable while scaffolding all 3 Acts', () => {
    const playable = CAMPAIGN_CHAPTERS.filter((c) => c.status === 'playable');
    expect(playable.map((c) => c.id)).toEqual([
      'act1_halo_grotto',
      'act1_suites_la_rosiere',
      'act1_oxxo',
      'act1_combat_zone',
      'act1_la_pitt',
      'act1_eiffel_tower',
      'act1_notre_dame',
      'act2_atlantic_crossing',
      'act2_baystate_arrival',
      'act2_flathead',
      'act2_interview_joytoys',
      'act2_short_circuit',
    ]);
    expect(CAMPAIGN_CHAPTERS.some((c) => c.act === 2)).toBe(true);
    expect(CAMPAIGN_CHAPTERS.some((c) => c.act === 3)).toBe(true);
  });

  it('allows line-of-sight through Sav exterior security glass and checks geometry properly', () => {
    const zone1 = SUITES_LEVEL_DEFINITION.zones.floor1_street_lobby;
    const sightBlockers = zone1.walls
      .filter((w) => w.blocksSight !== false)
      .map((w) => ({ x: w.x, y: w.y, w: w.w, h: w.h }));

    // Standing outside Sav's exterior window (720, 480) looking to Sav (735, 382)
    expect(hasClearLine(720, 480, 735, 382, sightBlockers)).toBe(true);

    // Standing behind concrete wall (250, 480) looking into lobby (250, 350) is blocked
    expect(hasClearLine(250, 480, 250, 350, sightBlockers)).toBe(false);
  });

  it('allows interacting with the No-Poz clue on the Floor 2 kitchen island from all four sides', () => {
    const zone2 = SUITES_LEVEL_DEFINITION.zones.floor2_apartment;
    const interactBlockers = zone2.walls
      .filter((w) => isInteractionBlocker(w.kind, false))
      .map((w) => ({ x: w.x, y: w.y, w: w.w, h: w.h }));

    const clueX = 447;
    const clueY = 444;
    const approaches = [
      { x: 447, y: 406 }, // north of counter
      { x: 447, y: 482 }, // south of counter
      { x: 388, y: 444 }, // west of counter
      { x: 506, y: 444 }, // east of counter
    ];

    for (const pos of approaches) {
      expect(Math.hypot(pos.x - clueX, pos.y - clueY)).toBeLessThanOrEqual(78);
      expect(hasClearLine(pos.x, pos.y, clueX, clueY, interactBlockers)).toBe(true);
    }

    // Solid hallway divider wall still blocks reaching across rooms
    expect(hasClearLine(260, 444, clueX, clueY, interactBlockers)).toBe(false);
  });
});
