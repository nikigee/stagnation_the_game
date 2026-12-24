import { describe, expect, it } from 'vitest';
import type { RectBounds } from '@/core/Geometry';
import { hasClearCorridor, hasClearLine, hasClearShot } from '@/core/Geometry';
import type { ZoneDefinition } from '@/core/Types';
import { ENEMIES } from '@/data/enemies';
import { NavigationGrid } from '@/systems/NavigationGrid';
import { OXXO_LEVEL_DEFINITION } from '@/levels/oxxo/oxxoMapData';
import { GROTTO_LEVEL_DEFINITION } from '@/levels/grotto/grottoMapData';
import { SUITES_LEVEL_DEFINITION } from '@/levels/suites/suitesMapData';
import { NOTRE_DAME_LEVEL_DEFINITION } from '@/levels/notreDame/notreDameMapData';

function extractZoneRects(
  zone: ZoneDefinition,
  openFlags: Record<string, boolean> = {},
): {
  solidWalls: RectBounds[];
  bulletBlockRects: RectBounds[];
  sightBlockRects: RectBounds[];
} {
  const solidWalls: RectBounds[] = [];
  const bulletBlockRects: RectBounds[] = [];
  const sightBlockRects: RectBounds[] = [];

  for (const w of zone.walls) {
    if (w.doorFlag && openFlags[w.doorFlag]) continue;
    const r: RectBounds = { x: w.x, y: w.y, w: w.w, h: w.h };
    solidWalls.push(r);
    if (w.blocksBullets !== false) bulletBlockRects.push(r);
    if (w.blocksSight !== false) sightBlockRects.push(r);
  }

  return { solidWalls, bulletBlockRects, sightBlockRects };
}

describe('Tactical Enemy AI & A* NavigationGrid', () => {
  it('assigns explicit AI roles to every enemy archetype without missing specs', () => {
    const validRoles = new Set([
      'rifleman',
      'flanker',
      'heavy',
      'kiter',
      'boss',
      'hunter',
      'static',
    ]);
    for (const spec of Object.values(ENEMIES)) {
      expect(validRoles.has(spec.aiRole)).toBe(true);
    }
    expect(ENEMIES.c208_hunter.aiRole).toBe('hunter');
    expect(ENEMIES.vercingetorix_boss.aiRole).toBe('boss');
    expect(ENEMIES.bituitus_boss.aiRole).toBe('boss');
    expect(ENEMIES.ens_psymage.aiRole).toBe('kiter');
    expect(ENEMIES.nomad_tech.aiRole).toBe('kiter');
    expect(ENEMIES.ens_breacher.aiRole).toBe('flanker');
    expect(ENEMIES.cyber_psycho.aiRole).toBe('flanker');
    expect(ENEMIES.ens_zealot.aiRole).toBe('flanker');
    expect(ENEMIES.ens_heavy.aiRole).toBe('heavy');
    expect(ENEMIES.ens_rifle.aiRole).toBe('rifleman');

    // Lethal Cyberpunk tuning invariants: 2–4 hit lethality, fast bullets, snappier grunts, chunky bosses
    expect(ENEMIES.ens_recruit.damage).toBeGreaterThanOrEqual(24);
    expect(ENEMIES.ens_rifle.damage).toBeGreaterThanOrEqual(26);
    expect(ENEMIES.ens_rifle.maxHp).toBeLessThanOrEqual(52);
    expect(ENEMIES.ens_rifle.projectileSpeed).toBeGreaterThanOrEqual(650);
    expect(ENEMIES.ens_breacher.damage).toBeGreaterThanOrEqual(20);
    expect(ENEMIES.laser_turret.damage).toBeGreaterThanOrEqual(32);
    expect(ENEMIES.bituitus_boss.maxHp).toBe(340);
    expect(ENEMIES.vercingetorix_boss.maxHp).toBe(520);
    expect(ENEMIES.c208_hunter.damage).toBeGreaterThanOrEqual(28);
  });

  it('distinguishes sight lines from bullet-blocking waist-high cover, glass, and wall corners', () => {
    const zone = OXXO_LEVEL_DEFINITION.zones.oxxo_street_store;
    const { bulletBlockRects, sightBlockRects } = extractZoneRects(zone);

    // Across OXXO checkout counter (x: 220..370, y: 296..318, blocksBullets: true, blocksSight: false)
    expect(hasClearLine(295, 274, 295, 345, sightBlockRects)).toBe(true);
    expect(hasClearShot(295, 274, 295, 345, 14, 4, bulletBlockRects)).toBe(false);

    // Across OXXO bulletproof glass window (x: 260..420, y: 458..478)
    expect(hasClearLine(340, 420, 340, 520, sightBlockRects)).toBe(true);
    expect(hasClearShot(340, 420, 340, 520, 14, 4, bulletBlockRects)).toBe(false);

    // Corner-clip guard: center line grazing 1px past a wall corner must fail for radius 5 bullet
    const cornerWall: RectBounds[] = [{ x: 100, y: 100, w: 40, h: 40 }];
    expect(hasClearLine(60, 99, 180, 99, cornerWall)).toBe(true);
    expect(hasClearShot(60, 99, 180, 99, 14, 5, cornerWall)).toBe(false);

    // Muzzle buried inside cover fails clear shot
    expect(hasClearShot(92, 120, 180, 120, 14, 4, cornerWall)).toBe(false);

    // Clean open firing lane passes
    expect(hasClearShot(60, 70, 180, 70, 14, 5, cornerWall)).toBe(true);
  });

  it('routes cleanly around OXXO counters/glass and through dynamic doors when unlocked', () => {
    const zone = OXXO_LEVEL_DEFINITION.zones.oxxo_street_store;

    // 1) With barracks doors locked, inside-barracks enemy cannot path out into the storefront
    const locked = extractZoneRects(zone, {});
    const lockedGrid = new NavigationGrid(zone.width, zone.height, locked.solidWalls);
    expect(lockedGrid.findPath(400, 150, 460, 340, 13)).toEqual([]);

    // 2) Storefront path from outside glass (340, 520) around the bulletproof glass through entrance to (295, 345)
    const entryPath = lockedGrid.findPath(340, 520, 295, 345, 14);
    expect(entryPath.length).toBeGreaterThanOrEqual(2);
    let prev = { x: 340, y: 520 };
    for (const wp of entryPath) {
      expect(hasClearCorridor(prev.x, prev.y, wp.x, wp.y, 12, locked.solidWalls)).toBe(true);
      prev = wp;
    }

    // 3) Once east alley back door (68px wide!) unlocks, A* threads straight through it!
    const unlockedAlley = extractZoneRects(zone, { 'oxxo.backDoorUnlocked': true });
    const alleyGrid = new NavigationGrid(zone.width, zone.height, unlockedAlley.solidWalls);
    const alleyPath = alleyGrid.findPath(500, 150, 940, 150, 13);
    expect(alleyPath.length).toBeGreaterThanOrEqual(1);
    const tail = alleyPath[alleyPath.length - 1];
    expect(Math.hypot(tail.x - 940, tail.y - 150)).toBeLessThan(28);
  });

  it('routes around Grizzly Grotto bar counter/tables and Suites La Rosiere lobby doors', () => {
    // Grizzly Grotto: from west lobby entrance around bar counter & tables into Storage Room (75px door)
    const grottoZone = GROTTO_LEVEL_DEFINITION.zones.grotto_bar;
    const grottoRects = extractZoneRects(grottoZone, {});
    const grottoGrid = new NavigationGrid(grottoZone.width, grottoZone.height, grottoRects.solidWalls);
    const storagePath = grottoGrid.findPath(360, 500, 1040, 155, 14);
    expect(storagePath.length).toBeGreaterThanOrEqual(2);
    expect(Math.hypot(storagePath[storagePath.length - 1].x - 1040, storagePath[storagePath.length - 1].y - 155)).toBeLessThan(28);

    // Suites La Rosiere: front sliding door opens -> enemies path from lobby to street
    const suitesZone = SUITES_LEVEL_DEFINITION.zones.floor1_street_lobby;
    const suitesClosed = extractZoneRects(suitesZone, {});
    const suitesOpen = extractZoneRects(suitesZone, { 'suites.frontDoorUnlocked': true });
    const closedGrid = new NavigationGrid(suitesZone.width, suitesZone.height, suitesClosed.solidWalls);
    const openGrid = new NavigationGrid(suitesZone.width, suitesZone.height, suitesOpen.solidWalls);

    expect(closedGrid.findPath(450, 200, 450, 540, 14)).toEqual([]);
    const openPath = openGrid.findPath(450, 200, 450, 540, 14);
    expect(openPath.length).toBeGreaterThanOrEqual(1);
  });

  it('routes C208 Hunter & ENS smoothly across all 3 Notre Dame escape zones', () => {
    // 1) Sanctuary: C208 at High Altar (1100, 580) -> Pliskin directly behind stone balustrade (600, 580)
    const sanctZone = NOTRE_DAME_LEVEL_DEFINITION.zones.notre_dame_sanctuary;
    const sanctRects = extractZoneRects(sanctZone, { 'notreDame.draggingHouston': true });
    const sanctGrid = new NavigationGrid(sanctZone.width, sanctZone.height, sanctRects.solidWalls);
    const sanctPath = sanctGrid.findPath(1100, 580, 600, 580, 15);
    expect(sanctPath.length).toBeGreaterThanOrEqual(2); // must detour around balustrade!
    let prev = { x: 1100, y: 580 };
    for (const wp of sanctPath) {
      expect(hasClearCorridor(prev.x, prev.y, wp.x, wp.y, 13, sanctRects.solidWalls)).toBe(true);
      prev = wp;
    }

    // 2) Grand Nave: C208 behind Choir Gate (2050, 750) -> West Grand Portal (180, 750) weaving pews!
    const naveZone = NOTRE_DAME_LEVEL_DEFINITION.zones.notre_dame_nave;
    const naveRects = extractZoneRects(naveZone, {
      'notreDame.choirGateOpen': true,
      'notreDame.draggingHouston': true,
    });
    const naveGrid = new NavigationGrid(naveZone.width, naveZone.height, naveRects.solidWalls);
    const navePath = naveGrid.findPath(2050, 750, 180, 750, 15);
    expect(navePath.length).toBeGreaterThanOrEqual(2);
    expect(Math.hypot(navePath[navePath.length - 1].x - 180, navePath[navePath.length - 1].y - 750)).toBeLessThan(28);

    // 3) Parvis Plaza: C208 inside Grand Portal (2110, 700) -> Pont au Double (320, 700) around barricades!
    const plazaZone = NOTRE_DAME_LEVEL_DEFINITION.zones.notre_dame_plaza;
    const plazaRects = extractZoneRects(plazaZone, {
      'notreDame.plazaCleared': true,
      'notreDame.draggingHouston': true,
    });
    const plazaGrid = new NavigationGrid(plazaZone.width, plazaZone.height, plazaRects.solidWalls);
    const plazaPath = plazaGrid.findPath(2110, 700, 320, 700, 15);
    expect(plazaPath.length).toBeGreaterThanOrEqual(2);
    expect(Math.hypot(plazaPath[plazaPath.length - 1].x - 320, plazaPath[plazaPath.length - 1].y - 700)).toBeLessThan(28);
  });

  it('finds clean peeking positions around cover, pincer flanks, and wall-safe kiting steps', () => {
    const zone = OXXO_LEVEL_DEFINITION.zones.oxxo_street_store;
    const { solidWalls, bulletBlockRects } = extractZoneRects(zone);
    const grid = new NavigationGrid(zone.width, zone.height, solidWalls);

    // 1) Rifleman blocked behind OXXO counter -> findFiringPosition steps out to a verified clear shot!
    const peekPt = grid.findFiringPosition(295, 274, 295, 345, {
      bulletBlockRects,
      preferredRange: 195,
      visionRange: 480,
      projectileRadius: 4,
      muzzleOffset: 14,
      bodyRadius: 14,
      selfId: 'rifle_1',
      allies: [{ id: 'rifle_1', x: 295, y: 274 }],
    });
    expect(peekPt).not.toBeNull();
    expect(
      hasClearShot(peekPt!.x, peekPt!.y, 295, 345, 14, 4, bulletBlockRects),
    ).toBe(true);

    // 2) Flanker pincer split in open arena with central cover: chooses clear-shot wing away from ally
    const arenaWalls: RectBounds[] = [
      { x: 0, y: 0, w: 800, h: 24 },
      { x: 0, y: 576, w: 800, h: 24 },
      { x: 0, y: 0, w: 24, h: 600 },
      { x: 776, y: 0, w: 24, h: 600 },
      { x: 380, y: 250, w: 40, h: 100 },
    ];
    const arenaGrid = new NavigationGrid(800, 600, arenaWalls);
    const flankPt = arenaGrid.findFlankTarget(540, 300, 260, 300, {
      bulletBlockRects: arenaWalls,
      preferredRange: 140,
      visionRange: 500,
      projectileRadius: 4,
      muzzleOffset: 14,
      bodyRadius: 15,
      selfId: 'breacher_1',
      allies: [
        { id: 'breacher_1', x: 540, y: 300 },
        { id: 'ally_top', x: 400, y: 170 }, // ally already on north wing -> breacher prefers south!
      ],
      preferredSide: 1,
    });
    expect(flankPt).not.toBeNull();
    expect(hasClearShot(flankPt!.x, flankPt!.y, 260, 300, 14, 4, arenaWalls)).toBe(true);
    expect(flankPt!.y).toBeGreaterThan(300); // automatically took opposite south wing!

    // 3) Kiter backed into top-right corner (730, 70) with Pliskin pushing from (640, 150) -> never backs into wall!
    const kitePt = arenaGrid.findKiteStep(730, 70, 640, 150, arenaWalls, 16, 7, 14);
    expect(kitePt).not.toBeNull();
    expect(arenaGrid.isWalkableWorld(kitePt!.x, kitePt!.y)).toBe(true);
    expect(hasClearCorridor(730, 70, kitePt!.x, kitePt!.y, 14, arenaWalls)).toBe(true);
  });
});
