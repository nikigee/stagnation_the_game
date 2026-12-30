import type { LevelDefinition } from '@/core/Types';

export const FLATHEAD_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act2_flathead',
  title: 'ALL-FOODS: THE FLATHEAD',
  subtitle: 'NORTHSIDE ALL-FOODS → MEDICAL CENTER PENTHOUSE — EP. 10A',
  timestamp: 'WEDNESDAY, 6:15 AM',
  defaultZoneId: 'all_foods_factory',
  zones: {
    // =========================================================================
    // ZONE 1: NORTHSIDE ALL-FOODS SYNTH-MEAT FACTORY (2160 x 980)
    // West Loading Bay -> Central Synth-Meat Conveyor Floor -> East Cyber-Vault (ROYCE + Flathead)
    // =========================================================================
    all_foods_factory: {
      id: 'all_foods_factory',
      name: 'All-Foods Plant — Northside District',
      hudLabel: 'NORTHSIDE // ALL-FOODS PLANT',
      width: 2160,
      height: 980,
      rainIntensity: 0.14,
      rainAudioLevel: 0.02,
      musicMode: 'all_foods_factory',
      defaultSpawn: { x: 148, y: 490, angle: 0 },
      floors: [
        { x: 0, y: 0, w: 2160, h: 980, textureKey: 'tile_factory_floor', area: 'indoor' },
      ],
      walls: [
        // Outer industrial factory walls
        { x: 0, y: 0, w: 2160, h: 36, kind: 'wall', color: 0x1d1116, strokeColor: 0xff2a4b },
        { x: 0, y: 944, w: 2160, h: 36, kind: 'wall', color: 0x1d1116, strokeColor: 0xff2a4b },
        { x: 0, y: 0, w: 36, h: 980, kind: 'wall', color: 0x1d1116, strokeColor: 0xff2a4b },
        { x: 2124, y: 0, w: 36, h: 980, kind: 'wall', color: 0x1d1116, strokeColor: 0xff2a4b },

        // Partition 1: Loading Bay -> Conveyor Floor (wide 200px central gate y: 390..590)
        { x: 644, y: 36, w: 24, h: 354, kind: 'wall', color: 0x26151c, strokeColor: 0xff2a4b },
        { x: 644, y: 590, w: 24, h: 354, kind: 'wall', color: 0x26151c, strokeColor: 0xff2a4b },

        // Partition 2: Conveyor Floor -> Back Cyber-Vault (wide 200px central gate y: 390..590)
        { x: 1424, y: 36, w: 24, h: 354, kind: 'wall', color: 0x26151c, strokeColor: 0xff5a1f },
        { x: 1424, y: 590, w: 24, h: 354, kind: 'wall', color: 0x26151c, strokeColor: 0xff5a1f },

        // Room 1 Cover (Loading Bay crates & container)
        { x: 290, y: 310, w: 58, h: 52, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 290, y: 618, w: 58, h: 52, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 472, y: 170, w: 124, h: 52, kind: 'wall', color: 0x0d2238, strokeColor: 0x38bdf8 },
        { x: 472, y: 758, w: 124, h: 52, kind: 'wall', color: 0x271029, strokeColor: 0xf43f8e },

        // Room 2 Cover (Synth-Meat Conveyor Tables & Processing Pillars)
        { x: 824, y: 248, w: 152, h: 46, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 824, y: 686, w: 152, h: 46, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1126, y: 248, w: 152, h: 46, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1126, y: 686, w: 152, h: 46, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1020, y: 466, w: 48, h: 48, kind: 'wall', color: 0x2b1820, strokeColor: 0xff5a1f },

        // Room 3 Cover (Back Cyber-Vault pillars & Flathead vault pedestal)
        { x: 1620, y: 284, w: 44, h: 92, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1620, y: 604, w: 44, h: 92, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1824, y: 200, w: 58, h: 52, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1824, y: 728, w: 58, h: 52, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1978, y: 467, w: 60, h: 46, kind: 'counter', blocksBullets: true, blocksSight: false },
      ],
      lights: [
        { x: 340, y: 490, radius: 260, color: 0xff2a4b, alpha: 0.24, pulseSpeed: 1.8, pulseAmount: 0.05 },
        { x: 1040, y: 490, radius: 340, color: 0xff5a1f, alpha: 0.24, pulseSpeed: 2.2, pulseAmount: 0.06 },
        { x: 1740, y: 490, radius: 310, color: 0xff2a4b, alpha: 0.28, pulseSpeed: 2.8, pulseAmount: 0.07 },
        { x: 2008, y: 490, radius: 190, color: 0x00f0ff, alpha: 0.26, pulseSpeed: 1.5, pulseAmount: 0.04 },
      ],
      props: [
        { x: 319, y: 336, textureKey: 'prop_crates', depth: 19 },
        { x: 319, y: 644, textureKey: 'prop_crates', depth: 19 },
        { x: 534, y: 196, textureKey: 'prop_container_cyan', depth: 19 },
        { x: 534, y: 784, textureKey: 'prop_container_magenta', depth: 19 },
        { x: 900, y: 271, textureKey: 'prop_conveyor_belt', depth: 19 },
        { x: 900, y: 709, textureKey: 'prop_conveyor_belt', depth: 19 },
        { x: 1202, y: 271, textureKey: 'prop_conveyor_belt', depth: 19 },
        { x: 1202, y: 709, textureKey: 'prop_conveyor_belt', depth: 19 },
        { x: 1853, y: 226, textureKey: 'prop_crates', depth: 19 },
        { x: 1853, y: 754, textureKey: 'prop_crates', depth: 19 },
        {
          x: 2008,
          y: 490,
          textureKey: 'prop_flathead_crate',
          depth: 20,
          label: 'FLATHEAD PROTOTYPE',
          labelColor: '#00f0ff',
        },
      ],
      signs: [
        { x: 340, y: 82, text: 'ALL-FOODS // LOADING BAY 04', color: '#ff2a4b', fontSize: 11 },
        { x: 1040, y: 82, text: 'SYNTH-MEAT PROCESSING FLOOR', color: '#ff5a1f', fontSize: 11 },
        { x: 1780, y: 82, text: 'MAELSTROM CHOP-VAULT // ROYCE', color: '#ff2a4b', fontSize: 11 },
      ],
    },

    // =========================================================================
    // ZONE 2: DEXTER DESHAWN'S MEDICAL CENTER PENTHOUSE SUITE (1180 x 700)
    // Wide panoramic east glass overlooking neon Baystate skyscrapers, large couch & quiet guests
    // =========================================================================
    dex_penthouse: {
      id: 'dex_penthouse',
      name: 'Dexter DeShawn’s Suite — Medical Center Penthouse',
      hudLabel: 'MEDICAL CENTER // DEX PENTHOUSE',
      width: 1180,
      height: 700,
      rainIntensity: 0.3,
      rainAudioLevel: 0.025,
      musicMode: 'dex_penthouse',
      defaultSpawn: { x: 248, y: 350, angle: 0 },
      exteriorRects: [{ x: 920, y: 0, w: 260, h: 700 }],
      floors: [
        // Dark night sky beyond the panoramic penthouse window (east)
        { x: 0, y: 0, w: 1180, h: 700, textureKey: 'tile_atlantic_clouds', area: 'outdoor' },
        // Sleek marble luxury penthouse interior
        { x: 120, y: 88, w: 800, h: 524, textureKey: 'tile_penthouse_marble', area: 'indoor' },
      ],
      walls: [
        // Penthouse walls (West elevator foyer, North/South concrete walls)
        { x: 104, y: 72, w: 18, h: 556, kind: 'wall', color: 0x1a1523, strokeColor: 0xfbbf24 },
        { x: 122, y: 72, w: 814, h: 18, kind: 'wall', color: 0x1a1523, strokeColor: 0xfbbf24 },
        { x: 122, y: 610, w: 814, h: 18, kind: 'wall', color: 0x1a1523, strokeColor: 0xfbbf24 },

        // Panoramic Floor-to-Ceiling East Window overlooking Medical Center's skyscrapers!
        {
          id: 'dex_panoramic_window',
          x: 918,
          y: 90,
          w: 18,
          h: 520,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },

        // Plush lounge couch & marble bar counter
        { x: 344, y: 472, w: 176, h: 54, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 360, y: 124, w: 146, h: 36, kind: 'counter', blocksBullets: true, blocksSight: false },
      ],
      lights: [
        { x: 360, y: 350, radius: 240, color: 0xfbbf24, alpha: 0.2, pulseSpeed: 0.8, pulseAmount: 0.02 },
        { x: 760, y: 350, radius: 280, color: 0x38bdf8, alpha: 0.2, pulseSpeed: 1.1, pulseAmount: 0.03 },
        { x: 860, y: 200, radius: 210, color: 0xf43f8e, alpha: 0.18 },
        { x: 860, y: 500, radius: 210, color: 0xc084fc, alpha: 0.18 },
      ],
      props: [
        {
          x: 432,
          y: 499,
          textureKey: 'prop_penthouse_couch',
          depth: 19,
          label: 'LOUNGE COUCH',
          labelColor: '#fbbf24',
        },
        {
          x: 433,
          y: 142,
          textureKey: 'prop_bar_counter',
          depth: 19,
          label: 'PRIVATE BAR',
          labelColor: '#fbbf24',
        },
      ],
      signs: [
        { x: 212, y: 118, text: 'PENTHOUSE LIFT // FLOOR 58', color: '#94a3b8', fontSize: 9 },
        { x: 812, y: 118, text: 'MEDICAL CENTER SKYLINE VIEW', color: '#38bdf8', fontSize: 9 },
      ],
    },
  },
};
