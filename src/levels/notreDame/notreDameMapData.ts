import type { LevelDefinition } from '@/core/Types';

/**
 * Act I Finale — Episode 7: Cathédrale Notre-Dame de Paris (Tuesday, 11:55 PM)
 * Four large-scale interconnected zones:
 *   1) notre_dame_plaza     (2400 x 1400) — Pont au Double & Notre Dame Parvis Plaza
 *   2) notre_dame_nave      (2200 x 1500) — Ruined Grand Nave & Side Chapels
 *   3) notre_dame_crypt     (1800 x 1260) — Sub-Vaults, Shroud Relays & Hidden Armory
 *   4) notre_dame_sanctuary (1600 x 1160) — High Altar, Hijack Consoles & Escape Breach
 */
export const NOTRE_DAME_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act1_notre_dame',
  title: 'Notre Dame Finale',
  subtitle: 'Cathédrale Notre-Dame de Paris // Midnight',
  timestamp: '2083 // TUESDAY, 11:55 PM',
  defaultZoneId: 'notre_dame_plaza',
  zones: {
    // =========================================================================
    // ZONE 1: PONT AU DOUBLE & NOTRE DAME PARVIS PLAZA (2400 x 1400)
    // =========================================================================
    notre_dame_plaza: {
      id: 'notre_dame_plaza',
      name: 'Pont au Double & Notre Dame Parvis',
      hudLabel: 'NOTRE DAME // PARVIS PLAZA',
      width: 2400,
      height: 1400,
      rainIntensity: 1.0,
      rainAudioLevel: 0.13,
      musicMode: 'notre_dame_siege',
      defaultSpawn: { x: 215, y: 700 },
      floors: [
        // Dark Seine river channel flanking Pont au Double on the west
        { x: 0, y: 0, w: 680, h: 1400, textureKey: 'tile_water', tint: 0x162d47, area: 'outdoor' },
        // Pont au Double rain-slick cobblestone bridge across the Seine
        { x: 40, y: 490, w: 640, h: 420, textureKey: 'tile_bridge_cobble', area: 'outdoor' },
        // Grand Parvis plaza concrete & wet asphalt border
        { x: 680, y: 80, w: 1260, h: 1240, textureKey: 'tile_sidewalk', area: 'outdoor' },
        { x: 760, y: 540, w: 1140, h: 320, textureKey: 'tile_cathedral_stone', alpha: 0.78, area: 'outdoor' },
        // South-East Cloister flanking alley (Route B)
        { x: 1400, y: 1030, w: 560, h: 250, textureKey: 'tile_alley', area: 'outdoor' },
        // Cathedral west facade stone steps & portico
        { x: 1900, y: 140, w: 460, h: 1120, textureKey: 'tile_cathedral_stone', area: 'outdoor' },
      ],
      walls: [
        // Outer perimeter bounds
        { x: 0, y: 0, w: 2400, h: 72, kind: 'wall' },
        { x: 0, y: 1328, w: 2400, h: 72, kind: 'wall' },
        { x: 0, y: 72, w: 64, h: 1256, kind: 'wall' },
        { x: 2336, y: 72, w: 64, h: 1256, kind: 'wall' },

        // Bridge parapet railings keeping players out of the Seine
        { x: 64, y: 468, w: 616, h: 22, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 64, y: 910, w: 616, h: 22, kind: 'railing', blocksBullets: false, blocksSight: false },
        // West riverfront wall along the Parvis
        { x: 660, y: 72, w: 24, h: 418, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 660, y: 910, w: 24, h: 418, kind: 'railing', blocksBullets: false, blocksSight: false },

        // Tactical EU & ENS siege barricades across the Parvis Plaza
        { x: 880, y: 560, w: 34, h: 115, kind: 'cover', blocksSight: false },
        { x: 880, y: 755, w: 34, h: 115, kind: 'cover', blocksSight: false },
        { x: 1180, y: 390, w: 125, h: 32, kind: 'cover', blocksSight: false },
        { x: 1180, y: 985, w: 125, h: 32, kind: 'cover', blocksSight: false },
        { x: 1310, y: 635, w: 42, h: 130, kind: 'cover', blocksSight: false },
        { x: 1555, y: 505, w: 38, h: 110, kind: 'cover', blocksSight: false },
        { x: 1555, y: 790, w: 38, h: 110, kind: 'cover', blocksSight: false },

        // South-East Cloister masonry divider shielding Route B flank from main turret LOS
        { x: 1410, y: 1004, w: 500, h: 28, kind: 'wall' },

        // Cathedral West Facade towering stone walls (two passages: Main Portal + South Cloister Grate)
        { x: 1920, y: 72, w: 46, h: 558, kind: 'wall' },
        // Main Portal Gate (opens once plaza siege is cleared)
        {
          id: 'plaza_main_portal_door',
          x: 1920,
          y: 630,
          w: 46,
          h: 140,
          kind: 'door',
          doorFlag: 'notreDame.plazaCleared',
        },
        { x: 1920, y: 770, w: 46, h: 318, kind: 'wall' },
        // Route B: South-East Cloister Flanking Grate
        {
          id: 'plaza_cloister_grate',
          x: 1920,
          y: 1088,
          w: 46,
          h: 98,
          kind: 'door',
          doorFlag: 'notreDame.cloisterUnlocked',
        },
        { x: 1920, y: 1186, w: 46, h: 142, kind: 'wall' },
      ],
      lights: [
        { x: 240, y: 700, radius: 190, color: 0x38bdf8, alpha: 0.24 },
        { x: 690, y: 540, radius: 150, color: 0xff2a4b, alpha: 0.2, pulseSpeed: 4, pulseAmount: 0.08 },
        { x: 1290, y: 310, radius: 170, color: 0xc84bff, alpha: 0.26, pulseSpeed: 2.2, pulseAmount: 0.08 },
        { x: 1710, y: 700, radius: 220, color: 0xff2a4b, alpha: 0.22, pulseSpeed: 3.1, pulseAmount: 0.08 },
        { x: 1940, y: 700, radius: 260, color: 0xc084fc, alpha: 0.3, pulseSpeed: 2.0, pulseAmount: 0.09 },
        { x: 1865, y: 1138, radius: 150, color: 0x00f0ff, alpha: 0.24, pulseSpeed: 2.6, pulseAmount: 0.07 },
      ],
      props: [
        // ForeignLegion armored drop-off APC & EU Garrison perimeter cruiser
        { x: 135, y: 585, textureKey: 'prop_eu_apc', rotation: 0 },
        { x: 140, y: 815, textureKey: 'prop_eu_cruiser', rotation: 0 },
        { x: 340, y: 555, textureKey: 'prop_armory_case', label: 'DROP CRATE', labelColor: '#38bdf8' },
        // EU Curfew barricades on the plaza entrance
        { x: 735, y: 525, textureKey: 'prop_barricade_eu', label: 'EU CORDON', labelColor: '#00f0ff' },
        { x: 735, y: 875, textureKey: 'prop_barricade_eu' },
        // ENS Gallic banners & Shroud braziers lining Notre Dame approach
        { x: 1290, y: 295, textureKey: 'prop_gallic_banner', label: 'ENS BANNER', labelColor: '#c084fc' },
        { x: 1845, y: 585, textureKey: 'prop_shroud_brazier' },
        { x: 1845, y: 815, textureKey: 'prop_shroud_brazier' },
        { x: 1845, y: 475, textureKey: 'prop_gallic_banner' },
        { x: 1845, y: 925, textureKey: 'prop_gallic_banner' },
        // South Cloister flanking access terminal
        { x: 1865, y: 1068, textureKey: 'prop_kiosk', scale: 0.65, label: 'CLOISTER GRATE', labelColor: '#00f0ff' },
      ],
      signs: [
        { x: 380, y: 452, text: 'PONT AU DOUBLE // 10 PM EU CORDON', color: '#38bdf8', fontSize: 11 },
        { x: 1880, y: 525, text: 'CATHÉDRALE NOTRE-DAME\nGRAND PORTAL', color: '#c084fc', fontSize: 12 },
        { x: 1650, y: 1250, text: 'SOUTH CLOISTER SERVICE ACCESS →', color: '#00f0ff', fontSize: 11 },
      ],
    },

    // =========================================================================
    // ZONE 2: RUINED GRAND NAVE & SIDE CHAPELS (2200 x 1500)
    // =========================================================================
    notre_dame_nave: {
      id: 'notre_dame_nave',
      name: 'Ruined Grand Nave & Side Chapels',
      hudLabel: 'NOTRE DAME // GRAND NAVE',
      width: 2200,
      height: 1500,
      rainIntensity: 0.55,
      rainAudioLevel: 0.08,
      musicMode: 'notre_dame_siege',
      defaultSpawn: { x: 170, y: 750 },
      floors: [
        { x: 64, y: 64, w: 2072, h: 1372, textureKey: 'tile_cathedral_stone', area: 'indoor' },
        // Central processional aisle carpet / mosaic strip
        { x: 120, y: 635, w: 1800, h: 230, textureKey: 'tile_sanctuary_mosaic', alpha: 0.72, area: 'indoor' },
        // North & South Side Chapels
        { x: 620, y: 86, w: 660, h: 250, textureKey: 'tile_crypt_flagstone', area: 'indoor' },
        { x: 620, y: 1164, w: 660, h: 250, textureKey: 'tile_crypt_flagstone', area: 'indoor' },
        // North Transept Crypt Staircase vestibule
        { x: 1460, y: 86, w: 320, h: 220, textureKey: 'tile_crypt_flagstone', area: 'indoor' },
      ],
      walls: [
        // Cathedral outer nave walls (with openable West Grand Portal during drag escape)
        { x: 0, y: 0, w: 2200, h: 64, kind: 'wall' },
        { x: 0, y: 1436, w: 2200, h: 64, kind: 'wall' },
        { x: 0, y: 64, w: 64, h: 596, kind: 'wall' },
        {
          id: 'nave_west_portal',
          x: 0,
          y: 660,
          w: 64,
          h: 180,
          kind: 'door',
          doorFlag: 'notreDame.draggingHouston',
        },
        { x: 0, y: 840, w: 64, h: 596, kind: 'wall' },
        { x: 2136, y: 64, w: 64, h: 1372, kind: 'wall' },

        // Two rows of colossal gothic stone nave pillars (generous flanking corridors)
        { x: 480, y: 470, w: 72, h: 72, kind: 'wall' },
        { x: 860, y: 470, w: 72, h: 72, kind: 'wall' },
        { x: 1240, y: 470, w: 72, h: 72, kind: 'wall' },
        { x: 1620, y: 470, w: 72, h: 72, kind: 'wall' },

        { x: 480, y: 958, w: 72, h: 72, kind: 'wall' },
        { x: 860, y: 958, w: 72, h: 72, kind: 'wall' },
        { x: 1240, y: 958, w: 72, h: 72, kind: 'wall' },
        { x: 1620, y: 958, w: 72, h: 72, kind: 'wall' },

        // Broken stone pew cover barricades inside the Nave
        { x: 690, y: 645, w: 34, h: 90, kind: 'cover', blocksSight: false },
        { x: 690, y: 785, w: 34, h: 90, kind: 'cover', blocksSight: false },
        { x: 1090, y: 625, w: 34, h: 110, kind: 'cover', blocksSight: false },
        { x: 1090, y: 785, w: 34, h: 110, kind: 'cover', blocksSight: false },
        { x: 1470, y: 660, w: 36, h: 180, kind: 'cover', blocksSight: false },

        // Side Chapel divider buttresses (wide 200px arches on each end)
        { x: 580, y: 64, w: 34, h: 250, kind: 'wall' },
        { x: 1290, y: 64, w: 34, h: 250, kind: 'wall' },
        { x: 580, y: 1186, w: 34, h: 250, kind: 'wall' },
        { x: 1290, y: 1186, w: 34, h: 250, kind: 'wall' },

        // East Choir Wall sealing High Altar Sanctuary until both Crypt Shroud Relays are destroyed
        { x: 1920, y: 64, w: 46, h: 590, kind: 'wall' },
        {
          id: 'nave_choir_gate',
          x: 1920,
          y: 654,
          w: 46,
          h: 192,
          kind: 'door',
          doorFlag: 'notreDame.choirGateOpen',
        },
        { x: 1920, y: 846, w: 46, h: 590, kind: 'wall' },
      ],
      lights: [
        // Shattered stained-glass moon & neon spill across the ruined Nave
        { x: 350, y: 750, radius: 220, color: 0x38bdf8, alpha: 0.22 },
        { x: 940, y: 205, radius: 190, color: 0xfbbf24, alpha: 0.24, pulseSpeed: 2.1, pulseAmount: 0.08 },
        { x: 940, y: 1295, radius: 190, color: 0xc84bff, alpha: 0.25, pulseSpeed: 2.3, pulseAmount: 0.08 },
        { x: 1090, y: 750, radius: 280, color: 0xa855f7, alpha: 0.24, pulseSpeed: 1.9, pulseAmount: 0.07 },
        { x: 1620, y: 200, radius: 185, color: 0x00f0ff, alpha: 0.26, pulseSpeed: 2.6, pulseAmount: 0.08 },
        { x: 1915, y: 750, radius: 260, color: 0xc84bff, alpha: 0.34, pulseSpeed: 3.0, pulseAmount: 0.1 },
      ],
      props: [
        // Shroud Braziers along the nave pillars
        { x: 516, y: 585, textureKey: 'prop_shroud_brazier' },
        { x: 516, y: 915, textureKey: 'prop_shroud_brazier' },
        { x: 1276, y: 585, textureKey: 'prop_shroud_brazier' },
        { x: 1276, y: 915, textureKey: 'prop_shroud_brazier' },
        // North Chapel: Shrine of Toutatis
        { x: 940, y: 175, textureKey: 'prop_gallic_banner', label: 'SHRINE OF TOUTATIS', labelColor: '#fbbf24' },
        { x: 870, y: 175, textureKey: 'prop_shroud_brazier' },
        { x: 1010, y: 175, textureKey: 'prop_shroud_brazier' },
        // South Chapel: Shrine of Dis Pater + Stashed Medical Case
        { x: 940, y: 1320, textureKey: 'prop_gallic_banner', label: 'SHRINE OF DIS PATER', labelColor: '#c084fc' },
        {
          x: 1120,
          y: 1325,
          textureKey: 'prop_armory_case',
          label: 'FIELD MEDS',
          labelColor: '#33ff88',
          hideWhenFlag: 'notreDame.naveSupplyLooted',
        },
        // North Transept Crypt Staircase
        { x: 1620, y: 165, textureKey: 'prop_shroud_relay', scale: 0.9, label: 'CRYPT STAIRS ↓', labelColor: '#00f0ff' },
        // High Altar Choir Gate Seal Banners
        { x: 1875, y: 605, textureKey: 'prop_gallic_banner' },
        { x: 1875, y: 895, textureKey: 'prop_gallic_banner' },
      ],
      signs: [
        { x: 155, y: 615, text: '← PARVIS PLAZA', color: '#38bdf8', fontSize: 11 },
        { x: 1620, y: 118, text: 'OSSUARY CRYPT & RELAY VAULT ↓', color: '#00f0ff', fontSize: 11 },
        { x: 1840, y: 750, text: 'CHOIR GATE\nHIGH ALTAR →', color: '#c084fc', fontSize: 12 },
      ],
    },

    // =========================================================================
    // ZONE 3: CRYPT, SUB-VAULTS & SIGNAL RELAY ROOM (1800 x 1260)
    // =========================================================================
    notre_dame_crypt: {
      id: 'notre_dame_crypt',
      name: 'Cathedral Crypt & Shroud Relay Vaults',
      hudLabel: 'NOTRE DAME // CRYPT VAULTS',
      width: 1800,
      height: 1260,
      rainIntensity: 0.04,
      rainAudioLevel: 0.03,
      musicMode: 'notre_dame_siege',
      defaultSpawn: { x: 215, y: 630 },
      floors: [
        { x: 64, y: 64, w: 1672, h: 1132, textureKey: 'tile_crypt_flagstone', area: 'indoor' },
        // North & South Relay server chambers
        { x: 960, y: 100, w: 690, h: 390, textureKey: 'tile_security', area: 'indoor' },
        { x: 960, y: 770, w: 690, h: 390, textureKey: 'tile_security', area: 'indoor' },
        // Hidden ForeignLegion Crypt Armory Vault (South-West)
        { x: 460, y: 890, w: 390, h: 270, textureKey: 'tile_security', area: 'indoor' },
      ],
      walls: [
        // Outer catacomb bounds
        { x: 0, y: 0, w: 1800, h: 64, kind: 'wall' },
        { x: 0, y: 1196, w: 1800, h: 64, kind: 'wall' },
        { x: 0, y: 64, w: 64, h: 1132, kind: 'wall' },
        { x: 1736, y: 64, w: 64, h: 1132, kind: 'wall' },

        // Central Spine dividing North Relay Chamber and South Relay Chamber (wide center lane)
        { x: 930, y: 490, w: 460, h: 38, kind: 'wall' },
        { x: 930, y: 732, w: 460, h: 38, kind: 'wall' },
        // West walls of North & South Relay Chambers with wide 170px entry arches
        { x: 930, y: 64, w: 34, h: 145, kind: 'wall' },
        { x: 930, y: 375, w: 34, h: 115, kind: 'wall' },
        { x: 930, y: 770, w: 34, h: 115, kind: 'wall' },
        { x: 930, y: 1055, w: 34, h: 141, kind: 'wall' },

        // Crypt Armory Vault enclosure (South-West) with sliceable security shutter
        { x: 440, y: 868, w: 155, h: 28, kind: 'wall' },
        {
          id: 'crypt_armory_door',
          x: 595,
          y: 868,
          w: 110,
          h: 28,
          kind: 'door',
          doorFlag: 'notreDame.armoryUnlocked',
        },
        { x: 705, y: 868, w: 165, h: 28, kind: 'wall' },
        { x: 440, y: 896, w: 28, h: 300, kind: 'wall' },
        { x: 842, y: 896, w: 28, h: 300, kind: 'wall' },

        // Tactical stone sarcophagus cover blocks
        { x: 520, y: 500, w: 80, h: 34, kind: 'cover', blocksSight: false },
        { x: 520, y: 710, w: 80, h: 34, kind: 'cover', blocksSight: false },
        { x: 1160, y: 265, w: 36, h: 95, kind: 'cover', blocksSight: false },
        { x: 1160, y: 905, w: 36, h: 95, kind: 'cover', blocksSight: false },
      ],
      lights: [
        { x: 185, y: 630, radius: 170, color: 0x38bdf8, alpha: 0.24 },
        { x: 1455, y: 285, radius: 240, color: 0xc84bff, alpha: 0.34, pulseSpeed: 3.1, pulseAmount: 0.1 },
        { x: 1455, y: 975, radius: 240, color: 0xc84bff, alpha: 0.34, pulseSpeed: 3.1, pulseAmount: 0.1 },
        { x: 650, y: 1030, radius: 185, color: 0x00f0ff, alpha: 0.28, pulseSpeed: 2.2, pulseAmount: 0.08 },
      ],
      props: [
        // North Relay Chamber — Shroud Signal Relay ALPHA
        {
          x: 1455,
          y: 285,
          textureKey: 'prop_shroud_relay',
          scale: 1.25,
          label: 'RELAY ALPHA',
          labelColor: '#c084fc',
          hideWhenFlag: 'notreDame.relayAlphaDown',
        },
        { x: 1585, y: 200, textureKey: 'prop_server_rack' },
        { x: 1585, y: 370, textureKey: 'prop_server_rack' },
        // South Relay Chamber — Shroud Signal Relay BETA
        {
          x: 1455,
          y: 975,
          textureKey: 'prop_shroud_relay',
          scale: 1.25,
          label: 'RELAY BETA',
          labelColor: '#c084fc',
          hideWhenFlag: 'notreDame.relayBetaDown',
        },
        { x: 1585, y: 890, textureKey: 'prop_server_rack' },
        { x: 1585, y: 1060, textureKey: 'prop_server_rack' },
        // Hidden ForeignLegion Crypt Armory Vault — Slot [6] M-88 Rail-Carbine!
        { x: 540, y: 838, textureKey: 'prop_kiosk', scale: 0.6, label: 'VAULT LOCK', labelColor: '#00f0ff' },
        {
          x: 650,
          y: 1045,
          textureKey: 'prop_armory_case',
          scale: 1.2,
          label: 'M-88 RAIL-CARBINE [6]',
          labelColor: '#00f0ff',
          hideWhenFlag: 'notreDame.railCarbineLooted',
        },
        { x: 765, y: 1045, textureKey: 'prop_crates' },
      ],
      signs: [
        { x: 170, y: 545, text: '↑ RETURN TO GRAND NAVE', color: '#38bdf8', fontSize: 11 },
        { x: 1295, y: 125, text: 'SHROUD SIGNAL RELAY ALPHA', color: '#c084fc', fontSize: 11 },
        { x: 1295, y: 1135, text: 'SHROUD SIGNAL RELAY BETA', color: '#c084fc', fontSize: 11 },
        { x: 650, y: 928, text: 'SEALED CRYPT ARMORY VAULT', color: '#00f0ff', fontSize: 11 },
      ],
    },

    // =========================================================================
    // ZONE 4: HIGH ALTAR SANCTUARY & ESCAPE BREACH (1600 x 1160)
    // =========================================================================
    notre_dame_sanctuary: {
      id: 'notre_dame_sanctuary',
      name: 'High Altar Sanctuary',
      hudLabel: 'NOTRE DAME // HIGH ALTAR',
      width: 1600,
      height: 1160,
      rainIntensity: 0.92,
      rainAudioLevel: 0.12,
      musicMode: 'notre_dame_siege',
      defaultSpawn: { x: 175, y: 580 },
      floors: [
        { x: 64, y: 64, w: 1472, h: 1032, textureKey: 'tile_sanctuary_mosaic', area: 'indoor' },
        // Raised High Altar stone platform
        { x: 960, y: 310, w: 460, h: 540, textureKey: 'tile_cathedral_stone', area: 'indoor' },
      ],
      walls: [
        // Sanctuary outer walls (with West Choir Gate leading back into the Grand Nave!)
        { x: 0, y: 0, w: 1600, h: 64, kind: 'wall' },
        { x: 0, y: 64, w: 64, h: 431, kind: 'wall' },
        {
          id: 'sanctuary_west_choir_exit',
          x: 0,
          y: 495,
          w: 64,
          h: 170,
          kind: 'door',
          doorFlag: 'notreDame.draggingHouston',
        },
        { x: 0, y: 665, w: 64, h: 431, kind: 'wall' },
        { x: 1536, y: 64, w: 64, h: 1032, kind: 'wall' },
        { x: 0, y: 1096, w: 1600, h: 64, kind: 'wall' },

        // Four majestic tactical cover columns framing the arena
        { x: 470, y: 325, w: 68, h: 68, kind: 'wall' },
        { x: 470, y: 765, w: 68, h: 68, kind: 'wall' },
        { x: 870, y: 325, w: 68, h: 68, kind: 'wall' },
        { x: 870, y: 765, w: 68, h: 68, kind: 'wall' },

        // Low gothic stone balustrades for ducking behind Shroud lances
        { x: 660, y: 505, w: 34, h: 150, kind: 'cover', blocksSight: false },
      ],
      lights: [
        { x: 1185, y: 580, radius: 340, color: 0xc84bff, alpha: 0.38, pulseSpeed: 2.8, pulseAmount: 0.12 },
        { x: 760, y: 210, radius: 195, color: 0x00f0ff, alpha: 0.3, pulseSpeed: 3.4, pulseAmount: 0.1 },
        { x: 1140, y: 945, radius: 195, color: 0x00f0ff, alpha: 0.3, pulseSpeed: 3.4, pulseAmount: 0.1 },
        { x: 110, y: 580, radius: 210, color: 0x38bdf8, alpha: 0.25, pulseSpeed: 2.6, pulseAmount: 0.08 },
      ],
      props: [
        // Central Gothic High Altar wired with PROJECT: Athena Shroud conduits
        { x: 1215, y: 580, textureKey: 'prop_gothic_altar', scale: 1.15, label: 'HIGH ALTAR // ATHENA LINK', labelColor: '#c084fc' },
        { x: 1365, y: 455, textureKey: 'prop_server_rack' },
        { x: 1365, y: 705, textureKey: 'prop_server_rack' },
        // West & East Airliner Hijack Consoles (sliceable mid-combat!)
        {
          x: 760,
          y: 210,
          textureKey: 'prop_hijack_console',
          label: 'HIJACK CONSOLE W',
          labelColor: '#00f0ff',
        },
        {
          x: 1140,
          y: 945,
          textureKey: 'prop_hijack_console',
          label: 'HIJACK CONSOLE E',
          labelColor: '#00f0ff',
        },
        // Sanctuary Shroud Braziers & Gallic Banners
        { x: 1050, y: 425, textureKey: 'prop_shroud_brazier' },
        { x: 1050, y: 735, textureKey: 'prop_shroud_brazier' },
        { x: 1320, y: 365, textureKey: 'prop_gallic_banner' },
        { x: 1320, y: 795, textureKey: 'prop_gallic_banner' },
      ],
      signs: [
        { x: 760, y: 158, text: 'ATHENA UPLINK CONSOLE — WEST', color: '#00f0ff', fontSize: 11 },
        { x: 1140, y: 998, text: 'ATHENA UPLINK CONSOLE — EAST', color: '#00f0ff', fontSize: 11 },
        { x: 195, y: 470, text: '← CHOIR GATE // GRAND NAVE', color: '#38bdf8', fontSize: 11 },
      ],
    },
  },
};
