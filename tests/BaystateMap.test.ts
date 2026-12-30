import { describe, it, expect } from 'vitest';
import { CampaignState } from '@/core/CampaignState';
import {
  BADLANDS_REGION,
  BAYSTATE_DISTRICTS,
  BAYSTATE_DISTRICTS_BY_ID,
  BAYSTATE_LANDMARKS,
  BAYSTATE_PERIMETER_POLY,
  BAYSTATE_ROADS,
  BUNKER_MAP_POS,
  CAPE_COD_OUTLANDS,
  CORPORATE_CENTRE_ORIGIN,
  MAP_HEIGHT,
  MAP_WIDTH,
  NEIGHBOR_STATES,
  NEW_HARBOR_MEGATOWER_ORIGIN,
  computeScaleBarKm,
  findDistrictAtPoint,
  generateDistrictBuildings,
  getActiveBaystatePins,
  getCurrentPlayerMapPosition,
  pointInPolygon,
  worldToMassachusettsCoords,
} from '@/data/baystateMapData';

describe('Act II: Baystate City Interactive Tactical Map', () => {
  it('defines all 21 Massachusetts-silhouette districts with valid geometry, landmarks, and deterministic building wireframes', () => {
    expect(BAYSTATE_DISTRICTS).toHaveLength(21);
    expect(BAYSTATE_PERIMETER_POLY.length).toBeGreaterThanOrEqual(40);
    expect(BAYSTATE_ROADS.some((r) => r.kind === 'skyway')).toBe(true);
    expect(BAYSTATE_ROADS.some((r) => r.hasTraffic)).toBe(true);

    for (const d of BAYSTATE_DISTRICTS) {
      expect(d.polygon.length).toBeGreaterThanOrEqual(4);
      for (const pt of d.polygon) {
        expect(pt.x).toBeGreaterThanOrEqual(0);
        expect(pt.x).toBeLessThanOrEqual(MAP_WIDTH);
        expect(pt.y).toBeGreaterThanOrEqual(0);
        expect(pt.y).toBeLessThanOrEqual(MAP_HEIGHT);
      }
      // Deterministic building generation produces repeatable footprints
      const b1 = generateDistrictBuildings(d);
      const b2 = generateDistrictBuildings(d);
      expect(b1.length).toBeGreaterThan(0);
      expect(b1).toEqual(b2);
    }

    // Key district hit-testing
    expect(findDistrictAtPoint(CORPORATE_CENTRE_ORIGIN.x, CORPORATE_CENTRE_ORIGIN.y)?.id).toBe(
      'corporate_centre',
    );
    expect(findDistrictAtPoint(BUNKER_MAP_POS.x, BUNKER_MAP_POS.y)?.id).toBe('little_china');
    expect(
      findDistrictAtPoint(NEW_HARBOR_MEGATOWER_ORIGIN.x, NEW_HARBOR_MEGATOWER_ORIGIN.y)?.id,
    ).toBe('new_harbor');
    expect(findDistrictAtPoint(695, 550)?.id).toBe('medical_center');
    expect(findDistrictAtPoint(880, 520)?.id).toBe('old_boston');
    expect(findDistrictAtPoint(835, 345)?.id).toBe('old_boston');
    expect(findDistrictAtPoint(930, 800)?.id).toBe('studio_city');
    expect(findDistrictAtPoint(1170, 820)?.id).toBe('charter_hill');
    expect(findDistrictAtPoint(90, 800)?.id).toBe('bcu');
    expect(findDistrictAtPoint(310, 810)?.id).toBe('lake_park');
    expect(findDistrictAtPoint(980, 1000)?.id).toBe('combat_zone');
    // Westhill stays strictly within its tight residential loop rectangle (92..332, 442..492)
    expect(findDistrictAtPoint(212, 467)?.id).toBe('westhill');
    expect(findDistrictAtPoint(130, 410)?.id).toBe('suburb_b');
    expect(findDistrictAtPoint(250, 410)?.id).toBe('suburb_a');
    // Suburb A wraps seamlessly around the NW shoulder of Corporate Centre
    expect(findDistrictAtPoint(380, 425)?.id).toBe('suburb_a');
    // Bank Block wraps around Corporate Centre's eastern arc all the way down to meet Japantown
    expect(findDistrictAtPoint(565, 440)?.id).toBe('bank_block');
    expect(findDistrictAtPoint(634, 608)?.id).toBe('bank_block');
    expect(findDistrictAtPoint(612, 694)?.id).toBe('bank_block');
    expect(findDistrictAtPoint(605, 735)?.id).toBe('japantown');

    // Western Massachusetts Badlands, Cape Cod Outlands & 5 muted grey out-of-bounds neighboring states
    expect(BADLANDS_REGION.polygon.length).toBeGreaterThanOrEqual(4);
    expect(findDistrictAtPoint(-220, 530)?.id).toBe('badlands');
    expect(CAPE_COD_OUTLANDS.polygon.length).toBeGreaterThanOrEqual(20);
    expect(findDistrictAtPoint(1520, 1150)?.id).toBe('cape_cod');
    expect(findDistrictAtPoint(1620, 1040)?.id).toBe('cape_cod');
    expect(NEIGHBOR_STATES.map((s) => s.name)).toEqual([
      'VERMONT',
      'NEW HAMPSHIRE',
      'NEW YORK',
      'CONNECTICUT',
      'RHODE ISLAND',
    ]);
    // Neighboring states remain strictly out-of-bounds (not selectable city districts)
    expect(findDistrictAtPoint(80, 60)).toBeNull();
    expect(findDistrictAtPoint(700, 60)).toBeNull();
    expect(findDistrictAtPoint(560, 1020)).toBeNull();
    expect(findDistrictAtPoint(-640, 540)).toBeNull();
    // Open Massachusetts Bay water returns null
    expect(findDistrictAtPoint(1480, 520)).toBeNull();
    // Bunker point sits cleanly inside Little China polygon
    expect(pointInPolygon(BUNKER_MAP_POS.x, BUNKER_MAP_POS.y, BAYSTATE_DISTRICTS_BY_ID.little_china.polygon)).toBe(true);
  });

  it('computes accurate Massachusetts coordinates and zoom-responsive megacity km scale bar', () => {
    const west = worldToMassachusettsCoords(0, 540);
    const east = worldToMassachusettsCoords(MAP_WIDTH, 540);
    expect(west.lat).toBeGreaterThan(41.5);
    expect(west.lat).toBeLessThan(43.0);
    expect(west.lon).toBeGreaterThan(east.lon);
    expect(west.formatted).toContain('° N');
    expect(west.formatted).toContain('° W');

    const overviewScale = computeScaleBarKm(0.75);
    const streetScale = computeScaleBarKm(3.5);
    expect(overviewScale.km).toBeGreaterThan(streetScale.km);
    expect(streetScale.label).toContain('KM');
  });

  it('gates The Bunker & Act II mission pins by campaign flags and supports Debug Preview toggle', () => {
    const state = new CampaignState();
    state.reset('act1_notre_dame');

    // Before Act II Bunker unlock -> no Bunker pin, arrival marker in East Marina
    expect(getActiveBaystatePins(state)).toHaveLength(0);
    expect(getCurrentPlayerMapPosition(state).districtId).toBe('east_marina');

    // Unlock Bunker + active Act II mission + new crew/Hades chat flag
    state.setFlag('act2.bunkerUnlocked', true);
    state.setFlag('act2.bunkerHasNewChat', true);
    state.setFlag('act2.activeMissionId', 'act2_kuroshita_heist');

    const livePins = getActiveBaystatePins(state);
    expect(livePins).toHaveLength(2);
    const bunker = livePins.find((p) => p.type === 'bunker');
    const mission = livePins.find((p) => p.type === 'main_mission');
    expect(bunker?.districtId).toBe('little_china');
    expect(bunker?.hasNewDialogue).toBe(true);
    expect(mission?.targetLevelId).toBe('act2_kuroshita_heist');
    expect(getCurrentPlayerMapPosition(state).districtId).toBe('little_china');

    // Debug Preview mode (Ctrl+Shift+M): shows Bunker + Main Mission + Side Gig, and respects locked toggle
    const debugUnlocked = getActiveBaystatePins(state, {
      debugPreview: true,
      debugBunkerUnlocked: true,
    });
    expect(debugUnlocked.some((p) => p.type === 'bunker')).toBe(true);
    expect(debugUnlocked.some((p) => p.type === 'main_mission')).toBe(true);
    expect(debugUnlocked.some((p) => p.type === 'side_gig')).toBe(true);

    const debugLocked = getActiveBaystatePins(state, {
      debugPreview: true,
      debugBunkerUnlocked: false,
    });
    expect(debugLocked.some((p) => p.type === 'bunker')).toBe(false);
    expect(
      getCurrentPlayerMapPosition(state, { debugPreview: true, debugBunkerUnlocked: false })
        .districtId,
    ).toBe('east_marina');
  });

  it('keeps public Baystate City map lore canon-accurate and Act II spoiler-free', () => {
    const corpus = [
      ...BAYSTATE_DISTRICTS.map((d) => `${d.name} ${d.archetype} ${d.description}`),
      ...BAYSTATE_LANDMARKS.map((l) => l.name),
    ].join('\n');

    // Canon spelling & lore checks
    expect(corpus).not.toMatch(/bay\s+state\s+city/i);
    expect(corpus).toContain('NEW HARBOR MEGATOWER');
    expect(corpus).toContain('HONG KONG MARKET');
    expect(corpus).toContain('NANODIGITAL HQ');
    expect(corpus).toContain('CHARLES RIVER');
    expect(corpus).toContain('UNIVERSAL STUDIOS LOT');

    // Zero late-Act II/III spoilers on the public city layer
    const forbidden = [/\bolympus\b/i, /\bhigh\s+council\b/i, /athena\s*2\.0/i, /\bpondsmith\b/i, /\btoppled the tong\b/i];
    for (const pat of forbidden) {
      expect(corpus).not.toMatch(pat);
    }
  });
});
