import type { LevelDefinition } from '@/core/Types';

export const COMBAT_ZONE_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act1_combat_zone',
  title: 'STATE OF EMERGENCY & EASTERN COMBAT ZONE',
  subtitle: 'PARIS, 2083 — ACT I, EPISODE 4',
  timestamp: 'TUESDAY, 8:53 PM',
  defaultZoneId: 'combat_zone_streets',
  zones: {
    // =========================================================================
    // ZONE 1: EASTERN COMBAT ZONE STREETS (3200 x 1560)
    // Expansive multi-block Paris wasteland:
    //   Block 1 (x 24..560):    West EU Military Checkpoint & Taxi Drop-off
    //   Block 2 (x 560..1460):  Desolate Neon Avenue, Automated Kiosk, Vagrants, Rooftop Scare
    //   Block 3 (x 1460..2260): Rue de Bagnolet & Shelter Paris East (117 Rue de Bagnolet)
    //   Block 4 (x 2260..2520): Rain-Drenched East Connector & Sector Security Gate
    //   Block 5 (x 2520..3176): Old Town Square, Hologram Pedestal & V-Shaped Street Fork
    // =========================================================================
    combat_zone_streets: {
      id: 'combat_zone_streets',
      name: 'Eastern Combat Zone',
      hudLabel: 'PARIS // EASTERN COMBAT ZONE',
      width: 3200,
      height: 1560,
      rainIntensity: 0.9,
      rainAudioLevel: 0.065,
      musicMode: 'combat_zone_ambient',
      defaultSpawn: { x: 165, y: 1140, angle: 0 },
      exteriorRects: [{ x: 24, y: 24, w: 3152, h: 1512 }],
      floors: [
        // Base rain-slick Combat Zone asphalt across the whole district
        { x: 24, y: 24, w: 3152, h: 1512, textureKey: 'tile_combat_asphalt', area: 'outdoor' },

        // Block 1: West EU Checkpoint concrete apron
        { x: 24, y: 800, w: 460, h: 660, textureKey: 'tile_sidewalk', area: 'outdoor' },

        // Block 2: North Avenue sidewalk & Automated Kiosk pad
        { x: 484, y: 760, w: 980, h: 120, textureKey: 'tile_sidewalk', area: 'outdoor' },
        // Block 2: South Avenue sidewalk, ForeignLegion ad & Vagrant underpass alcove
        { x: 484, y: 1280, w: 1780, h: 256, textureKey: 'tile_sidewalk', area: 'outdoor' },

        // Block 3: Rue de Bagnolet cross-street & 6-car west parking lot
        { x: 1464, y: 120, w: 236, h: 760, textureKey: 'tile_asphalt', area: 'outdoor' },
        // Block 3: Shelter Paris East front sidewalk apron
        { x: 1464, y: 620, w: 780, h: 220, textureKey: 'tile_sidewalk', area: 'outdoor' },
        // Block 3: Shelter Paris East ground-floor interior threshold preview
        { x: 1722, y: 142, w: 416, h: 456, textureKey: 'tile_hotel_grunge', area: 'indoor' },

        // Block 4: East connector corridor sidewalks
        { x: 2244, y: 760, w: 280, h: 60, textureKey: 'tile_sidewalk', area: 'outdoor' },
        { x: 2244, y: 1110, w: 280, h: 60, textureKey: 'tile_sidewalk', area: 'outdoor' },

        // Block 5: Vast Old Town Square cobblestone/sidewalk plaza
        { x: 2524, y: 160, w: 652, h: 1240, textureKey: 'tile_sidewalk', area: 'outdoor' },
        // Block 5: Square central wet asphalt intersection & east street fork
        { x: 2524, y: 660, w: 652, h: 260, textureKey: 'tile_combat_asphalt', area: 'outdoor' },
      ],
      walls: [
        // Outer world boundary (24px)
        { x: 0, y: 0, w: 3200, h: 24, kind: 'wall' },
        { x: 0, y: 1536, w: 3200, h: 24, kind: 'wall' },
        { x: 0, y: 0, w: 24, h: 1560, kind: 'wall' },
        { x: 3176, y: 0, w: 24, h: 1560, kind: 'wall' },

        // ---- BLOCK 1: EU CHECKPOINT & WEST TENEMENTS ----
        // Sealed abandoned tenement block north of the EU checkpoint
        { x: 24, y: 24, w: 540, h: 736, kind: 'wall' },
        // EU Military Checkpoint barricades (190px open lane y: 1050..1240)
        { x: 420, y: 810, w: 26, h: 240, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 420, y: 1240, w: 26, h: 220, kind: 'cover', blocksBullets: true, blocksSight: false },

        // ---- BLOCK 2: WEST-CENTRAL AVENUE, AUTOMATED MART & RUINS ----
        // Derelict north block behind the Automated Mart (x: 564..1440, y: 24..640)
        { x: 564, y: 24, w: 876, h: 616, kind: 'wall' },

        // 24H Automated Robotic Kiosk booth (x: 780..910, y: 690..804)
        { x: 780, y: 690, w: 130, h: 18, kind: 'wall' },
        { x: 780, y: 690, w: 18, h: 114, kind: 'wall' },
        { x: 892, y: 690, w: 18, h: 114, kind: 'wall' },
        {
          id: 'automated_kiosk_glass',
          x: 798,
          y: 786,
          w: 94,
          h: 18,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },

        // Avenue concrete median cover islands (creating atmospheric street lanes)
        { x: 740, y: 1060, w: 140, h: 22, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1180, y: 1060, w: 160, h: 22, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1660, y: 1060, w: 150, h: 22, kind: 'cover', blocksBullets: true, blocksSight: false },

        // South Avenue Billboard frames
        {
          id: 'billboard_fl_frame',
          x: 794,
          y: 1420,
          w: 92,
          h: 16,
          kind: 'cover',
          blocksBullets: true,
          blocksSight: false,
        },
        {
          id: 'billboard_tt_frame',
          x: 1814,
          y: 1420,
          w: 92,
          h: 16,
          kind: 'cover',
          blocksBullets: true,
          blocksSight: false,
        },

        // Vagrant Overpass Alcove side walls (open on north side facing street)
        { x: 1120, y: 1330, w: 18, h: 190, kind: 'wall' },
        { x: 1360, y: 1330, w: 18, h: 190, kind: 'wall' },

        // ---- BLOCK 3: SHELTER PARIS EAST (117 RUE DE BAGNOLET) ----
        // Exterior shell (x: 1700..2160, y: 120..620)
        { x: 1700, y: 120, w: 460, h: 22, kind: 'wall' },
        { x: 2138, y: 120, w: 22, h: 500, kind: 'wall' },
        // West wall with 76px Garage Door (y: 360..436)
        { x: 1700, y: 142, w: 22, h: 218, kind: 'wall' },
        {
          id: 'hotel_garage_door',
          x: 1700,
          y: 360,
          w: 22,
          h: 76,
          kind: 'door',
          doorFlag: 'combatZone.garageUnlocked',
        },
        { x: 1700, y: 436, w: 22, h: 184, kind: 'wall' },
        // South facade with 96px Front Double Doors (x: 1882..1978)
        { x: 1722, y: 598, w: 160, h: 22, kind: 'wall' },
        {
          id: 'hotel_front_door',
          x: 1882,
          y: 598,
          w: 96,
          h: 22,
          kind: 'door',
          doorFlag: 'combatZone.frontDoorUnlocked',
        },
        { x: 1978, y: 598, w: 160, h: 22, kind: 'wall' },

        // ---- BLOCK 4: EAST CONNECTOR CORRIDOR & SECTOR SECURITY SHUTTER ----
        // Heavy tenement dividers separating Shelter Paris East from the Old Town Square
        { x: 2250, y: 24, w: 250, h: 776, kind: 'wall' },
        { x: 2250, y: 1120, w: 250, h: 416, kind: 'wall' },
        // East Sector Security Shutter across the connector avenue (160px wide y: 880..1040)
        { x: 2340, y: 800, w: 26, h: 80, kind: 'wall' },
        {
          id: 'hammerhead_square_gate',
          x: 2340,
          y: 880,
          w: 26,
          h: 160,
          kind: 'door',
          doorFlag: 'combatZone.jadeRescued',
        },
        { x: 2340, y: 1040, w: 26, h: 80, kind: 'wall' },

        // ---- BLOCK 5: OLD TOWN SQUARE & V-SHAPED BUILDING FORK ----
        { x: 2940, y: 180, w: 236, h: 190, kind: 'wall' },
        { x: 2940, y: 1190, w: 236, h: 190, kind: 'wall' },
        // V-shaped wedge building behind the hologram splitting the eastern road
        { x: 3020, y: 660, w: 156, h: 240, kind: 'wall' },
      ],
      lights: [
        // Block 1: EU Checkpoint floodlights
        { x: 240, y: 1020, radius: 220, color: 0x38bdf8, alpha: 0.25 },
        { x: 390, y: 1180, radius: 180, color: 0x00f0ff, alpha: 0.18 },

        // Block 2: Automated Kiosk harsh fluorescent green glow
        { x: 845, y: 760, radius: 150, color: 0x33ff88, alpha: 0.22, pulseSpeed: 2.1, pulseAmount: 0.04 },
        // Block 2: ForeignLegion billboard amber wash
        { x: 840, y: 1390, radius: 190, color: 0xffb000, alpha: 0.24, pulseSpeed: 1.9, pulseAmount: 0.05 },
        // Block 2: Dim vagrant underpass glow
        { x: 1240, y: 1410, radius: 140, color: 0x38bdf8, alpha: 0.14, flicker: true },

        // Block 3: Shelter Paris East flickering multi-color facade lights
        { x: 1810, y: 590, radius: 125, color: 0xff4fd8, alpha: 0.24, flicker: true },
        { x: 1930, y: 615, radius: 155, color: 0xffb000, alpha: 0.24, pulseSpeed: 2.4, pulseAmount: 0.05 },
        { x: 2045, y: 590, radius: 115, color: 0x00f0ff, alpha: 0.2, flicker: true },
        // Prominent pulsing purple light in the 2nd-floor far-right window
        { x: 2095, y: 220, radius: 200, color: 0xc84bff, alpha: 0.56, pulseSpeed: 2.9, pulseAmount: 0.15 },
        // West Garage keylock glow
        { x: 1676, y: 398, radius: 95, color: 0x33ff88, alpha: 0.24, pulseSpeed: 3.3, pulseAmount: 0.05 },
        // Block 3: Trauma Team billboard cyan-teal wash
        { x: 1860, y: 1390, radius: 200, color: 0x2dd4bf, alpha: 0.26, pulseSpeed: 2.2, pulseAmount: 0.05 },

        // Block 4: Connector corridor sodium streetlamp
        { x: 2350, y: 960, radius: 165, color: 0xffb000, alpha: 0.18, flicker: true },

        // Block 5: Old Town Square towering hologram projection wash & ad billboards
        { x: 2860, y: 740, radius: 330, color: 0x00f0ff, alpha: 0.36, pulseSpeed: 2.5, pulseAmount: 0.08 },
        { x: 2670, y: 360, radius: 185, color: 0xffb000, alpha: 0.22 },
        { x: 2670, y: 1210, radius: 185, color: 0x2dd4bf, alpha: 0.24 },
      ],
      props: [
        // Block 1: West EU Checkpoint props
        {
          id: 'prop_cz_taxi',
          x: 130,
          y: 1270,
          textureKey: 'prop_taxi',
          depth: 22,
          label: 'ZHENGDRIVE TAXI',
          labelColor: '#ffb000',
        },
        {
          id: 'prop_cz_eu_apc',
          x: 265,
          y: 980,
          textureKey: 'prop_eu_apc',
          depth: 22,
          label: 'EU GARRISON APC',
          labelColor: '#38bdf8',
        },
        {
          id: 'prop_cz_barricade_n',
          x: 433,
          y: 930,
          textureKey: 'prop_barricade_eu',
          rotation: Math.PI / 2,
          depth: 21,
        },
        {
          id: 'prop_cz_barricade_s',
          x: 433,
          y: 1350,
          textureKey: 'prop_barricade_eu',
          rotation: Math.PI / 2,
          depth: 21,
        },
        {
          id: 'prop_curfew_terminal',
          x: 355,
          y: 915,
          textureKey: 'prop_kiosk',
          scale: 0.82,
          depth: 21,
          label: 'CURFEW TERMINAL',
          labelColor: '#00f0ff',
        },

        // Block 2: Automated Robotic Kiosk
        {
          id: 'prop_cz_kiosk',
          x: 845,
          y: 770,
          textureKey: 'prop_automated_kiosk',
          depth: 20,
          label: 'AUTOMATED KIOSK',
          labelColor: '#33ff88',
        },

        // Block 2: ForeignLegion Billboard
        {
          id: 'prop_cz_billboard_fl',
          x: 840,
          y: 1396,
          textureKey: 'prop_billboard_fl',
          depth: 21,
          label: 'FOREIGNLEGION AD',
          labelColor: '#ffb000',
        },

        // Block 3: Shelter Paris East Garage Hack Console
        {
          id: 'prop_hotel_garage_console',
          x: 1676,
          y: 398,
          textureKey: 'prop_kiosk',
          rotation: Math.PI / 2,
          scale: 0.7,
          depth: 20,
          label: 'GARAGE KEYLOCK',
          labelColor: '#33ff88',
        },

        // Block 3: Trauma Team Billboard
        {
          id: 'prop_cz_billboard_tt',
          x: 1860,
          y: 1396,
          textureKey: 'prop_billboard_tt',
          depth: 21,
          label: 'TRAUMA TEAM AD',
          labelColor: '#2dd4bf',
        },

        // Block 5: Old Town Square street emitter & billboards (no premature Hammerhead name!)
        {
          id: 'prop_hs_pedestal',
          x: 2860,
          y: 740,
          textureKey: 'prop_holo_pedestal',
          depth: 19,
          label: 'STREET HOLO-EMITTER',
          labelColor: '#00f0ff',
        },
        {
          id: 'prop_hs_billboard_n',
          x: 2670,
          y: 360,
          textureKey: 'prop_billboard_fl',
          depth: 20,
        },
        {
          id: 'prop_hs_billboard_s',
          x: 2670,
          y: 1210,
          textureKey: 'prop_billboard_tt',
          depth: 20,
        },
      ],
      signs: [
        { x: 255, y: 845, text: 'EU GARRISON // 10:00 PM CURFEW CHECKPOINT', color: '#38bdf8', fontSize: 10 },
        { x: 845, y: 678, text: '24H AUTOMATED MART', color: '#33ff88', fontSize: 10 },
        { x: 840, y: 1362, text: 'FOREIGNLEGION — "JOIN THE FUTURE"', color: '#ffb000', fontSize: 10 },
        { x: 1240, y: 1322, text: 'UNDERPASS SHELTER', color: '#64748b', fontSize: 9 },
        { x: 1580, y: 210, text: '6-CAR PARKING', color: '#64748b', fontSize: 10 },
        { x: 1930, y: 580, text: 'SHELTER PARIS EAST\n117 RUE DE BAGNOLET', color: '#ff4fd8', fontSize: 12 },
        { x: 2095, y: 220, text: '2F WINDOW', color: '#e879f9', fontSize: 9 },
        { x: 1860, y: 1362, text: 'DON’T LEAVE IT TO CHANCE. TRAUMA TEAM.', color: '#2dd4bf', fontSize: 10 },
        { x: 2353, y: 842, text: 'EAST SECTOR // LA PITT APPROACH', color: '#ffb000', fontSize: 9 },
        { x: 2860, y: 696, text: 'PLACE DE L’EST // SECTOR 20', color: '#38bdf8', fontSize: 11 },
      ],
    },

    // =========================================================================
    // ZONE 2: SHELTER PARIS EAST INTERIOR (1120 x 820)
    // South Lobby, West Garage Wing, Central Industrial Hall, East Nomad Quarters, North MRI Chamber
    // =========================================================================
    shelter_paris_east: {
      id: 'shelter_paris_east',
      name: 'Shelter Paris East',
      hudLabel: 'SHELTER PARIS EAST // INTERIOR',
      width: 1120,
      height: 820,
      rainIntensity: 0.15,
      rainAudioLevel: 0.025,
      musicMode: 'apartment',
      defaultSpawn: { x: 560, y: 705, angle: -Math.PI / 2 },
      exteriorRects: [{ x: 24, y: 24, w: 1072, h: 772 }],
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
        // Pulsing red neck blocker glow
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
