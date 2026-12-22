import type { LevelDefinition } from '@/core/Types';

export const COMBAT_ZONE_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act1_combat_zone',
  title: 'STATE OF EMERGENCY & EASTERN COMBAT ZONE',
  subtitle: 'PARIS, 2083 — ACT I, EPISODE 4',
  timestamp: 'TUESDAY, 8:53 PM',
  defaultZoneId: 'combat_zone_streets',
  zones: {
    // =========================================================================
    // ZONE 1: EASTERN COMBAT ZONE STREETS (1520 x 980)
    // West EU Checkpoint -> Central Neon Avenue & Shelter Paris East -> Hammerhead Square
    // =========================================================================
    combat_zone_streets: {
      id: 'combat_zone_streets',
      name: 'Eastern Combat Zone',
      hudLabel: 'PARIS // EASTERN COMBAT ZONE',
      width: 1520,
      height: 980,
      rainIntensity: 0.9,
      rainAudioLevel: 0.065,
      musicMode: 'combat_zone_ambient',
      defaultSpawn: { x: 130, y: 690, angle: 0 },
      exteriorRects: [
        { x: 24, y: 24, w: 1472, h: 932 },
      ],
      floors: [
        // Rain-slick Combat Zone asphalt base
        { x: 24, y: 24, w: 1472, h: 932, textureKey: 'tile_combat_asphalt', area: 'outdoor' },
        // West EU Checkpoint concrete apron
        { x: 24, y: 470, w: 268, h: 420, textureKey: 'tile_sidewalk', area: 'outdoor' },
        // North Avenue sidewalk & Automated Kiosk pad
        { x: 292, y: 430, w: 690, h: 52, textureKey: 'tile_sidewalk', area: 'outdoor' },
        // South Avenue sidewalk & vagrant alcove
        { x: 292, y: 810, w: 690, h: 146, textureKey: 'tile_sidewalk', area: 'outdoor' },
        // Shelter Paris East 6-car west parking lot
        { x: 495, y: 110, w: 130, h: 320, textureKey: 'tile_asphalt', area: 'outdoor' },
        // Shelter Paris East ground-floor interior threshold preview
        { x: 647, y: 92, w: 291, h: 306, textureKey: 'tile_hotel_grunge', area: 'indoor' },
        // Hammerhead Square East plaza
        { x: 1019, y: 120, w: 477, h: 740, textureKey: 'tile_sidewalk', area: 'outdoor' },
        // Hammerhead Square central asphalt intersection fork
        { x: 1019, y: 435, w: 477, h: 165, textureKey: 'tile_combat_asphalt', area: 'outdoor' },
      ],
      walls: [
        // World boundary (24px)
        { x: 0, y: 0, w: 1520, h: 24, kind: 'wall' },
        { x: 0, y: 956, w: 1520, h: 24, kind: 'wall' },
        { x: 0, y: 0, w: 24, h: 980, kind: 'wall' },
        { x: 1496, y: 0, w: 24, h: 980, kind: 'wall' },

        // West EU Military Checkpoint barricades (150px open lane y: 610..760)
        { x: 270, y: 490, w: 24, h: 120, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 270, y: 760, w: 24, h: 120, kind: 'cover', blocksBullets: true, blocksSight: false },

        // Automated Robotic Kiosk booth (x: 360..470, y: 342..445)
        { x: 360, y: 342, w: 110, h: 18, kind: 'wall' },
        { x: 360, y: 342, w: 18, h: 103, kind: 'wall' },
        { x: 452, y: 342, w: 18, h: 103, kind: 'wall' },
        {
          id: 'automated_kiosk_glass',
          x: 378,
          y: 427,
          w: 74,
          h: 18,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },

        // Shelter Paris East exterior shell (x: 625..960, y: 70..420)
        { x: 625, y: 70, w: 335, h: 22, kind: 'wall' },
        { x: 938, y: 70, w: 22, h: 350, kind: 'wall' },
        // West wall with 68px Garage Door (y: 230..298)
        { x: 625, y: 92, w: 22, h: 138, kind: 'wall' },
        {
          id: 'hotel_garage_door',
          x: 625,
          y: 230,
          w: 22,
          h: 68,
          kind: 'door',
          doorFlag: 'combatZone.garageUnlocked',
        },
        { x: 625, y: 298, w: 22, h: 122, kind: 'wall' },
        // South facade with 84px Front Double Doors (x: 752..836)
        { x: 647, y: 398, w: 105, h: 22, kind: 'wall' },
        {
          id: 'hotel_front_door',
          x: 752,
          y: 398,
          w: 84,
          h: 22,
          kind: 'door',
          doorFlag: 'combatZone.frontDoorUnlocked',
        },
        { x: 836, y: 398, w: 102, h: 22, kind: 'wall' },

        // South Avenue Billboard frames (cover, player approaches from north)
        {
          id: 'billboard_fl_frame',
          x: 424,
          y: 904,
          w: 92,
          h: 16,
          kind: 'cover',
          blocksBullets: true,
          blocksSight: false,
        },
        {
          id: 'billboard_tt_frame',
          x: 784,
          y: 904,
          w: 92,
          h: 16,
          kind: 'cover',
          blocksBullets: true,
          blocksSight: false,
        },

        // East Perimeter Wall & Hammerhead Square Gate (120px wide y: 500..620)
        { x: 995, y: 24, w: 24, h: 476, kind: 'wall' },
        {
          id: 'hammerhead_square_gate',
          x: 995,
          y: 500,
          w: 24,
          h: 120,
          kind: 'door',
          doorFlag: 'combatZone.jadeRescued',
        },
        { x: 995, y: 620, w: 24, h: 336, kind: 'wall' },

        // Hammerhead Square V-shaped building fork framing the east street split
        { x: 1320, y: 110, w: 176, h: 90, kind: 'wall' },
        { x: 1320, y: 770, w: 176, h: 90, kind: 'wall' },
      ],
      lights: [
        // EU Checkpoint floodlights
        { x: 175, y: 625, radius: 185, color: 0x38bdf8, alpha: 0.24 },
        { x: 255, y: 745, radius: 145, color: 0x00f0ff, alpha: 0.18 },
        // Automated Kiosk harsh fluorescent glow
        { x: 415, y: 405, radius: 120, color: 0x33ff88, alpha: 0.2, pulseSpeed: 2.1, pulseAmount: 0.04 },
        // Shelter Paris East flickering multi-color hotel facade lights
        { x: 705, y: 392, radius: 105, color: 0xff4fd8, alpha: 0.22, flicker: true },
        { x: 794, y: 412, radius: 135, color: 0xffb000, alpha: 0.22, pulseSpeed: 2.4, pulseAmount: 0.05 },
        { x: 875, y: 392, radius: 95, color: 0x00f0ff, alpha: 0.18, flicker: true },
        // Prominent pulsing purple light in 2nd-floor far-right window
        { x: 908, y: 155, radius: 165, color: 0xc84bff, alpha: 0.52, pulseSpeed: 2.9, pulseAmount: 0.15 },
        // Garage terminal glow
        { x: 604, y: 264, radius: 85, color: 0x33ff88, alpha: 0.22, pulseSpeed: 3.3, pulseAmount: 0.05 },
        // South Avenue Electronic Billboards
        { x: 470, y: 880, radius: 145, color: 0xffb000, alpha: 0.24, pulseSpeed: 1.9, pulseAmount: 0.05 },
        { x: 830, y: 880, radius: 155, color: 0x2dd4bf, alpha: 0.26, pulseSpeed: 2.2, pulseAmount: 0.05 },
        // Hammerhead Square towering hologram projection wash
        { x: 1260, y: 490, radius: 260, color: 0x00f0ff, alpha: 0.34, pulseSpeed: 2.5, pulseAmount: 0.07 },
        { x: 1185, y: 245, radius: 130, color: 0xffb000, alpha: 0.2 },
        { x: 1185, y: 805, radius: 130, color: 0x2dd4bf, alpha: 0.2 },
      ],
      props: [
        // West EU Checkpoint props
        {
          id: 'prop_cz_taxi',
          x: 115,
          y: 775,
          textureKey: 'prop_taxi',
          depth: 22,
          label: 'ZHENGDRIVE TAXI',
          labelColor: '#ffb000',
        },
        {
          id: 'prop_cz_eu_apc',
          x: 195,
          y: 575,
          textureKey: 'prop_eu_apc',
          depth: 22,
          label: 'EU GARRISON APC',
          labelColor: '#38bdf8',
        },
        {
          id: 'prop_cz_barricade_n',
          x: 282,
          y: 550,
          textureKey: 'prop_barricade_eu',
          rotation: Math.PI / 2,
          depth: 21,
        },
        {
          id: 'prop_cz_barricade_s',
          x: 282,
          y: 820,
          textureKey: 'prop_barricade_eu',
          rotation: Math.PI / 2,
          depth: 21,
        },
        {
          id: 'prop_curfew_terminal',
          x: 240,
          y: 515,
          textureKey: 'prop_kiosk',
          scale: 0.78,
          depth: 21,
          label: 'CURFEW TERMINAL',
          labelColor: '#00f0ff',
        },

        // Automated Robotic Kiosk
        {
          id: 'prop_cz_kiosk',
          x: 415,
          y: 412,
          textureKey: 'prop_automated_kiosk',
          depth: 20,
          label: 'AUTOMATED KIOSK',
          labelColor: '#33ff88',
        },

        // South Avenue Electronic Billboards
        {
          id: 'prop_cz_billboard_fl',
          x: 470,
          y: 885,
          textureKey: 'prop_billboard_fl',
          depth: 21,
          label: 'FOREIGNLEGION AD',
          labelColor: '#ffb000',
        },
        {
          id: 'prop_cz_billboard_tt',
          x: 830,
          y: 885,
          textureKey: 'prop_billboard_tt',
          depth: 21,
          label: 'TRAUMA TEAM AD',
          labelColor: '#2dd4bf',
        },

        // Shelter Paris East Garage Hack Console
        {
          id: 'prop_hotel_garage_console',
          x: 604,
          y: 264,
          textureKey: 'prop_kiosk',
          rotation: Math.PI / 2,
          scale: 0.68,
          depth: 20,
          label: 'GARAGE KEYLOCK',
          labelColor: '#33ff88',
        },

        // Hammerhead Square props
        {
          id: 'prop_hs_pedestal',
          x: 1260,
          y: 490,
          textureKey: 'prop_holo_pedestal',
          depth: 19,
          label: 'HOLOGRAM PROJECTOR',
          labelColor: '#00f0ff',
        },
        {
          id: 'prop_hs_billboard_n',
          x: 1185,
          y: 245,
          textureKey: 'prop_billboard_fl',
          depth: 20,
        },
        {
          id: 'prop_hs_billboard_s',
          x: 1185,
          y: 805,
          textureKey: 'prop_billboard_tt',
          depth: 20,
        },
      ],
      signs: [
        { x: 185, y: 492, text: 'EU GARRISON // 10:00 PM CURFEW CHECKPOINT', color: '#38bdf8', fontSize: 10 },
        { x: 415, y: 332, text: '24H AUTOMATED MART', color: '#33ff88', fontSize: 9 },
        { x: 558, y: 150, text: '6-CAR PARKING', color: '#64748b', fontSize: 9 },
        { x: 794, y: 382, text: 'SHELTER PARIS EAST\n117 RUE DE BAGNOLET', color: '#ff4fd8', fontSize: 11 },
        { x: 908, y: 155, text: '2F WINDOW', color: '#e879f9', fontSize: 8 },
        { x: 470, y: 856, text: 'FOREIGNLEGION — "JOIN THE FUTURE"', color: '#ffb000', fontSize: 9 },
        { x: 830, y: 856, text: 'DON’T LEAVE IT TO CHANCE. TRAUMA TEAM.', color: '#2dd4bf', fontSize: 9 },
        { x: 1260, y: 448, text: 'HAMMERHEAD SQUARE', color: '#00f0ff', fontSize: 11 },
      ],
    },

    // =========================================================================
    // ZONE 2: SHELTER PARIS EAST INTERIOR (1120 x 820)
    // South Lobby, West Garage Wing, Central Industrial Hall, East Nomad Quarters, North MRI Chamber
    // =========================================================================
    shelter_paris_east: {
      id: 'shelter_paris_east',
      name: 'Shelter Paris East',
      hudLabel: '117 RUE DE BAGNOLET // SHELTER PARIS EAST',
      width: 1120,
      height: 820,
      rainIntensity: 0.15,
      rainAudioLevel: 0.025,
      musicMode: 'apartment',
      defaultSpawn: { x: 560, y: 705, angle: -Math.PI / 2 },
      exteriorRects: [
        { x: 24, y: 24, w: 1072, h: 772 },
      ],
      floors: [
        // Surrounding exterior border void
        { x: 24, y: 24, w: 1072, h: 772, textureKey: 'tile_alley', area: 'outdoor' },
        // West Garage Wing concrete floor
        { x: 80, y: 250, w: 240, h: 290, textureKey: 'tile_storage', area: 'indoor' },
        // Central Industrial Hall (1920s-meets-industrial concrete)
        { x: 340, y: 250, w: 440, h: 290, textureKey: 'tile_hotel_grunge', area: 'indoor' },
        // South Lobby
        { x: 340, y: 560, w: 420, h: 190, textureKey: 'tile_hotel_grunge', area: 'indoor' },
        // East Nomad Quarters
        { x: 800, y: 330, w: 240, h: 270, textureKey: 'tile_barracks', area: 'indoor' },
        // North MRI Extraction Chamber
        { x: 360, y: 70, w: 400, h: 160, textureKey: 'tile_security', area: 'indoor' },
      ],
      walls: [
        // World boundary (24px)
        { x: 0, y: 0, w: 1120, h: 24, kind: 'wall' },
        { x: 0, y: 796, w: 1120, h: 24, kind: 'wall' },
        { x: 0, y: 0, w: 24, h: 820, kind: 'wall' },
        { x: 1096, y: 0, w: 24, h: 820, kind: 'wall' },

        // North MRI Extraction Chamber perimeter (x: 340..780, y: 50..250)
        { x: 340, y: 50, w: 440, h: 20, kind: 'wall' },
        { x: 340, y: 50, w: 20, h: 180, kind: 'wall' },
        { x: 760, y: 50, w: 20, h: 180, kind: 'wall' },
        // MRI Chamber / Central Hall partition (88px doorway x: 516..604)
        { x: 340, y: 230, w: 176, h: 20, kind: 'wall' },
        { x: 604, y: 230, w: 176, h: 20, kind: 'wall' },

        // West Garage Wing perimeter (x: 60..340, y: 230..560)
        { x: 60, y: 230, w: 280, h: 20, kind: 'wall' },
        { x: 60, y: 250, w: 20, h: 290, kind: 'wall' },
        { x: 60, y: 540, w: 280, h: 20, kind: 'wall' },
        // Garage -> Central Hall partition (80px doorway y: 355..435)
        { x: 320, y: 250, w: 20, h: 105, kind: 'wall' },
        { x: 320, y: 435, w: 20, h: 105, kind: 'wall' },

        // Central Industrial Hall 4 structural cover pillars (36x36)
        { x: 400, y: 305, w: 36, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 684, y: 305, w: 36, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 400, y: 445, w: 36, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 684, y: 445, w: 36, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },

        // West Garage Wing cover crates
        { x: 155, y: 295, w: 52, h: 34, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 155, y: 465, w: 52, h: 34, kind: 'cover', blocksBullets: true, blocksSight: false },

        // East Nomad Quarters perimeter (x: 780..1060, y: 310..620)
        { x: 780, y: 250, w: 20, h: 110, kind: 'wall' },
        // 80px doorway y: 360..440
        { x: 780, y: 440, w: 20, h: 160, kind: 'wall' },
        { x: 780, y: 310, w: 280, h: 20, kind: 'wall' },
        { x: 1040, y: 310, w: 20, h: 310, kind: 'wall' },
        { x: 780, y: 600, w: 280, h: 20, kind: 'wall' },

        // East Nomad Quarters bunk & dossier counter
        { x: 945, y: 349, w: 70, h: 32, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 907, y: 501, w: 56, h: 38, kind: 'counter', blocksBullets: true, blocksSight: false },

        // South Lobby perimeter (x: 320..780, y: 540..770)
        // Central Hall / South Lobby partition (96px doorway x: 512..608)
        { x: 320, y: 540, w: 192, h: 20, kind: 'wall' },
        { x: 608, y: 540, w: 172, h: 20, kind: 'wall' },
        { x: 320, y: 560, w: 20, h: 210, kind: 'wall' },
        { x: 760, y: 560, w: 20, h: 210, kind: 'wall' },
        { x: 320, y: 750, w: 460, h: 20, kind: 'wall' },

        // South Lobby rundown reception desk & cover pillars
        { x: 375, y: 620, w: 120, h: 24, kind: 'counter', blocksBullets: true, blocksSight: false },
        { x: 660, y: 625, w: 36, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 430, y: 690, w: 36, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
      ],
      lights: [
        // North MRI Extraction Chamber intense purple magnetic glow
        { x: 560, y: 128, radius: 210, color: 0xc84bff, alpha: 0.44, pulseSpeed: 2.6, pulseAmount: 0.1 },
        // Pulsing red Trauma Team neck blocker glow
        { x: 602, y: 132, radius: 58, color: 0xff2a4b, alpha: 0.4, pulseSpeed: 5.5, pulseAmount: 0.2 },
        // Central Hall flickering work lights
        { x: 560, y: 390, radius: 195, color: 0x38bdf8, alpha: 0.14, flicker: true },
        // West Garage dim amber lamp
        { x: 185, y: 395, radius: 150, color: 0xffb000, alpha: 0.16 },
        // East Nomad Quarters terminal glow
        { x: 935, y: 520, radius: 120, color: 0x33ff88, alpha: 0.18, pulseSpeed: 2.4, pulseAmount: 0.04 },
        // South Lobby dim dusty neon
        { x: 560, y: 660, radius: 170, color: 0xff4fd8, alpha: 0.16 },
      ],
      props: [
        {
          id: 'prop_hotel_mri',
          x: 560,
          y: 128,
          textureKey: 'prop_mri_machine',
          depth: 20,
          label: 'MRI EXTRACTOR',
          labelColor: '#c84bff',
        },
        {
          id: 'prop_garage_crates_n',
          x: 181,
          y: 312,
          textureKey: 'prop_crates',
          depth: 20,
        },
        {
          id: 'prop_garage_crates_s',
          x: 181,
          y: 482,
          textureKey: 'prop_crates',
          depth: 20,
        },
        {
          id: 'prop_nomad_bunk',
          x: 980,
          y: 365,
          textureKey: 'prop_bunk_bed',
          depth: 20,
        },
        {
          id: 'prop_nomad_visa_table',
          x: 935,
          y: 520,
          textureKey: 'prop_visa_dossier',
          depth: 20,
          label: 'VISAS & ENCRYPTED LOGS',
          labelColor: '#33ff88',
        },
        {
          id: 'prop_lobby_desk',
          x: 435,
          y: 632,
          textureKey: 'prop_kiosk',
          scale: 1.3,
          depth: 20,
          label: 'RECEPTION DESK',
          labelColor: '#94a3b8',
        },
      ],
      signs: [
        { x: 560, y: 82, text: 'MRI EXTRACTION CHAMBER', color: '#e879f9', fontSize: 10 },
        { x: 185, y: 266, text: 'WEST GARAGE WING', color: '#ffb000', fontSize: 10 },
        { x: 920, y: 325, text: 'NOMAD QUARTERS', color: '#33ff88', fontSize: 10 },
        { x: 560, y: 738, text: 'FRONT DOUBLE DOORS // EXIT TO STREET', color: '#00f0ff', fontSize: 9 },
        { x: 108, y: 395, text: 'GARAGE\nEXIT', color: '#33ff88', fontSize: 8, rotation: -Math.PI / 2 },
      ],
    },
  },
};
