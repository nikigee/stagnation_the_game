import type { CampaignStateReader, LevelId } from '@/core/Types';

export interface MapVec2 {
  x: number;
  y: number;
}

export type DistrictBuildingStyle =
  | 'corporate_rings'
  | 'megatower'
  | 'skyscrapers'
  | 'historic_brick'
  | 'dense_pedestrian'
  | 'suburban_grid'
  | 'industrial'
  | 'marina_docks'
  | 'campus'
  | 'parkland'
  | 'studio_lots'
  | 'coastal_estates'
  | 'combat_zone';

export interface BaystateDistrict {
  id: string;
  name: string;
  shortLabel?: string;
  archetype: string;
  securityLevel: string;
  color: string;
  glowColor: string;
  labelPos: MapVec2;
  labelAngle?: number;
  polygon: MapVec2[];
  buildingStyle: DistrictBuildingStyle;
  description: string;
  seed: number;
}

export type RoadKind = 'highway' | 'skyway' | 'arterial' | 'street';

export interface BaystateRoad {
  id: string;
  name?: string;
  kind: RoadKind;
  color: string;
  width: number;
  points: MapVec2[];
  /** Whether animated live traffic dots traverse this road */
  hasTraffic?: boolean;
  trafficCount?: number;
}

export interface BaystateLandmark {
  id: string;
  name: string;
  districtId: string;
  x: number;
  y: number;
  color: string;
  minZoom: number;
  category: 'megacorp' | 'megatower' | 'market' | 'transit' | 'civic' | 'nightlife' | 'historic';
}

export interface HarborBeacon {
  id: string;
  x: number;
  y: number;
  color: string;
  phase: number;
  periodSec: number;
}

export interface NeighborStateRegion {
  id: string;
  name: string;
  labelPos: MapVec2;
  polygon: MapVec2[];
}

export interface BadlandsRegionDef {
  id: 'badlands' | 'cape_cod';
  name: string;
  archetype: string;
  securityLevel: string;
  color: string;
  labelPos: MapVec2;
  polygon: MapVec2[];
  contourLoops: MapVec2[][];
  highwayPoints: MapVec2[];
  islands?: MapVec2[][];
  description: string;
}

export interface BuildingFootprint {
  x: number;
  y: number;
  w: number;
  h: number;
  angle?: number;
  tall?: boolean;
  accent?: boolean;
}

export type BaystatePinType = 'main_mission' | 'side_gig' | 'bunker';

export interface BaystatePin {
  id: string;
  type: BaystatePinType;
  title: string;
  subtitle: string;
  districtId: string;
  x: number;
  y: number;
  description: string;
  actionLabel: string;
  targetLevelId?: LevelId;
  requiredFlag?: string;
  hideWhenFlag?: string;
  hasNewDialogue?: boolean;
  previewOnly?: boolean;
}

export interface BaystateMapContextOptions {
  debugPreview?: boolean;
  debugBunkerUnlocked?: boolean;
  debugHasNewChat?: boolean;
}

/**
 * Logical map dimensions matching story/baystatecity.png (2604 x 1768 -> 1.473 aspect ratio).
 * Covers the entire length of Massachusetts (~305 km west-to-east) as the World's First Megacity.
 */
export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 1086;
export const MEGACITY_WIDTH_KM = 305;

export const CORPORATE_CENTRE_ORIGIN = { x: 452, y: 608, outerRadius: 158 };
export const NEW_HARBOR_MEGATOWER_ORIGIN = { x: 1004, y: 364, radius: 68 };

function corporateArcPoints(startDeg: number, endDeg: number, steps: number): MapVec2[] {
  const pts: MapVec2[] = [];
  for (let i = 0; i <= steps; i++) {
    const deg = startDeg + ((endDeg - startDeg) * i) / steps;
    const rad = (deg * Math.PI) / 180;
    pts.push({
      x: Math.round(CORPORATE_CENTRE_ORIGIN.x + Math.cos(rad) * CORPORATE_CENTRE_ORIGIN.outerRadius),
      y: Math.round(CORPORATE_CENTRE_ORIGIN.y + Math.sin(rad) * CORPORATE_CENTRE_ORIGIN.outerRadius),
    });
  }
  return pts;
}

/**
 * Faithful outer Massachusetts state-line / coastal megacity silhouette traced from story/baystatecity.png.
 */
export const BAYSTATE_PERIMETER_POLY: MapVec2[] = [
  // Western state border (NY / Badlands edge)
  { x: 10, y: 178 },
  // Northern state border (NH/VT line)
  { x: 265, y: 184 },
  { x: 440, y: 192 },
  { x: 600, y: 198 },
  { x: 775, y: 204 },
  // Upper Marina & Cape Ann / East Marina peninsula
  { x: 822, y: 160 },
  { x: 858, y: 126 },
  { x: 868, y: 84 },
  { x: 912, y: 68 },
  { x: 958, y: 80 },
  { x: 992, y: 40 },
  { x: 1044, y: 16 },
  { x: 1094, y: 16 },
  { x: 1134, y: 38 },
  { x: 1146, y: 82 },
  { x: 1150, y: 138 },
  { x: 1178, y: 186 },
  { x: 1216, y: 228 },
  { x: 1252, y: 266 },
  { x: 1244, y: 318 },
  { x: 1196, y: 344 },
  { x: 1154, y: 360 },
  { x: 1122, y: 384 },
  // Boston Bay / New Harbor & Old Boston inlet
  { x: 1098, y: 422 },
  { x: 1044, y: 452 },
  { x: 1012, y: 492 },
  { x: 1014, y: 538 },
  { x: 978, y: 566 },
  { x: 950, y: 602 },
  { x: 966, y: 632 },
  { x: 942, y: 656 },
  { x: 938, y: 684 },
  { x: 996, y: 688 },
  { x: 1052, y: 676 },
  { x: 1128, y: 668 },
  { x: 1178, y: 680 },
  // Charter Hill / South Shore peninsula
  { x: 1212, y: 726 },
  { x: 1254, y: 770 },
  { x: 1290, y: 822 },
  { x: 1276, y: 868 },
  { x: 1252, y: 904 },
  { x: 1246, y: 932 },
  // South Coast drop into Combat Zone, Buzzards Bay & iconic Cape Cod hook
  { x: 1288, y: 960 },
  { x: 1344, y: 1006 },
  { x: 1374, y: 1076 },
  // Inner Cape Cod Bay shoreline curling east & north to Provincetown
  { x: 1412, y: 1106 },
  { x: 1478, y: 1126 },
  { x: 1546, y: 1118 },
  { x: 1582, y: 1084 },
  { x: 1584, y: 1022 },
  { x: 1564, y: 974 },
  { x: 1534, y: 958 },
  { x: 1514, y: 932 },
  { x: 1538, y: 912 },
  { x: 1578, y: 920 },
  // Outer Atlantic Cape Cod forearm curving south to Chatham & west along Nantucket Sound
  { x: 1618, y: 958 },
  { x: 1644, y: 1020 },
  { x: 1656, y: 1086 },
  { x: 1638, y: 1142 },
  { x: 1592, y: 1170 },
  { x: 1516, y: 1188 },
  { x: 1422, y: 1198 },
  { x: 1334, y: 1188 },
  // Buzzards Bay / South Coast heading west back to the Rhode Island border
  { x: 1264, y: 1168 },
  { x: 1196, y: 1148 },
  { x: 1124, y: 1174 },
  { x: 1046, y: 1158 },
  { x: 964, y: 1172 },
  { x: 878, y: 1154 },
  { x: 796, y: 1166 },
  { x: 726, y: 1152 },
  { x: 696, y: 1076 },
  // Southern state border notch (RI / CT border line)
  { x: 696, y: 916 },
  { x: 485, y: 916 },
  { x: 176, y: 916 },
  { x: 10, y: 916 },
];

/**
 * Subtle bathymetry / offshore contour polylines radiating east into Massachusetts Bay & around Cape Cod.
 */
export const OCEAN_CONTOUR_LINES: MapVec2[][] = [
  [
    { x: 1176, y: 12 },
    { x: 1206, y: 108 },
    { x: 1254, y: 194 },
    { x: 1304, y: 266 },
    { x: 1292, y: 342 },
    { x: 1202, y: 392 },
    { x: 1138, y: 454 },
    { x: 1068, y: 506 },
    { x: 1054, y: 578 },
    { x: 1018, y: 632 },
    { x: 1142, y: 630 },
    { x: 1228, y: 678 },
    { x: 1302, y: 752 },
    { x: 1344, y: 828 },
    { x: 1334, y: 918 },
    { x: 1414, y: 998 },
    { x: 1492, y: 1058 },
    { x: 1528, y: 1028 },
    { x: 1476, y: 944 },
    { x: 1516, y: 868 },
    { x: 1624, y: 886 },
    { x: 1696, y: 994 },
    { x: 1702, y: 1146 },
    { x: 1620, y: 1244 },
  ],
  [
    { x: 1248, y: 12 },
    { x: 1284, y: 122 },
    { x: 1346, y: 224 },
    { x: 1382, y: 318 },
    { x: 1324, y: 406 },
    { x: 1224, y: 472 },
    { x: 1146, y: 544 },
    { x: 1152, y: 598 },
    { x: 1264, y: 634 },
    { x: 1364, y: 726 },
    { x: 1428, y: 822 },
    { x: 1546, y: 816 },
    { x: 1676, y: 868 },
    { x: 1756, y: 1010 },
    { x: 1754, y: 1196 },
  ],
  [
    { x: 1352, y: 12 },
    { x: 1398, y: 146 },
    { x: 1468, y: 278 },
    { x: 1482, y: 392 },
    { x: 1384, y: 492 },
    { x: 1348, y: 584 },
    { x: 1456, y: 682 },
    { x: 1608, y: 766 },
    { x: 1754, y: 868 },
    { x: 1830, y: 1094 },
  ],
];

/**
 * Baystate Lake (inside Lake Park, SW of Corporate Centre) and its central island.
 */
export const BAYSTATE_LAKE_POLY: MapVec2[] = [
  { x: 238, y: 816 },
  { x: 262, y: 786 },
  { x: 312, y: 778 },
  { x: 368, y: 792 },
  { x: 406, y: 822 },
  { x: 416, y: 862 },
  { x: 382, y: 888 },
  { x: 320, y: 894 },
  { x: 264, y: 878 },
  { x: 236, y: 848 },
];

export const BAYSTATE_LAKE_ISLAND_POLY: MapVec2[] = [
  { x: 306, y: 826 },
  { x: 334, y: 820 },
  { x: 352, y: 834 },
  { x: 344, y: 852 },
  { x: 314, y: 854 },
  { x: 298, y: 840 },
];

/**
 * Charles River cutting through historic Old Boston out into Boston Bay.
 */
export const CHARLES_RIVER_PATH: MapVec2[] = [
  { x: 754, y: 598 },
  { x: 792, y: 574 },
  { x: 834, y: 556 },
  { x: 874, y: 562 },
  { x: 912, y: 554 },
  { x: 956, y: 540 },
  { x: 1004, y: 516 },
];

/**
 * The Badlands — the desolate rural western half of Massachusetts stretching from Baystate City's
 * western perimeter wall all the way to the New York border. Sparse topographic terrain, zero city clutter.
 */
export const BADLANDS_REGION: BadlandsRegionDef = {
  id: 'badlands',
  name: 'THE BADLANDS',
  archetype: 'WESTERN MASSACHUSETTS WASTES',
  securityLevel: 'NONE // UNINCORPORATED',
  color: '#c2845a',
  labelPos: { x: -215, y: 530 },
  polygon: [
    { x: -430, y: 168 },
    { x: 10, y: 178 },
    { x: 10, y: 916 },
    { x: -448, y: 916 },
    { x: -464, y: 542 },
  ],
  contourLoops: [
    // Berkshire / Western hills faint topographic rings
    [
      { x: -378, y: 274 },
      { x: -292, y: 248 },
      { x: -210, y: 286 },
      { x: -236, y: 354 },
      { x: -346, y: 358 },
      { x: -396, y: 318 },
    ],
    [
      { x: -348, y: 292 },
      { x: -288, y: 276 },
      { x: -254, y: 306 },
      { x: -282, y: 332 },
      { x: -342, y: 326 },
    ],
    [
      { x: -382, y: 632 },
      { x: -268, y: 604 },
      { x: -162, y: 658 },
      { x: -178, y: 768 },
      { x: -296, y: 814 },
      { x: -396, y: 742 },
    ],
    [
      { x: -332, y: 668 },
      { x: -254, y: 652 },
      { x: -212, y: 702 },
      { x: -258, y: 758 },
      { x: -338, y: 734 },
    ],
    [
      { x: -145, y: 454 },
      { x: -64, y: 434 },
      { x: -28, y: 492 },
      { x: -78, y: 556 },
      { x: -158, y: 526 },
    ],
  ],
  highwayPoints: [
    { x: 10, y: 384 },
    { x: -115, y: 392 },
    { x: -262, y: 416 },
    { x: -456, y: 434 },
  ],
  description:
    'Beyond Baystate City’s western perimeter wall, the rest of Massachusetts stretches out into scorched farmland, dead towns, and empty highway running clear to the New York state line.',
};

/**
 * Cape Cod & South Coast Outlands — the hooked southeastern tip of Massachusetts beyond the Combat Zone,
 * half-submerged and battered after the 2050s Arctic sea rise, plus Martha's Vineyard & Nantucket remnants.
 */
export const CAPE_COD_OUTLANDS: BadlandsRegionDef = {
  id: 'cape_cod',
  name: 'CAPE COD // FLOODED OUTLANDS',
  archetype: 'SUBMERGED COASTAL WASTES',
  securityLevel: 'NONE // UNINCORPORATED',
  color: '#c2845a',
  labelPos: { x: 1472, y: 1054 },
  polygon: [
    { x: 1374, y: 1076 },
    { x: 1412, y: 1106 },
    { x: 1478, y: 1126 },
    { x: 1546, y: 1118 },
    { x: 1582, y: 1084 },
    { x: 1584, y: 1022 },
    { x: 1564, y: 974 },
    { x: 1534, y: 958 },
    { x: 1514, y: 932 },
    { x: 1538, y: 912 },
    { x: 1578, y: 920 },
    { x: 1618, y: 958 },
    { x: 1644, y: 1020 },
    { x: 1656, y: 1086 },
    { x: 1638, y: 1142 },
    { x: 1592, y: 1170 },
    { x: 1516, y: 1188 },
    { x: 1422, y: 1198 },
    { x: 1334, y: 1188 },
    { x: 1264, y: 1168 },
    { x: 1196, y: 1148 },
    { x: 1124, y: 1174 },
    { x: 1046, y: 1158 },
    { x: 964, y: 1172 },
    { x: 878, y: 1154 },
    { x: 796, y: 1166 },
    { x: 726, y: 1152 },
    { x: 696, y: 1076 },
  ],
  contourLoops: [
    [
      { x: 1396, y: 1134 },
      { x: 1492, y: 1146 },
      { x: 1574, y: 1138 },
      { x: 1602, y: 1154 },
      { x: 1494, y: 1174 },
      { x: 1384, y: 1164 },
    ],
    [
      { x: 1606, y: 988 },
      { x: 1626, y: 1046 },
      { x: 1624, y: 1106 },
      { x: 1602, y: 1094 },
      { x: 1602, y: 1024 },
    ],
    [
      { x: 845, y: 1104 },
      { x: 975, y: 1108 },
      { x: 1095, y: 1114 },
      { x: 1042, y: 1142 },
      { x: 868, y: 1136 },
    ],
  ],
  highwayPoints: [
    { x: 1292, y: 1076 },
    { x: 1392, y: 1148 },
    { x: 1554, y: 1154 },
    { x: 1622, y: 1072 },
    { x: 1572, y: 946 },
  ],
  islands: [
    // Martha's Vineyard remnant
    [
      { x: 1286, y: 1236 },
      { x: 1334, y: 1220 },
      { x: 1378, y: 1238 },
      { x: 1358, y: 1266 },
      { x: 1304, y: 1262 },
    ],
    // Nantucket remnant
    [
      { x: 1502, y: 1252 },
      { x: 1544, y: 1244 },
      { x: 1576, y: 1258 },
      { x: 1554, y: 1276 },
      { x: 1510, y: 1270 },
    ],
  ],
  description:
    'The hooked southeastern tip of Massachusetts beyond the Combat Zone—half-submerged after the 2050s sea rise into rusted seawalls, abandoned beach towns, and smuggler coves.',
};

/**
 * Neighboring US States rendered as muted grey out-of-bounds territories framing Massachusetts.
 */
export const NEIGHBOR_STATES: NeighborStateRegion[] = [
  {
    id: 'state_vermont',
    name: 'VERMONT',
    labelPos: { x: 86, y: 58 },
    polygon: [
      { x: -455, y: -1200 },
      { x: 495, y: -1200 },
      { x: 446, y: -110 },
      { x: 426, y: 66 },
      { x: 438, y: 192 },
      { x: 265, y: 184 },
      { x: 10, y: 178 },
      { x: -430, y: 168 },
    ],
  },
  {
    id: 'state_new_hampshire',
    name: 'NEW HAMPSHIRE',
    labelPos: { x: 706, y: 56 },
    polygon: [
      { x: 495, y: -1200 },
      { x: 1380, y: -1200 },
      { x: 1210, y: -480 },
      { x: 1126, y: -210 },
      { x: 1084, y: -102 },
      { x: 1044, y: 16 },
      { x: 992, y: 40 },
      { x: 958, y: 80 },
      { x: 912, y: 68 },
      { x: 868, y: 84 },
      { x: 858, y: 126 },
      { x: 822, y: 160 },
      { x: 775, y: 204 },
      { x: 600, y: 198 },
      { x: 438, y: 192 },
      { x: 426, y: 66 },
      { x: 446, y: -110 },
    ],
  },
  {
    id: 'state_new_york',
    name: 'NEW YORK',
    labelPos: { x: -645, y: 540 },
    polygon: [
      { x: -2400, y: -1200 },
      { x: -455, y: -1200 },
      { x: -430, y: 168 },
      { x: -464, y: 542 },
      { x: -448, y: 916 },
      { x: -462, y: 1440 },
      { x: -680, y: 1620 },
      { x: -2400, y: 2200 },
    ],
  },
  {
    id: 'state_connecticut',
    name: 'CONNECTICUT',
    labelPos: { x: -14, y: 1046 },
    polygon: [
      { x: -448, y: 916 },
      { x: 10, y: 916 },
      { x: 176, y: 916 },
      { x: 448, y: 916 },
      { x: 448, y: 1188 },
      { x: 428, y: 1365 },
      { x: 120, y: 1396 },
      { x: -190, y: 1445 },
      { x: -462, y: 1440 },
    ],
  },
  {
    id: 'state_rhode_island',
    name: 'RHODE ISLAND',
    labelPos: { x: 572, y: 1034 },
    polygon: [
      { x: 448, y: 916 },
      { x: 696, y: 916 },
      { x: 696, y: 1076 },
      { x: 726, y: 1152 },
      { x: 696, y: 1244 },
      { x: 642, y: 1286 },
      { x: 598, y: 1262 },
      { x: 562, y: 1316 },
      { x: 492, y: 1346 },
      { x: 428, y: 1365 },
      { x: 448, y: 1188 },
    ],
  },
];

/**
 * All 21 Baystate City districts (19 named districts + Corporate Centre + Combat Zone & Outlands).
 * Polygons match the exact borders & layout of story/baystatecity.png.
 */
export const BAYSTATE_DISTRICTS: BaystateDistrict[] = [
  {
    id: 'eurozone',
    name: 'EUROZONE',
    archetype: 'DIPLOMATIC & TRADE ENCLAVE',
    securityLevel: 'HIGH // PRIVATE CONTRACT',
    color: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.35)',
    labelPos: { x: 126, y: 282 },
    polygon: [
      { x: 10, y: 178 },
      { x: 262, y: 184 },
      { x: 262, y: 384 },
      { x: 10, y: 384 },
    ],
    buildingStyle: 'industrial',
    description:
      'European trade missions, customs depots, and fortified foreign-corp compounds guarding the western highway out to the Badlands.',
    seed: 101,
  },
  {
    id: 'northside',
    name: 'NORTHSIDE DISTRICT',
    archetype: 'INDUSTRIAL & TRANSIT SPRAWL',
    securityLevel: 'MODERATE // BCPD PATROL',
    color: '#60a5fa',
    glowColor: 'rgba(96, 165, 250, 0.35)',
    labelPos: { x: 350, y: 284 },
    polygon: [
      { x: 262, y: 184 },
      { x: 438, y: 192 },
      { x: 438, y: 392 },
      { x: 262, y: 384 },
    ],
    buildingStyle: 'industrial',
    description:
      'Aging concrete residential stacks, freight spurs, and commuter arterial junctions packing the northern edge of the megacity.',
    seed: 102,
  },
  {
    id: 'concord',
    name: 'CONCORD',
    archetype: 'ABSORBED HISTORIC SECTOR',
    securityLevel: 'MODERATE // CORPORATE LEASE',
    color: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.35)',
    labelPos: { x: 516, y: 288 },
    polygon: [
      { x: 438, y: 192 },
      { x: 598, y: 198 },
      { x: 598, y: 398 },
      { x: 438, y: 392 },
    ],
    buildingStyle: 'suburban_grid',
    description:
      'Once a quiet colonial Massachusetts town—long since paved over by commuter rail yards, mid-rise office blocks, and regional data vaults.',
    seed: 103,
  },
  {
    id: 'lexington',
    name: 'LEXINGTON',
    archetype: 'COMMERCIAL & WAREHOUSE GRID',
    securityLevel: 'LOW-MODERATE // CONTESTED',
    color: '#818cf8',
    glowColor: 'rgba(129, 140, 248, 0.35)',
    labelPos: { x: 694, y: 294 },
    polygon: [
      { x: 598, y: 198 },
      { x: 782, y: 204 },
      { x: 786, y: 404 },
      { x: 598, y: 398 },
    ],
    buildingStyle: 'industrial',
    description:
      'Dense commercial strip wedged between Concord and the harbors. Shuttered warehouses and back-alley garages hide old gang turf and off-the-books meetings.',
    seed: 104,
  },
  {
    id: 'upper_marina',
    name: 'UPPER MARINA',
    archetype: 'NORTHERN HARBOR APPROACH',
    securityLevel: 'MODERATE // PORT AUTHORITY',
    color: '#22d3ee',
    glowColor: 'rgba(34, 211, 238, 0.35)',
    labelPos: { x: 882, y: 196 },
    polygon: [
      { x: 782, y: 204 },
      { x: 822, y: 160 },
      { x: 858, y: 126 },
      { x: 868, y: 84 },
      { x: 912, y: 68 },
      { x: 958, y: 80 },
      { x: 994, y: 248 },
      { x: 884, y: 292 },
      { x: 784, y: 292 },
    ],
    buildingStyle: 'marina_docks',
    description:
      'Elevated waterfront causeways, automated container slips, and cramped port-worker tenements feeding the East Marina peninsula.',
    seed: 105,
  },
  {
    id: 'east_marina',
    name: 'EAST MARINA',
    archetype: 'DEEPWATER PORT & PIERS',
    securityLevel: 'LOW-MODERATE // SMUGGLER TRAFFIC',
    color: '#2dd4bf',
    glowColor: 'rgba(45, 212, 191, 0.35)',
    labelPos: { x: 1086, y: 162 },
    polygon: [
      { x: 958, y: 80 },
      { x: 992, y: 40 },
      { x: 1044, y: 16 },
      { x: 1094, y: 16 },
      { x: 1134, y: 38 },
      { x: 1146, y: 82 },
      { x: 1150, y: 138 },
      { x: 1178, y: 186 },
      { x: 1216, y: 228 },
      { x: 1252, y: 266 },
      { x: 1244, y: 318 },
      { x: 1196, y: 344 },
      { x: 1122, y: 332 },
      { x: 1048, y: 268 },
      { x: 994, y: 248 },
    ],
    buildingStyle: 'marina_docks',
    description:
      'Sprawling Atlantic headland of drydocks, neon piers, all-night diners, and sea-cargo yards where anything can slip past customs for the right bribe.',
    seed: 106,
  },
  {
    id: 'new_harbor',
    name: 'NEW HARBOR AREA',
    archetype: 'MEGATOWER ARCOLOGY ZONE',
    securityLevel: 'HIGH // PRIVATE TOWER SEC',
    color: '#e879f9',
    glowColor: 'rgba(232, 121, 249, 0.42)',
    labelPos: { x: 1004, y: 288 },
    polygon: [
      { x: 884, y: 292 },
      { x: 994, y: 248 },
      { x: 1048, y: 268 },
      { x: 1122, y: 332 },
      { x: 1154, y: 360 },
      { x: 1122, y: 384 },
      { x: 1098, y: 422 },
      { x: 1044, y: 452 },
      { x: 966, y: 448 },
      { x: 888, y: 404 },
    ],
    buildingStyle: 'megatower',
    description:
      'Dominated by the New Harbor Megatower—a glittering, self-contained vertical city over the bay hosting virtually every shop, market, and brand imaginable.',
    seed: 107,
  },
  {
    id: 'westhill',
    name: 'WESTHILL',
    archetype: 'MID-TIER RESIDENTIAL LOOP',
    securityLevel: 'MODERATE-HIGH // GATED',
    color: '#60a5fa',
    glowColor: 'rgba(96, 165, 250, 0.38)',
    labelPos: { x: 212, y: 467 },
    polygon: [
      { x: 92, y: 442 },
      { x: 332, y: 442 },
      { x: 332, y: 492 },
      { x: 92, y: 492 },
    ],
    buildingStyle: 'suburban_grid',
    description:
      'Enclosed residential loop rising between Suburb A and Suburb B, housing mid-level corporate analysts commuting into Corporate Centre.',
    seed: 108,
  },
  {
    id: 'suburb_b',
    name: 'SUBURB B',
    archetype: 'OUTER HAB-BLOCK GRID',
    securityLevel: 'LOW-MODERATE // THIN PATROL',
    color: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.32)',
    labelPos: { x: 88, y: 572 },
    polygon: [
      { x: 10, y: 384 },
      { x: 174, y: 384 },
      { x: 174, y: 442 },
      { x: 92, y: 442 },
      { x: 92, y: 492 },
      { x: 174, y: 492 },
      { x: 174, y: 694 },
      { x: 10, y: 694 },
    ],
    buildingStyle: 'suburban_grid',
    description:
      'Endless prefab concrete housing blocks stretching clear to the western Massachusetts border wall, where the megacity meets the Badlands dust.',
    seed: 109,
  },
  {
    id: 'suburb_a',
    name: 'SUBURB A',
    archetype: 'INNER COMMUTER SUBURBS',
    securityLevel: 'MODERATE // CORPORATE BUFFER',
    color: '#60a5fa',
    glowColor: 'rgba(96, 165, 250, 0.36)',
    labelPos: { x: 244, y: 562 },
    polygon: [
      { x: 174, y: 384 },
      { x: 262, y: 384 },
      { x: 438, y: 392 },
      ...corporateArcPoints(-90, -213, 12),
      { x: 174, y: 694 },
      { x: 174, y: 492 },
      { x: 332, y: 492 },
      { x: 332, y: 442 },
      { x: 174, y: 442 },
    ],
    buildingStyle: 'suburban_grid',
    description:
      'Orderly residential blocks wrapping cleanly around the northwestern edge of Corporate Centre—quiet on the surface, surveilled on every corner.',
    seed: 110,
  },
  {
    id: 'bank_block',
    name: 'BANK BLOCK',
    archetype: 'FINANCIAL VAULT SECTOR',
    securityLevel: 'MAXIMUM // CORP HIGHSEC',
    color: '#fbbf24',
    glowColor: 'rgba(251, 191, 36, 0.42)',
    labelPos: { x: 566, y: 442 },
    polygon: [
      { x: 438, y: 392 },
      { x: 616, y: 398 },
      { x: 648, y: 486 },
      { x: 672, y: 574 },
      { x: 656, y: 668 },
      { x: 618, y: 718 },
      ...corporateArcPoints(42, -90, 12),
    ],
    buildingStyle: 'skyscrapers',
    description:
      'Armored clearinghouses, credit exchanges, and private bullion towers wrapping the eastern arc of Corporate Centre from the northern highway down to Japantown.',
    seed: 111,
  },
  {
    id: 'corporate_centre',
    name: 'CORPORATE CENTRE',
    archetype: 'MEGACORP FORTRESS CORE',
    securityLevel: 'MAXIMUM // NANODIGITAL & HIGHSEC',
    color: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.48)',
    labelPos: { x: 452, y: 646 },
    polygon: Array.from({ length: 32 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2;
      return {
        x: Math.round(CORPORATE_CENTRE_ORIGIN.x + Math.cos(a) * CORPORATE_CENTRE_ORIGIN.outerRadius),
        y: Math.round(CORPORATE_CENTRE_ORIGIN.y + Math.sin(a) * CORPORATE_CENTRE_ORIGIN.outerRadius),
      };
    }),
    buildingStyle: 'corporate_rings',
    description:
      'Concentric golden fortress of skyscraper spires and executive plazas—crowned at its core by NanoDigital’s towering global headquarters.',
    seed: 112,
  },
  {
    id: 'medical_center',
    name: 'MEDICAL CENTER',
    archetype: 'HIGH-DENSITY SKYSCRAPER CORE',
    securityLevel: 'HIGH // TRAUMA & BCPD',
    color: '#a855f7',
    glowColor: 'rgba(168, 85, 247, 0.42)',
    labelPos: { x: 742, y: 598 },
    labelAngle: 1.05,
    polygon: [
      { x: 616, y: 398 },
      { x: 766, y: 404 },
      { x: 806, y: 688 },
      { x: 686, y: 696 },
      { x: 618, y: 718 },
      { x: 656, y: 668 },
      { x: 672, y: 574 },
      { x: 648, y: 486 },
    ],
    buildingStyle: 'skyscrapers',
    description:
      'The crowded neon skyscraper heart of Baystate City and hub of the Skyway network. Tight security, gritty alleys, solos, netrunners, and endless trauma clinics.',
    seed: 113,
  },
  {
    id: 'old_boston',
    name: 'OLD BOSTON',
    archetype: 'HISTORIC DECAYING WATERFRONT',
    securityLevel: 'LOW // DANGEROUS AT NIGHT',
    color: '#c084fc',
    glowColor: 'rgba(192, 132, 252, 0.38)',
    labelPos: { x: 868, y: 500 },
    labelAngle: 0.72,
    polygon: [
      { x: 766, y: 404 },
      { x: 786, y: 404 },
      { x: 784, y: 292 },
      { x: 884, y: 292 },
      { x: 888, y: 404 },
      { x: 966, y: 448 },
      { x: 1044, y: 452 },
      { x: 1012, y: 492 },
      { x: 1014, y: 538 },
      { x: 978, y: 566 },
      { x: 950, y: 602 },
      { x: 966, y: 632 },
      { x: 942, y: 656 },
      { x: 938, y: 684 },
      { x: 806, y: 688 },
    ],
    buildingStyle: 'historic_brick',
    description:
      'Weathered brick blocks, stone walkways, and lantern-lit streets straddling the Charles River—caught forgotten between Medical Center and the New Harbor Megatower.',
    seed: 114,
  },
  {
    id: 'bcu',
    name: 'B.C.U',
    archetype: 'UNIVERSITY & BIOTECH CAMPUS',
    securityLevel: 'MODERATE-HIGH // CAMPUS SEC',
    color: '#14b8a6',
    glowColor: 'rgba(20, 184, 166, 0.38)',
    labelPos: { x: 88, y: 806 },
    polygon: [
      { x: 10, y: 694 },
      { x: 174, y: 694 },
      { x: 174, y: 916 },
      { x: 10, y: 916 },
    ],
    buildingStyle: 'campus',
    description:
      'Baystate City University—sprawling academic quadrangles, corporate-funded biotech labs, and crowded student housing anchoring the southwest corner.',
    seed: 115,
  },
  {
    id: 'lake_park',
    name: 'LAKE PARK',
    archetype: 'WATERFRONT GREENBELT',
    securityLevel: 'MODERATE // PUBLIC PATROL',
    color: '#2dd4bf',
    glowColor: 'rgba(45, 212, 191, 0.36)',
    labelPos: { x: 318, y: 760 },
    polygon: [
      { x: 174, y: 694 },
      ...corporateArcPoints(147, 90, 8),
      { x: 504, y: 916 },
      { x: 174, y: 916 },
    ],
    buildingStyle: 'parkland',
    description:
      'A rare pocket of open water and artificial parkland wrapping around Baystate Lake, separating the university from the noise of Corporate Centre.',
    seed: 116,
  },
  {
    id: 'japantown',
    name: 'JAPANTOWN',
    archetype: 'COMMERCIAL & NIGHTLIFE ENCLAVE',
    securityLevel: 'MODERATE-HIGH // LOCAL CLOUT',
    color: '#fb7185',
    glowColor: 'rgba(251, 113, 133, 0.4)',
    labelPos: { x: 590, y: 822 },
    labelAngle: 0.78,
    polygon: [
      ...corporateArcPoints(90, 42, 7),
      { x: 618, y: 718 },
      { x: 686, y: 696 },
      { x: 686, y: 916 },
      { x: 504, y: 916 },
    ],
    buildingStyle: 'dense_pedestrian',
    description:
      'Tightly packed arcades, gleaming corporate satellite towers, and neon side streets hugging Corporate Centre’s southeastern perimeter.',
    seed: 117,
  },
  {
    id: 'little_china',
    name: 'LITTLE CHINA',
    archetype: 'OLD MARKETS & PEDESTRIAN QUARTER',
    securityLevel: 'LOW // TONG INFLUENCE',
    color: '#f43f8e',
    glowColor: 'rgba(244, 63, 142, 0.46)',
    labelPos: { x: 748, y: 734 },
    polygon: [
      { x: 686, y: 696 },
      { x: 806, y: 688 },
      { x: 806, y: 916 },
      { x: 686, y: 916 },
    ],
    buildingStyle: 'dense_pedestrian',
    description:
      'Some of the oldest pre-corporate buildings in Baystate City—pedestrian-only blocks split by 22nd Street, home to Hong Kong Market, BCPD HQ, and Weng Fang Tong turf.',
    seed: 118,
  },
  {
    id: 'studio_city',
    name: 'STUDIO CITY',
    archetype: 'CORPORATE MEDIA ENCLAVE',
    securityLevel: 'HIGH // NBCUNIVERSAL SEC',
    color: '#d946ef',
    glowColor: 'rgba(217, 70, 239, 0.4)',
    labelPos: { x: 938, y: 794 },
    polygon: [
      { x: 806, y: 688 },
      { x: 938, y: 684 },
      { x: 996, y: 688 },
      { x: 1068, y: 676 },
      { x: 1068, y: 916 },
      { x: 806, y: 916 },
    ],
    buildingStyle: 'studio_lots',
    description:
      'Formerly Quincy—leased for fifty years by NBCUniversal after Disney took Hollywood. Heavy private security guards sprawling film lots right above the Combat Zone.',
    seed: 119,
  },
  {
    id: 'charter_hill',
    name: 'CHARTER HILL',
    archetype: 'COASTAL LUXURY PENINSULA',
    securityLevel: 'HIGH // PRIVATE ESTATES',
    color: '#fbbf24',
    glowColor: 'rgba(251, 191, 36, 0.4)',
    labelPos: { x: 1172, y: 842 },
    polygon: [
      { x: 1068, y: 676 },
      { x: 1128, y: 668 },
      { x: 1178, y: 680 },
      { x: 1212, y: 726 },
      { x: 1254, y: 770 },
      { x: 1290, y: 822 },
      { x: 1276, y: 868 },
      { x: 1252, y: 904 },
      { x: 1246, y: 916 },
      { x: 1068, y: 916 },
    ],
    buildingStyle: 'coastal_estates',
    description:
      'Upscale cliffside hotels, casinos, and manicured estates overlooking Massachusetts Bay—insulated by checkpoints from Studio City and the southern border.',
    seed: 120,
  },
  {
    id: 'combat_zone',
    name: 'COMBAT ZONE & OUTLANDS',
    shortLabel: 'TO COMBAT ZONE & OUTLANDS',
    archetype: 'UNPOLICED BORDERLAND',
    securityLevel: 'NONE // ENTER AT OWN RISK',
    color: '#ff2a4b',
    glowColor: 'rgba(255, 42, 75, 0.46)',
    labelPos: { x: 1020, y: 1018 },
    polygon: [
      { x: 696, y: 916 },
      { x: 1246, y: 916 },
      { x: 1246, y: 932 },
      { x: 1288, y: 960 },
      { x: 1344, y: 1006 },
      { x: 1374, y: 1076 },
      { x: 696, y: 1076 },
    ],
    buildingStyle: 'combat_zone',
    description:
      'Lawless southern sprawl beyond the corporate perimeter wall—black-market chop shops, burned-out blocks, and turf wars BCPD refuses to enter.',
    seed: 121,
  },
];

export const BAYSTATE_DISTRICTS_BY_ID: Record<string, BaystateDistrict> = Object.fromEntries(
  BAYSTATE_DISTRICTS.map((d) => [d.id, d]),
);

/**
 * Major highways, elevated Skyway transit corridor, and district arterials traced from baystatecity.png.
 */
export const BAYSTATE_ROADS: BaystateRoad[] = [
  // Main East-West Highway from Badlands border -> Northside -> Bank Block -> Medical Center -> New Harbor
  {
    id: 'hw_west_east',
    name: 'I-90 MEGACITY ARTERIAL',
    kind: 'highway',
    color: '#38bdf8',
    width: 3.4,
    hasTraffic: true,
    trafficCount: 10,
    points: [
      { x: 10, y: 384 },
      { x: 262, y: 384 },
      { x: 438, y: 392 },
      { x: 598, y: 398 },
      { x: 766, y: 404 },
      { x: 888, y: 404 },
      { x: 964, y: 376 },
    ],
  },
  // Western North-South Expressway (Eurozone/Suburb B/BCU spine)
  {
    id: 'hw_west_ns',
    name: 'WESTERN PERIMETER EXPRESSWAY',
    kind: 'highway',
    color: '#38bdf8',
    width: 3.0,
    hasTraffic: true,
    trafficCount: 7,
    points: [
      { x: 174, y: 182 },
      { x: 174, y: 384 },
      { x: 174, y: 506 },
      { x: 174, y: 694 },
      { x: 174, y: 916 },
    ],
  },
  // Central Spine: Concord/Lexington -> Medical Center -> Little China (22nd Street) -> Combat Zone
  {
    id: 'hw_central_22nd',
    name: '22ND STREET CORRIDOR',
    kind: 'highway',
    color: '#38bdf8',
    width: 3.2,
    hasTraffic: true,
    trafficCount: 9,
    points: [
      { x: 598, y: 198 },
      { x: 616, y: 398 },
      { x: 652, y: 486 },
      { x: 716, y: 574 },
      { x: 748, y: 688 },
      { x: 748, y: 916 },
      { x: 748, y: 1076 },
    ],
  },
  // Elevated Skyway: Corporate Centre -> Medical Center -> Old Boston -> New Harbor Megatower -> East Marina
  {
    id: 'skyway_core',
    name: 'BAYSTATE SKYWAY',
    kind: 'skyway',
    color: '#00f0ff',
    width: 3.8,
    hasTraffic: true,
    trafficCount: 11,
    points: [
      { x: 562, y: 544 },
      { x: 668, y: 514 },
      { x: 774, y: 482 },
      { x: 874, y: 446 },
      { x: 966, y: 396 },
      { x: 1004, y: 364 },
      { x: 1028, y: 244 },
      { x: 1068, y: 120 },
    ],
  },
  // Southern Beltway separating core south districts from Combat Zone
  {
    id: 'hw_south_beltway',
    name: 'SOUTH BORDER BELTWAY',
    kind: 'highway',
    color: '#38bdf8',
    width: 3.2,
    hasTraffic: true,
    trafficCount: 8,
    points: [
      { x: 504, y: 916 },
      { x: 686, y: 916 },
      { x: 806, y: 916 },
      { x: 1068, y: 916 },
      { x: 1246, y: 916 },
    ],
  },
  // East Marina Causeway
  {
    id: 'art_marina_causeway',
    name: 'HARBOR CAUSEWAY',
    kind: 'arterial',
    color: '#22d3ee',
    width: 2.6,
    hasTraffic: true,
    trafficCount: 5,
    points: [
      { x: 942, y: 80 },
      { x: 994, y: 190 },
      { x: 1064, y: 276 },
      { x: 1152, y: 344 },
    ],
  },
  // Westhill Ring Loop
  {
    id: 'art_westhill_loop',
    kind: 'arterial',
    color: '#60a5fa',
    width: 2.2,
    points: [
      { x: 92, y: 442 },
      { x: 332, y: 442 },
      { x: 332, y: 492 },
      { x: 92, y: 492 },
      { x: 92, y: 442 },
    ],
  },
  // Mid-North Vertical Connector (Northside/Concord to Corporate Centre)
  {
    id: 'art_north_corp',
    kind: 'arterial',
    color: '#38bdf8',
    width: 2.4,
    hasTraffic: true,
    trafficCount: 4,
    points: [
      { x: 438, y: 192 },
      { x: 438, y: 392 },
      { x: 452, y: 450 },
    ],
  },
  // Corporate Centre Radial Spokes (SE to Japantown, SW to Lake Park, W to Suburb A, NE to Bank Block)
  {
    id: 'art_corp_se',
    kind: 'arterial',
    color: '#f59e0b',
    width: 2.4,
    points: [
      { x: 556, y: 724 },
      { x: 636, y: 826 },
      { x: 686, y: 916 },
    ],
  },
  {
    id: 'art_corp_w',
    kind: 'arterial',
    color: '#f59e0b',
    width: 2.2,
    points: [
      { x: 10, y: 694 },
      { x: 312, y: 694 },
    ],
  },
  // Old Boston / Studio City / Charter Hill Coastal Avenue
  {
    id: 'art_south_coast',
    kind: 'arterial',
    color: '#a855f7',
    width: 2.5,
    hasTraffic: true,
    trafficCount: 5,
    points: [
      { x: 766, y: 404 },
      { x: 806, y: 688 },
      { x: 806, y: 916 },
    ],
  },
  {
    id: 'art_studio_charter',
    kind: 'arterial',
    color: '#d946ef',
    width: 2.4,
    hasTraffic: true,
    trafficCount: 4,
    points: [
      { x: 1068, y: 676 },
      { x: 1068, y: 916 },
    ],
  },
  {
    id: 'art_charter_loop',
    kind: 'street',
    color: '#fbbf24',
    width: 2.0,
    points: [
      { x: 1068, y: 778 },
      { x: 1172, y: 786 },
      { x: 1266, y: 824 },
    ],
  },
  // Old Boston Waterfront Cross-Link
  {
    id: 'art_old_boston_bay',
    kind: 'street',
    color: '#c084fc',
    width: 2.0,
    points: [
      { x: 806, y: 688 },
      { x: 938, y: 684 },
      { x: 1068, y: 676 },
    ],
  },
];

/**
 * Spoiler-free public city landmarks revealed cleanly at closer zoom levels.
 * Secret Act II story sites (like The Bunker or hidden syndicates) stay off this public layer
 * until unlocked via active campaign pins!
 */
export const BAYSTATE_LANDMARKS: BaystateLandmark[] = [
  {
    id: 'lm_nanodigital_hq',
    name: 'NANODIGITAL HQ',
    districtId: 'corporate_centre',
    x: 452,
    y: 598,
    color: '#fbbf24',
    minZoom: 1.35,
    category: 'megacorp',
  },
  {
    id: 'lm_new_harbor_megatower',
    name: 'NEW HARBOR MEGATOWER',
    districtId: 'new_harbor',
    x: 1004,
    y: 438,
    color: '#f0abfc',
    minZoom: 1.25,
    category: 'megatower',
  },
  {
    id: 'lm_hong_kong_market',
    name: 'HONG KONG MARKET',
    districtId: 'little_china',
    x: 702,
    y: 774,
    color: '#f43f8e',
    minZoom: 1.7,
    category: 'market',
  },
  {
    id: 'lm_bcpd_hq',
    name: 'BCPD HEADQUARTERS',
    districtId: 'little_china',
    x: 760,
    y: 704,
    color: '#38bdf8',
    minZoom: 1.9,
    category: 'civic',
  },
  {
    id: 'lm_22nd_street',
    name: '22ND STREET',
    districtId: 'little_china',
    x: 748,
    y: 890,
    color: '#fda4af',
    minZoom: 2.1,
    category: 'transit',
  },
  {
    id: 'lm_crisis_med',
    name: 'CRISIS MEDICAL CENTER',
    districtId: 'medical_center',
    x: 690,
    y: 478,
    color: '#c084fc',
    minZoom: 1.7,
    category: 'civic',
  },
  {
    id: 'lm_grand_illusion',
    name: 'THE GRAND ILLUSION',
    districtId: 'medical_center',
    x: 744,
    y: 642,
    color: '#e879f9',
    minZoom: 2.0,
    category: 'nightlife',
  },
  {
    id: 'lm_short_circuit',
    name: 'SHORT CIRCUIT',
    districtId: 'medical_center',
    x: 686,
    y: 636,
    color: '#00f0ff',
    minZoom: 2.25,
    category: 'nightlife',
  },
  {
    id: 'lm_charles_river',
    name: 'CHARLES RIVER',
    districtId: 'old_boston',
    x: 886,
    y: 576,
    color: '#38bdf8',
    minZoom: 1.65,
    category: 'historic',
  },
  {
    id: 'lm_club_constitution',
    name: 'CLUB CONSTITUTION',
    districtId: 'old_boston',
    x: 856,
    y: 632,
    color: '#c084fc',
    minZoom: 2.1,
    category: 'nightlife',
  },
  {
    id: 'lm_universal_lot',
    name: 'UNIVERSAL STUDIOS LOT',
    districtId: 'studio_city',
    x: 926,
    y: 746,
    color: '#e879f9',
    minZoom: 1.75,
    category: 'megacorp',
  },
  {
    id: 'lm_peacefield',
    name: 'OLD HOUSE AT PEACEFIELD',
    districtId: 'studio_city',
    x: 984,
    y: 862,
    color: '#c084fc',
    minZoom: 2.15,
    category: 'historic',
  },
  {
    id: 'lm_charter_casino',
    name: 'CHARTER HILL CASINO',
    districtId: 'charter_hill',
    x: 1188,
    y: 874,
    color: '#fbbf24',
    minZoom: 1.85,
    category: 'nightlife',
  },
  {
    id: 'lm_bcu_campus',
    name: 'BAYSTATE CITY UNIVERSITY',
    districtId: 'bcu',
    x: 92,
    y: 846,
    color: '#2dd4bf',
    minZoom: 1.65,
    category: 'civic',
  },
  {
    id: 'lm_baystate_lake',
    name: 'BAYSTATE LAKE',
    districtId: 'lake_park',
    x: 326,
    y: 842,
    color: '#38bdf8',
    minZoom: 1.55,
    category: 'historic',
  },
  {
    id: 'lm_east_marina_piers',
    name: 'HARBOR GRAND PLAZA',
    districtId: 'east_marina',
    x: 1094,
    y: 112,
    color: '#2dd4bf',
    minZoom: 1.85,
    category: 'transit',
  },
  {
    id: 'lm_skyway_hub',
    name: 'SKYWAY CENTRAL HUB',
    districtId: 'medical_center',
    x: 688,
    y: 452,
    color: '#00f0ff',
    minZoom: 1.85,
    category: 'transit',
  },
];

/**
 * Blinking coastal & maritime beacons along Massachusetts Bay.
 */
export const BAYSTATE_HARBOR_BEACONS: HarborBeacon[] = [
  { id: 'hb_cape_north', x: 1074, y: 24, color: '#00f0ff', phase: 0.0, periodSec: 2.2 },
  { id: 'hb_east_pier_1', x: 1164, y: 152, color: '#2dd4bf', phase: 0.6, periodSec: 2.6 },
  { id: 'hb_east_point', x: 1244, y: 274, color: '#ff2a4b', phase: 1.1, periodSec: 1.9 },
  { id: 'hb_new_harbor_dock', x: 1110, y: 394, color: '#e879f9', phase: 0.4, periodSec: 2.1 },
  { id: 'hb_old_boston_mouth', x: 1004, y: 514, color: '#38bdf8', phase: 1.5, periodSec: 2.4 },
  { id: 'hb_charter_north', x: 1188, y: 694, color: '#fbbf24', phase: 0.9, periodSec: 2.5 },
  { id: 'hb_charter_tip', x: 1284, y: 826, color: '#ff2a4b', phase: 1.8, periodSec: 2.0 },
  { id: 'hb_provincetown_tip', x: 1544, y: 924, color: '#c2845a', phase: 0.3, periodSec: 2.8 },
  { id: 'hb_chatham_elbow', x: 1646, y: 1126, color: '#ff2a4b', phase: 1.4, periodSec: 2.4 },
];

/**
 * Static Bunker coordinate inside Little China (underneath the Red Door Inn sewer access).
 */
export const BUNKER_MAP_POS: MapVec2 = { x: 770, y: 834 };

/**
 * Builds the active interactive pins for Baystate City based on campaign state or Debug Preview mode.
 * Future Act II episodes plug cleanly into this resolver via campaign flags!
 */
export function getActiveBaystatePins(
  state: CampaignStateReader,
  options: BaystateMapContextOptions = {},
): BaystatePin[] {
  const pins: BaystatePin[] = [];
  const debugPreview = Boolean(options.debugPreview);

  const bunkerUnlocked = debugPreview
    ? options.debugBunkerUnlocked !== false
    : Boolean(state.getFlag('act2.bunkerUnlocked'));

  const hasNewBunkerChat = debugPreview
    ? options.debugHasNewChat !== false
    : Boolean(state.getFlag('act2.bunkerHasNewChat'));

  if (bunkerUnlocked) {
    pins.push({
      id: 'pin_the_bunker',
      type: 'bunker',
      title: 'THE BUNKER',
      subtitle: 'SAFEHOUSE // LITTLE CHINA SEWERS',
      districtId: 'little_china',
      x: BUNKER_MAP_POS.x,
      y: BUNKER_MAP_POS.y,
      description:
        'Decommissioned pre-corporate CIA safehouse beneath the Red Door Inn. Regroup with the crew, catch up with Hades, and prepare for the next op.',
      actionLabel: 'RETURN TO BUNKER',
      hasNewDialogue: hasNewBunkerChat,
      previewOnly: debugPreview,
    });
  }

  if (debugPreview) {
    // Preview Main Mission & Side Gig pins so the full floating popup & route system can be tested before Act II levels ship
    pins.push({
      id: 'pin_preview_main',
      type: 'main_mission',
      title: 'FIND HADES',
      subtitle: 'ACT II MAIN OP // MEDICAL CENTER',
      districtId: 'medical_center',
      x: 690,
      y: 518,
      description:
        'Touchdown in Baystate City. Follow the netrunner lead into the neon heart of Medical Center before NanoDigital’s sweep teams lock onto Skye’s signal.',
      actionLabel: 'DEPLOY MISSION',
      targetLevelId: 'act2_kuroshita_heist',
      previewOnly: true,
    });

    pins.push({
      id: 'pin_preview_side',
      type: 'side_gig',
      title: 'OLD DEBTS IN CHARTER HILL',
      subtitle: 'OPTIONAL GIG // CHARTER HILL',
      districtId: 'charter_hill',
      x: 1172,
      y: 786,
      description:
        'An encrypted corporate invite routed through a coastal penthouse overlooking Massachusetts Bay. High payout—and strings attached.',
      actionLabel: 'VIEW LEAD',
      previewOnly: true,
    });
    return pins;
  }

  // Live Act II story mission pin hooks (Episode 9 onward — parallel CP2077-style leads!)
  if (state.getFlag('act2.lead.dexUnlocked') && !state.getFlag('act2.done.dex_robot')) {
    pins.push({
      id: 'pin_act2_dex_lead',
      type: 'main_mission',
      title: 'STEAL DEX’S FLATHEAD',
      subtitle: 'EP. 10A // NORTHSIDE — ALL-FOODS FACTORY',
      districtId: 'northside',
      x: 344,
      y: 256,
      description:
        'Fixer Dexter DeShawn wants a Flathead-model robot lifted from Maelstrom’s All-Foods plant in Northside District—hardware he “allegedly” already paid for. Deliver the bot, and Dex puts feelers out for Hades.',
      actionLabel: 'DEPLOY: ALL-FOODS FACTORY ▶',
      targetLevelId: 'act2_flathead',
    });
  }

  if (state.getFlag('act2.lead.princessUnlocked') && !state.getFlag('act2.done.interview_joytoys')) {
    pins.push({
      id: 'pin_act2_princess_lead',
      type: 'main_mission',
      title: 'FIND AN IN WITH PRINCESS',
      subtitle: 'EP. 10B // MEDICAL CENTER — STREET INQUIRIES',
      districtId: 'medical_center',
      x: 686,
      y: 518,
      description:
        'Princess’s Gang runs Baystate City’s sex industry—and seems like the only local syndicate sane enough to talk business. Head to Medical Center, interview local Joytoys on the strip, and earn an introduction to Princess.',
      actionLabel: 'DEPLOY: MEDICAL CENTER ▶',
      targetLevelId: 'act2_interview_joytoys',
    });
  }

  if (
    state.getFlag('act2.done.dex_robot') &&
    state.getFlag('act2.done.interview_joytoys') &&
    !state.getFlag('act2.done.short_circuit')
  ) {
    pins.push({
      id: 'pin_act2_short_circuit',
      type: 'main_mission',
      title: 'SHORT CIRCUIT',
      subtitle: 'EP. 11 // MEDICAL CENTER — ARGUS INC. ROOFTOP BAR',
      districtId: 'medical_center',
      x: 642,
      y: 616,
      description:
        'Dexter DeShawn texted over a tip: Short Circuit—the netrunner bar sitting atop Argus Inc. owned by Livewire. If anyone in Baystate City knows Hades, they drink there.',
      actionLabel: 'LAUNCH: SHORT CIRCUIT (EP. 11)',
      targetLevelId: 'act2_short_circuit',
    });
  }

  const activeMissionId = state.getFlag<string>('act2.activeMissionId');
  if (activeMissionId === 'act2_kuroshita_heist') {
    pins.push({
      id: 'pin_act2_kuroshita',
      type: 'main_mission',
      title: 'THE KUROSHITA HEIST',
      subtitle: 'ACT II MAIN OP // JAPANTOWN',
      districtId: 'japantown',
      x: 598,
      y: 774,
      description:
        'Infiltrate the Kuroshita Hotel during ForeignLegion’s convention on Dexter DeShawn’s contract.',
      actionLabel: 'DEPLOY MISSION',
      targetLevelId: 'act2_kuroshita_heist',
    });
  } else if (activeMissionId === 'act2_little_china') {
    pins.push({
      id: 'pin_act2_little_china',
      type: 'main_mission',
      title: 'TROUBLE IN LITTLE CHINA',
      subtitle: 'ACT II MAIN OP // LITTLE CHINA',
      districtId: 'little_china',
      x: 724,
      y: 782,
      description:
        'Move on Weng Fang Tong turf around Hong Kong Market and Club Atlantis.',
      actionLabel: 'DEPLOY MISSION',
      targetLevelId: 'act2_little_china',
    });
  } else if (activeMissionId === 'act2_nanodigital_hq') {
    pins.push({
      id: 'pin_act2_nanodigital',
      type: 'main_mission',
      title: 'POINT OF NO RETURN',
      subtitle: 'ACT II FINALE // CORPORATE CENTRE',
      districtId: 'corporate_centre',
      x: 452,
      y: 608,
      description:
        'Breach NanoDigital Corporate Headquarters and hard-upload Damian’s virus into PROJECT: Athena.',
      actionLabel: 'DEPLOY MISSION',
      targetLevelId: 'act2_nanodigital_hq',
    });
  }

  return pins;
}

/**
 * Returns the Renegades' current location marker on the Baystate City map.
 */
export function getCurrentPlayerMapPosition(
  state: CampaignStateReader,
  options: BaystateMapContextOptions = {},
): { x: number; y: number; districtId: string; label: string } {
  const customDistrict = state.getFlag<string>('act2.currentDistrict');
  if (customDistrict && BAYSTATE_DISTRICTS_BY_ID[customDistrict]) {
    const d = BAYSTATE_DISTRICTS_BY_ID[customDistrict];
    return {
      x: d.labelPos.x,
      y: d.labelPos.y,
      districtId: d.id,
      label: d.name,
    };
  }
  const bunkerUnlocked = options.debugPreview
    ? options.debugBunkerUnlocked !== false
    : Boolean(state.getFlag('act2.bunkerUnlocked'));

  if (bunkerUnlocked) {
    return {
      x: BUNKER_MAP_POS.x - 66,
      y: BUNKER_MAP_POS.y + 4,
      districtId: 'little_china',
      label: 'THE BUNKER (LITTLE CHINA)',
    };
  }

  // Fresh arrival into Baystate City via Air-Rich's East Marina coastal drop!
  return {
    x: 1118,
    y: 232,
    districtId: 'east_marina',
    label: 'EAST MARINA (DROP POINT)',
  };
}

/**
 * Ray-casting point-in-polygon check for district hover & click hit-testing.
 */
export function pointInPolygon(x: number, y: number, poly: readonly MapVec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Finds the district containing world point (x, y), prioritizing Corporate Centre's circular overlay first.
 */
export function findDistrictAtPoint(x: number, y: number): BaystateDistrict | null {
  const cc = BAYSTATE_DISTRICTS_BY_ID.corporate_centre;
  if (
    cc &&
    Math.hypot(x - CORPORATE_CENTRE_ORIGIN.x, y - CORPORATE_CENTRE_ORIGIN.y) <=
      CORPORATE_CENTRE_ORIGIN.outerRadius
  ) {
    return cc;
  }
  for (const d of BAYSTATE_DISTRICTS) {
    if (d.id === 'corporate_centre') continue;
    if (pointInPolygon(x, y, d.polygon)) return d;
  }
  if (pointInPolygon(x, y, BADLANDS_REGION.polygon)) {
    return {
      id: BADLANDS_REGION.id,
      name: BADLANDS_REGION.name,
      archetype: BADLANDS_REGION.archetype,
      securityLevel: BADLANDS_REGION.securityLevel,
      color: BADLANDS_REGION.color,
      glowColor: 'rgba(194, 132, 90, 0.3)',
      labelPos: BADLANDS_REGION.labelPos,
      polygon: BADLANDS_REGION.polygon,
      buildingStyle: 'parkland',
      description: BADLANDS_REGION.description,
      seed: 0,
    };
  }
  if (pointInPolygon(x, y, CAPE_COD_OUTLANDS.polygon)) {
    return {
      id: CAPE_COD_OUTLANDS.id,
      name: CAPE_COD_OUTLANDS.name,
      archetype: CAPE_COD_OUTLANDS.archetype,
      securityLevel: CAPE_COD_OUTLANDS.securityLevel,
      color: CAPE_COD_OUTLANDS.color,
      glowColor: 'rgba(194, 132, 90, 0.3)',
      labelPos: CAPE_COD_OUTLANDS.labelPos,
      polygon: CAPE_COD_OUTLANDS.polygon,
      buildingStyle: 'parkland',
      description: CAPE_COD_OUTLANDS.description,
      seed: 0,
    };
  }
  return null;
}

/**
 * Converts logical map coordinates to authentic Massachusetts / New England latitude & longitude.
 */
export function worldToMassachusettsCoords(x: number, y: number): {
  lat: number;
  lon: number;
  formatted: string;
} {
  // x=-450 (NY/MA border ~73.50° W) -> x=1290 (Atlantic Coast ~70.58° W)
  const nx = (x - -450) / (1290 - -450);
  const ny = (y - 178) / (916 - 178);
  const lat = 42.88 - ny * 0.86;
  const lon = 73.50 - nx * 2.92;
  return {
    lat,
    lon,
    formatted: `${lat.toFixed(3)}° N  ·  ${lon.toFixed(3)}° W`,
  };
}

/**
 * Computes a clean, human-readable dynamic megacity scale bar (km) for the current zoom level.
 */
export function computeScaleBarKm(
  pixelsPerWorldUnit: number,
  targetBarPx = 110,
): { km: number; barPx: number; label: string } {
  const kmPerWorldUnit = MEGACITY_WIDTH_KM / MAP_WIDTH;
  const rawKm = (targetBarPx / Math.max(0.05, pixelsPerWorldUnit)) * kmPerWorldUnit;
  const niceSteps = [1, 2, 5, 10, 15, 20, 25, 40, 50, 75, 100];
  let best = niceSteps[0];
  let bestDiff = Math.abs(rawKm - best);
  for (const s of niceSteps) {
    const diff = Math.abs(rawKm - s);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = s;
    }
  }
  const barPx = Math.max(46, Math.min(160, (best / kmPerWorldUnit) * pixelsPerWorldUnit));
  return {
    km: best,
    barPx,
    label: `${best} KM`,
  };
}

/**
 * Deterministic PRNG for procedural architectural wireframes so buildings never jitter across reloads.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getPolyBounds(poly: readonly MapVec2[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of poly) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, maxX, minY, maxY };
}

/**
 * Generates crisp, district-authentic architectural wireframe footprints strictly inside each district polygon.
 */
export function generateDistrictBuildings(district: BaystateDistrict): BuildingFootprint[] {
  const rand = mulberry32(district.seed * 7919 + 17);
  const out: BuildingFootprint[] = [];

  if (district.buildingStyle === 'corporate_rings') {
    const cx = CORPORATE_CENTRE_ORIGIN.x;
    const cy = CORPORATE_CENTRE_ORIGIN.y;
    // Concentric rings of sleek megacorp towers around NanoDigital HQ
    const ringConfigs = [
      { r: 72, count: 10, w: 18, h: 14, tall: true },
      { r: 122, count: 18, w: 22, h: 15, tall: true },
    ];
    for (const rc of ringConfigs) {
      for (let i = 0; i < rc.count; i++) {
        const a = (i / rc.count) * Math.PI * 2 + 0.14;
        // Leave radial avenue spokes open
        if (i % 3 === 0 && rc.r > 100) continue;
        out.push({
          x: cx + Math.cos(a) * rc.r,
          y: cy + Math.sin(a) * rc.r,
          w: rc.w + rand() * 8,
          h: rc.h + rand() * 6,
          angle: a + Math.PI / 2,
          tall: rc.tall,
          accent: rand() < 0.35,
        });
      }
    }
    return out;
  }

  if (district.buildingStyle === 'megatower') {
    // Surrounding waterfront plaza support structures around the central New Harbor Megatower
    const cx = NEW_HARBOR_MEGATOWER_ORIGIN.x;
    const cy = NEW_HARBOR_MEGATOWER_ORIGIN.y;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const dist = NEW_HARBOR_MEGATOWER_ORIGIN.radius + 16 + rand() * 28;
      const px = cx + Math.cos(a) * dist;
      const py = cy + Math.sin(a) * dist;
      if (pointInPolygon(px, py, district.polygon)) {
        out.push({
          x: px,
          y: py,
          w: 14 + rand() * 12,
          h: 10 + rand() * 9,
          angle: a,
          accent: rand() < 0.3,
        });
      }
    }
    return out;
  }

  const bounds = getPolyBounds(district.polygon);
  const style = district.buildingStyle;
  const stepX =
    style === 'suburban_grid'
      ? 24
      : style === 'dense_pedestrian'
        ? 18
        : style === 'skyscrapers'
          ? 24
          : style === 'studio_lots'
            ? 38
            : style === 'parkland'
              ? 44
              : style === 'coastal_estates'
                ? 30
                : 26;
  const stepY =
    style === 'suburban_grid'
      ? 22
      : style === 'dense_pedestrian'
        ? 17
        : style === 'skyscrapers'
          ? 22
          : style === 'studio_lots'
            ? 32
            : style === 'parkland'
              ? 42
              : 24;

  const isInsideSafe = (px: number, py: number, pad = 6): boolean => {
    if (!pointInPolygon(px, py, district.polygon)) return false;
    if (
      !pointInPolygon(px - pad, py - pad, district.polygon) ||
      !pointInPolygon(px + pad, py + pad, district.polygon)
    ) {
      return false;
    }
    // Keep Corporate Centre circle clear from neighboring districts
    if (
      Math.hypot(px - CORPORATE_CENTRE_ORIGIN.x, py - CORPORATE_CENTRE_ORIGIN.y) <
      CORPORATE_CENTRE_ORIGIN.outerRadius + 6
    ) {
      return false;
    }
    // Keep Baystate Lake clear inside Lake Park
    if (district.id === 'lake_park' && pointInPolygon(px, py, BAYSTATE_LAKE_POLY)) {
      return false;
    }
    // Keep 22nd Street corridor open through Little China
    if (district.id === 'little_china' && Math.abs(px - 748) < 12) {
      return false;
    }
    return true;
  };

  for (let gx = bounds.minX + 12; gx < bounds.maxX - 10; gx += stepX) {
    for (let gy = bounds.minY + 12; gy < bounds.maxY - 10; gy += stepY) {
      const jitter = style === 'suburban_grid' ? 2 : style === 'historic_brick' ? 6 : 4;
      const px = gx + (rand() - 0.5) * jitter;
      const py = gy + (rand() - 0.5) * jitter;

      if (style === 'parkland' && rand() > 0.28) continue;
      if (style === 'combat_zone' && rand() > 0.62) continue;
      if (style === 'coastal_estates' && rand() > 0.58) continue;
      if (!isInsideSafe(px, py, style === 'skyscrapers' || district.id === 'suburb_a' ? 5 : 7)) continue;

      const w =
        style === 'studio_lots'
          ? 20 + rand() * 14
          : style === 'suburban_grid'
            ? 12 + rand() * 4
            : style === 'dense_pedestrian'
              ? 9 + rand() * 6
              : style === 'skyscrapers'
                ? 12 + rand() * 9
                : 13 + rand() * 10;

      const h =
        style === 'studio_lots'
          ? 16 + rand() * 11
          : style === 'suburban_grid'
            ? 10 + rand() * 4
            : style === 'dense_pedestrian'
              ? 8 + rand() * 6
              : style === 'skyscrapers'
                ? 11 + rand() * 9
                : 10 + rand() * 9;

      const angle =
        style === 'historic_brick'
          ? (rand() - 0.5) * 0.28
          : style === 'marina_docks'
            ? -0.35 + (rand() - 0.5) * 0.2
            : 0;

      out.push({
        x: px,
        y: py,
        w,
        h,
        angle,
        tall: style === 'skyscrapers' && rand() < 0.48,
        accent: rand() < 0.16,
      });
    }
  }

  return out;
}
