import type { LevelDefinition } from '@/core/Types';

export const GROTTO_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act1_halo_grotto',
  title: 'THE GRIZZLY GROTTO',
  subtitle: 'PARIS, 2083 — ACT I, EPISODE 1',
  timestamp: 'TUESDAY, 6:21 PM',
  defaultZoneId: 'grotto_bar',
  zones: {
    // =========================================================================
    // SEINE BRIDGE, LOBBY, MAIN BAR, DJ STAGE, BATHROOM, STORAGE/OFFICE, HOUSE
    // =========================================================================
    grotto_bar: {
      id: 'grotto_bar',
      name: 'The Grizzly Grotto',
      hudLabel: 'PARIS // THE GRIZZLY GROTTO',
      width: 1240,
      height: 840,
      rainIntensity: 1.0,
      rainAudioLevel: 0.065,
      musicMode: 'grotto_ambient',
      defaultSpawn: { x: 110, y: 490, angle: 0 },
      exteriorRects: [
        { x: 24, y: 24, w: 256, h: 792 },
      ],
      floors: [
        // Seine River water north & south of the bridge
        { x: 24, y: 24, w: 166, h: 396, textureKey: 'tile_water', area: 'outdoor' },
        { x: 24, y: 560, w: 166, h: 256, textureKey: 'tile_water', area: 'outdoor' },
        // Wet bridge deck leading east toward the bar
        { x: 24, y: 420, w: 166, h: 140, textureKey: 'tile_asphalt', area: 'outdoor' },
        // Riverbank concrete sidewalk along building west facade
        { x: 190, y: 60, w: 90, h: 730, textureKey: 'tile_sidewalk', area: 'outdoor' },

        // Lobby & Main Bar sticky club floor
        { x: 298, y: 78, w: 632, h: 694, textureKey: 'tile_bar_floor', area: 'indoor' },
        // Unisex Bathroom (North-West)
        { x: 298, y: 78, w: 176, h: 206, textureKey: 'tile_bathroom', area: 'indoor' },
        // Northern DJ Stage
        { x: 520, y: 78, w: 360, h: 137, textureKey: 'tile_stage', area: 'indoor' },

        // Storage Room & Owner's Office (North-East)
        { x: 948, y: 78, w: 250, h: 362, textureKey: 'tile_storage', area: 'indoor' },
        // Owner's House Living Area (Mid-South-East)
        { x: 948, y: 458, w: 250, h: 157, textureKey: 'tile_apartment', area: 'indoor' },
        // Owner's Bedroom (South-East)
        { x: 948, y: 631, w: 250, h: 141, textureKey: 'tile_apartment', tint: 0xdfd0dc, area: 'indoor' },
      ],
      walls: [
        // World boundary
        { x: 0, y: 0, w: 1240, h: 24, kind: 'wall' },
        { x: 0, y: 816, w: 1240, h: 24, kind: 'wall' },
        { x: 0, y: 0, w: 24, h: 840, kind: 'wall' },
        { x: 1216, y: 0, w: 24, h: 840, kind: 'wall' },

        // Bridge railings & riverbank barriers (keep player on bridge & sidewalk)
        { x: 24, y: 410, w: 166, h: 10, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 24, y: 560, w: 166, h: 10, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 180, y: 60, w: 10, h: 360, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 180, y: 560, w: 10, h: 230, kind: 'railing', blocksBullets: false, blocksSight: false },
        // Closed-off riverbank stairs barrier at north sidewalk end
        { x: 190, y: 120, w: 90, h: 10, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 190, y: 780, w: 90, h: 10, kind: 'railing', blocksBullets: false, blocksSight: false },

        // Outer building shell (x: 280..1216, y: 60..790)
        { x: 280, y: 60, w: 936, h: 18, kind: 'wall' },
        { x: 280, y: 772, w: 936, h: 18, kind: 'wall' },
        { x: 1198, y: 60, w: 18, h: 730, kind: 'wall' },

        // West facade with main entrance doorway (y: 450..530, 80px wide)
        { x: 280, y: 60, w: 18, h: 390, kind: 'wall' },
        { x: 280, y: 530, w: 18, h: 260, kind: 'wall' },

        // Unisex Bathroom walls (x: 298..490, y: 78..300)
        // East wall
        { x: 474, y: 78, w: 16, h: 222, kind: 'wall' },
        // South wall with 78px doorway (x: 396..474)
        { x: 298, y: 284, w: 98, h: 16, kind: 'wall' },
        // Stall divider inside bathroom (x: 405..415, y: 78..150)
        { x: 405, y: 78, w: 10, h: 72, kind: 'wall' },

        // Partial Lobby / Main Bar divider (south section only: y: 560..772), leaving 260px open archway north
        { x: 474, y: 560, w: 16, h: 212, kind: 'wall' },

        // Central Bar Counter (waist-high cover: blocks bullets & movement, allows sight)
        { x: 590, y: 610, w: 190, h: 40, kind: 'counter', blocksBullets: true, blocksSight: false },

        // Main Bar Round Cover Tables (38x38 colliders centered inside 46x46 prop_round_table)
        { x: 556, y: 291, w: 38, h: 38, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 741, y: 291, w: 38, h: 38, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 556, y: 446, w: 38, h: 38, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 716, y: 446, w: 38, h: 38, kind: 'cover', blocksBullets: true, blocksSight: false },
        // Houston's dim corner booth table & Mitch/Kostika's corner booth table
        { x: 856, y: 316, w: 38, h: 38, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 846, y: 691, w: 38, h: 38, kind: 'cover', blocksBullets: true, blocksSight: false },

        // East Interior Partition Wall (x: 930..948)
        // Top segment above Storage doorway (y: 78..120)
        { x: 930, y: 78, w: 18, h: 42, kind: 'wall' },
        // Storage doorway: y: 120..195 (75px wide open)
        // Middle segment between Storage doorway and Owner's House door (y: 195..500)
        { x: 930, y: 195, w: 18, h: 305, kind: 'wall' },
        // Owner's House locked door (y: 500..576, 76px wide)
        {
          id: 'owners_house_door',
          x: 930,
          y: 500,
          w: 18,
          h: 76,
          kind: 'door',
          doorFlag: 'grotto.houseUnlocked',
        },
        // Bottom segment below Owner's House door (y: 576..772)
        { x: 930, y: 576, w: 18, h: 196, kind: 'wall' },

        // Storage / Owner's Office divider (y: 250..266), 80px doorway at x: 1030..1110
        { x: 948, y: 250, w: 82, h: 16, kind: 'wall' },
        { x: 1110, y: 250, w: 88, h: 16, kind: 'wall' },

        // Owner's Office / Owner's House solid divider (y: 440..458)
        { x: 948, y: 440, w: 250, h: 18, kind: 'wall' },

        // Owner's House Living Area / Bedroom divider (y: 615..631), 78px doorway at x: 1020..1098
        { x: 948, y: 615, w: 72, h: 16, kind: 'wall' },
        { x: 1098, y: 615, w: 100, h: 16, kind: 'wall' },
      ],
      lights: [
        // Harsh exterior neon bar sign washing over the rainy Seine bridge
        { x: 250, y: 490, radius: 195, color: 0xff2a4b, alpha: 0.3, pulseSpeed: 2.6, pulseAmount: 0.06 },
        { x: 115, y: 490, radius: 155, color: 0x00f0ff, alpha: 0.14, pulseSpeed: 1.8, pulseAmount: 0.04 },
        // Blinding red graffiti-paint ad billboard inside the lobby
        { x: 335, y: 575, radius: 155, color: 0xff1e38, alpha: 0.44, pulseSpeed: 4.5, pulseAmount: 0.12 },
        // Glitchy vending machine cool cyan glow
        { x: 446, y: 635, radius: 95, color: 0x38bdf8, alpha: 0.22, flicker: true },
        // Northern DJ stage holographic violet/cyan glow
        { x: 700, y: 120, radius: 225, color: 0xc084fc, alpha: 0.28, pulseSpeed: 2.4, pulseAmount: 0.07 },
        { x: 640, y: 110, radius: 125, color: 0x00f0ff, alpha: 0.16, pulseSpeed: 3.2, pulseAmount: 0.05 },
        // Dim bar counter amber glow
        { x: 685, y: 630, radius: 170, color: 0xffb000, alpha: 0.16, flicker: true },
        // Owner's office CCTV green terminal glow
        { x: 1140, y: 325, radius: 105, color: 0x33ff88, alpha: 0.18 },
        // Owner's house TV glow
        { x: 1145, y: 505, radius: 95, color: 0x38bdf8, alpha: 0.16 },
      ],
      props: [
        // Exterior dumpster against building wall
        { x: 260, y: 330, textureKey: 'prop_dumpster', rotation: Math.PI / 2, depth: 20 },

        // Lobby: 3 spin roulette machines, empty receptionist desk, ad billboard, glitchy vending
        { x: 326, y: 625, textureKey: 'prop_roulette', depth: 20 },
        { x: 326, y: 672, textureKey: 'prop_roulette', depth: 20 },
        { x: 326, y: 719, textureKey: 'prop_roulette', depth: 20 },
        { x: 405, y: 742, textureKey: 'prop_kiosk', depth: 20 },
        { x: 314, y: 575, textureKey: 'prop_kiosk', rotation: Math.PI / 2, depth: 20, label: 'ZHENGIO AD', labelColor: '#ff2a4b' },
        { x: 448, y: 635, textureKey: 'prop_vending', depth: 20, label: 'ZETATECH VENDING', labelColor: '#38bdf8' },

        // Unisex Bathroom: sinks, 2 toilets, hidden SMG in right stall cistern
        { x: 312, y: 175, textureKey: 'prop_sink', rotation: Math.PI / 2, depth: 20 },
        { x: 374, y: 102, textureKey: 'prop_toilet', depth: 20 },
        { x: 444, y: 102, textureKey: 'prop_toilet', depth: 20 },
        {
          id: 'bathroom_smg',
          x: 444,
          y: 102,
          textureKey: 'prop_smg_pickup',
          depth: 25,
          label: 'TECH ASSAULT II',
          labelColor: '#33ff88',
          hideWhenFlag: 'grotto.smgLooted',
        },

        // DJ Stage & Main Bar
        { x: 700, y: 148, textureKey: 'prop_dj_booth', depth: 20 },
        { x: 545, y: 118, textureKey: 'prop_crates', depth: 20 },
        { x: 855, y: 118, textureKey: 'prop_crates', depth: 20 },
        { x: 685, y: 630, textureKey: 'prop_bar_counter', depth: 20 },
        { x: 575, y: 310, textureKey: 'prop_round_table', depth: 19 },
        { x: 760, y: 310, textureKey: 'prop_round_table', depth: 19 },
        { x: 575, y: 465, textureKey: 'prop_round_table', depth: 19 },
        { x: 735, y: 465, textureKey: 'prop_round_table', depth: 19 },
        { x: 875, y: 335, textureKey: 'prop_round_table', depth: 19 },
        { x: 865, y: 710, textureKey: 'prop_round_table', depth: 19 },

        // Storage Room (North-East)
        { x: 1152, y: 114, textureKey: 'prop_crates', depth: 20 },
        { x: 1152, y: 182, textureKey: 'prop_crates', depth: 20 },
        { x: 1045, y: 106, textureKey: 'prop_notes_desk', depth: 20, label: 'MICROWAVE / FOOD', labelColor: '#94a3b8' },

        // Owner's Office (Mid-East)
        { x: 1142, y: 325, textureKey: 'prop_cctv_desk', depth: 20, label: 'CCTV PC', labelColor: '#33ff88' },
        { x: 1015, y: 414, textureKey: 'prop_wine_cabinet', depth: 20, label: 'CARDLOCK CABINET', labelColor: '#ffb000' },

        // Owner's House Living Area
        { x: 1145, y: 506, textureKey: 'prop_desk_balcony', depth: 20, label: 'TV / KIBBLE', labelColor: '#38bdf8' },
        { x: 1030, y: 488, textureKey: 'prop_notes_desk', depth: 20 },
        { x: 1165, y: 582, textureKey: 'prop_fridge', depth: 20, label: 'SMART FRIDGE', labelColor: '#00f0ff' },

        // Owner's Bedroom
        { x: 1148, y: 736, textureKey: 'prop_bed', depth: 20 },
        { x: 1005, y: 738, textureKey: 'prop_notes_desk', depth: 20 },
        {
          id: 'bedroom_techscanner',
          x: 1005,
          y: 736,
          textureKey: 'prop_techscanner',
          depth: 25,
          label: 'TECHSCANNER',
          labelColor: '#00f0ff',
          hideWhenFlag: 'grotto.techscannerLooted',
        },

        // Post-ambush fallen Damian by the DJ stage & ENS burner phone in lobby
        {
          id: 'damian_kia',
          x: 675,
          y: 192,
          textureKey: 'char_damian_kia',
          depth: 22,
          label: 'DAMIAN [KIA]',
          labelColor: '#ff2a4b',
          showWhenFlag: 'grotto.damianDead',
        },
        {
          id: 'grotto_ens_phone',
          x: 415,
          y: 495,
          textureKey: 'prop_burner_phone',
          depth: 24,
          label: 'ENS BURNER PHONE',
          labelColor: '#ffb000',
          showWhenFlag: 'grotto.ensPhoneVisible',
          hideWhenFlag: 'grotto.ensPhoneLooted',
        },
      ],
      signs: [
        { x: 258, y: 490, text: 'THE GRIZZLY\nGROTTO', color: '#ff2a4b', fontSize: 11, rotation: -Math.PI / 2 },
        { x: 235, y: 100, text: 'RIVERBANK STAIRS\n[CLOSED]', color: '#ff6b7a', fontSize: 9 },
        { x: 350, y: 575, text: 'ZHENGIO AUGS\nTIRED OF YOUR MEAT?', color: '#ff2a4b', fontSize: 9 },
        { x: 700, y: 90, text: 'HOLO-STAGE // AMBIENT SET', color: '#c084fc', fontSize: 10 },
        { x: 386, y: 266, text: 'UNISEX WC', color: '#7dd3fc', fontSize: 9 },
        { x: 938, y: 158, text: 'STORAGE', color: '#94a3b8', fontSize: 9, rotation: -Math.PI / 2 },
        { x: 938, y: 538, text: 'KEYLOCK\nDC 15', color: '#ffb000', fontSize: 8, rotation: -Math.PI / 2 },
        { x: 1142, y: 392, text: 'OVERDUE BILLS', color: '#fbbf24', fontSize: 8 },
      ],
    },
  },
};
