import type { LevelDefinition } from '@/core/Types';

export const EIFFEL_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act1_eiffel_tower',
  title: 'FOREIGNLEGION: EIFFEL TOWER',
  subtitle: 'PARIS, 2083 — ACT I, EPISODE 6',
  timestamp: 'TUESDAY, 10:30 PM',
  defaultZoneId: 'eiffel_restaurant',
  zones: {
    // =========================================================================
    // SINGLE CONTINUOUS VISUAL-NOVEL SETPIECE: EIFFEL TOWER LUXURY RESTAURANT
    // West Glass Elevator -> Empty Upscale Dining Hall -> Enora's Seafood Table
    // Under a Prominent NO SMOKING Sign -> Floor-to-Ceiling Panoramic Paris Skyline
    // =========================================================================
    eiffel_restaurant: {
      id: 'eiffel_restaurant',
      name: 'Eiffel Tower — Private Observation Restaurant',
      hudLabel: 'EIFFEL TOWER // PRIVATE RESTAURANT',
      width: 1320,
      height: 840,
      rainIntensity: 0.65,
      rainAudioLevel: 0.032,
      musicMode: 'eiffel_lounge',
      defaultSpawn: { x: 245, y: 420, angle: 0 },
      exteriorRects: [{ x: 980, y: 24, w: 316, h: 792 }],
      floors: [
        // High-altitude night sky & glowing Paris metropolis far below east windows
        { x: 980, y: 24, w: 316, h: 792, textureKey: 'tile_paris_night_sky', area: 'outdoor' },
        // Glass elevator vestibule on west wall
        { x: 48, y: 315, w: 180, h: 210, textureKey: 'tile_penthouse_marble', area: 'indoor' },
        // Main opulent hardwood & brass Eiffel Tower restaurant floor
        { x: 228, y: 84, w: 736, h: 672, textureKey: 'tile_eiffel_parquet', area: 'indoor' },
      ],
      walls: [
        // Outer boundary (24px)
        { x: 0, y: 0, w: 1320, h: 24, kind: 'wall' },
        { x: 0, y: 816, w: 1320, h: 24, kind: 'wall' },
        { x: 0, y: 0, w: 24, h: 840, kind: 'wall' },
        { x: 1296, y: 0, w: 24, h: 840, kind: 'wall' },

        // Restaurant north & south structural walls (Eiffel ironwork framing)
        { x: 212, y: 64, w: 768, h: 22, kind: 'wall' },
        { x: 212, y: 754, w: 768, h: 22, kind: 'wall' },

        // West Elevator Vestibule frame (leaves 170px doorway opening y: 335..505)
        { x: 24, y: 295, w: 204, h: 22, kind: 'wall' },
        { x: 24, y: 523, w: 204, h: 22, kind: 'wall' },
        { x: 212, y: 86, w: 20, h: 229, kind: 'wall' },
        { x: 212, y: 525, w: 20, h: 229, kind: 'wall' },

        // Floor-to-ceiling panoramic observation glass overlooking Paris & Notre Dame
        {
          id: 'eiffel_panoramic_glass',
          x: 964,
          y: 86,
          w: 18,
          h: 668,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },

        // Eiffel Tower structural iron-lattice interior support columns
        { x: 430, y: 215, w: 34, h: 34, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 430, y: 590, w: 34, h: 34, kind: 'cover', blocksBullets: true, blocksSight: false },

        // Enora's central white-tablecloth dining table (counter kind so characters frame tightly)
        { x: 640, y: 374, w: 112, h: 92, kind: 'counter', blocksBullets: true, blocksSight: false },
      ],
      lights: [
        // Warm golden upscale chandelier over Enora's private table
        { x: 696, y: 420, radius: 245, color: 0xfbbf24, alpha: 0.24, pulseSpeed: 1.4, pulseAmount: 0.03 },
        // Cool glass elevator arrival spill light
        { x: 165, y: 420, radius: 170, color: 0x38bdf8, alpha: 0.24 },
        // Distant affluent corner tables dim candle glow
        { x: 560, y: 160, radius: 140, color: 0xf59e0b, alpha: 0.16 },
        { x: 560, y: 675, radius: 140, color: 0xf59e0b, alpha: 0.16 },
        // Panoramic neon-violet & cyan Paris night glow outside east glass
        { x: 1110, y: 260, radius: 260, color: 0xc084fc, alpha: 0.22, pulseSpeed: 1.8, pulseAmount: 0.04 },
        { x: 1110, y: 580, radius: 260, color: 0x38bdf8, alpha: 0.22, pulseSpeed: 2.1, pulseAmount: 0.04 },
      ],
      props: [
        // West glass elevator brass doors
        { x: 68, y: 420, textureKey: 'prop_elevator_doors', depth: 20, label: 'PRIVATE LIFT', labelColor: '#38bdf8' },
        // Enora's private dining table with fresh real seafood platter & holo-tablet
        { x: 696, y: 420, textureKey: 'prop_dining_table', depth: 20 },
        { x: 706, y: 416, textureKey: 'prop_seafood_platter', depth: 22, label: 'FRESH SEAFOOD', labelColor: '#fbbf24' },
        {
          id: 'prop_enora_tablet',
          x: 672,
          y: 432,
          textureKey: 'prop_holo_tablet',
          depth: 23,
          showWhenFlag: 'eiffel.tabletActive',
        },
        // Prominent NO SMOKING placard right above Enora's table (which she blatantly ignores!)
        { x: 785, y: 318, textureKey: 'prop_no_smoking_sign', depth: 22, label: 'NO SMOKING', labelColor: '#ff2a4b' },
        // Two distant tables with quiet affluent corporate types
        { x: 560, y: 155, textureKey: 'prop_round_table', depth: 20 },
        { x: 560, y: 685, textureKey: 'prop_round_table', depth: 20 },
        // Upscale champagne bar against west partition
        { x: 315, y: 120, textureKey: 'prop_champagne_bar', depth: 20, label: 'RESTAURANT BAR', labelColor: '#fbbf24' },
      ],
      signs: [
        { x: 696, y: 102, text: 'LE SOMMET // EIFFEL OBSERVATION DINING', color: '#fbbf24', fontSize: 11 },
        { x: 928, y: 420, text: 'PARIS SKYLINE // 10:30 PM CURFEW', color: '#38bdf8', fontSize: 9, rotation: -Math.PI / 2 },
        { x: 162, y: 332, text: 'FOREIGNLEGION VIP ACCESS', color: '#ff2a4b', fontSize: 8 },
      ],
    },
  },
};
