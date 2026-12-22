import type { LevelDefinition } from '@/core/Types';

export const OXXO_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act1_oxxo',
  title: 'OXXO CONVENIENCE STORE',
  subtitle: 'PARIS, 2083 — ACT I, EPISODE 3',
  timestamp: 'TUESDAY, 8:02 PM',
  defaultZoneId: 'oxxo_street_store',
  zones: {
    oxxo_street_store: {
      id: 'oxxo_street_store',
      name: 'OXXO Convenience Store',
      hudLabel: 'PARIS // OXXO CONVENIENCE STORE',
      width: 1160,
      height: 760,
      rainIntensity: 0.9,
      rainAudioLevel: 0.065,
      musicMode: 'explore',
      defaultSpawn: { x: 350, y: 530, angle: -Math.PI / 2 },
      exteriorRects: [
        { x: 24, y: 478, w: 1112, h: 258 },
        { x: 880, y: 24, w: 256, h: 454 },
        { x: 24, y: 24, w: 116, h: 454 },
        { x: 140, y: 24, w: 740, h: 31 },
      ],
      floors: [
        // Surrounding wet alleys (west, north, east)
        { x: 24, y: 24, w: 1112, h: 496, textureKey: 'tile_alley', area: 'outdoor' },
        // Concrete sidewalk along storefront
        { x: 120, y: 478, w: 780, h: 42, textureKey: 'tile_sidewalk', area: 'outdoor' },
        // Wet Parisian street asphalt (convoy lane at y: 655 & taxi bay)
        { x: 24, y: 520, w: 1112, h: 216, textureKey: 'tile_asphalt', area: 'outdoor' },
        // OXXO Storefront bright tile floor
        { x: 160, y: 256, w: 700, h: 202, textureKey: 'tile_oxxo', area: 'indoor' },
        // Hidden ENS Barracks makeshift floor behind partition
        { x: 160, y: 75, w: 700, h: 161, textureKey: 'tile_barracks', area: 'indoor' },
      ],
      walls: [
        // World boundary (24px)
        { x: 0, y: 0, w: 1160, h: 24, kind: 'wall' },
        { x: 0, y: 736, w: 1160, h: 24, kind: 'wall' },
        { x: 0, y: 0, w: 24, h: 760, kind: 'wall' },
        { x: 1136, y: 0, w: 24, h: 760, kind: 'wall' },

        // ENS Barracks perimeter walls (x: 140..880, y: 55..236)
        { x: 140, y: 55, w: 740, h: 20, kind: 'wall' },
        { x: 140, y: 55, w: 20, h: 181, kind: 'wall' },
        // Barracks East wall with 68px alley back door (y: 110..178)
        { x: 860, y: 55, w: 20, h: 55, kind: 'wall' },
        {
          id: 'barracks_alley_door',
          x: 860,
          y: 110,
          w: 20,
          h: 68,
          kind: 'door',
          doorFlag: 'oxxo.backDoorUnlocked',
        },
        { x: 860, y: 178, w: 20, h: 58, kind: 'wall' },

        // Storefront / Barracks partition wall (y: 236..256) with 72px door (x: 550..622)
        { x: 160, y: 236, w: 390, h: 20, kind: 'wall' },
        {
          id: 'barracks_front_door',
          x: 550,
          y: 236,
          w: 72,
          h: 20,
          kind: 'door',
          doorFlag: 'oxxo.barracksUnlocked',
        },
        { x: 622, y: 236, w: 238, h: 20, kind: 'wall' },

        // Storefront West and East perimeter walls (y: 236..458)
        { x: 140, y: 236, w: 20, h: 222, kind: 'wall' },
        { x: 860, y: 236, w: 20, h: 222, kind: 'wall' },

        // South Storefront facade (y: 458..478) with glass windows & 96px entrance (x: 420..516)
        { x: 140, y: 458, w: 120, h: 20, kind: 'wall' },
        {
          id: 'oxxo_glass_left',
          x: 260,
          y: 458,
          w: 160,
          h: 20,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },
        {
          id: 'oxxo_glass_right',
          x: 516,
          y: 458,
          w: 220,
          h: 20,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },
        { x: 736, y: 458, w: 144, h: 20, kind: 'wall' },

        // Storefront checkout counter (60px west clearance from x: 160)
        {
          id: 'oxxo_counter',
          x: 220,
          y: 296,
          w: 150,
          h: 22,
          kind: 'counter',
          blocksBullets: true,
          blocksSight: false,
        },

        // Storefront snack aisles (waist-high cover, 58px south clearance to y: 458)
        {
          id: 'oxxo_aisle_1',
          x: 220,
          y: 378,
          w: 120,
          h: 22,
          kind: 'cover',
          blocksBullets: true,
          blocksSight: false,
        },
        {
          id: 'oxxo_aisle_2',
          x: 560,
          y: 378,
          w: 120,
          h: 22,
          kind: 'cover',
          blocksBullets: true,
          blocksSight: false,
        },

        // ENS Barracks bunk beds (cover) & La Pitt flyers table (counter)
        {
          id: 'barracks_bunk_1',
          x: 190,
          y: 92,
          w: 70,
          h: 32,
          kind: 'cover',
          blocksBullets: true,
          blocksSight: false,
        },
        {
          id: 'barracks_bunk_2',
          x: 310,
          y: 92,
          w: 70,
          h: 32,
          kind: 'cover',
          blocksBullets: true,
          blocksSight: false,
        },
        {
          id: 'barracks_flyers_table',
          x: 725,
          y: 145,
          w: 56,
          h: 32,
          kind: 'counter',
          blocksBullets: true,
          blocksSight: false,
        },
      ],
      lights: [
        // Glowing pink OXXO // 奥克索 storefront sign wash
        { x: 468, y: 458, radius: 195, color: 0xff4fd8, alpha: 0.36, pulseSpeed: 2.3, pulseAmount: 0.06 },
        // Twin window promo screen glows
        { x: 340, y: 468, radius: 95, color: 0xffb000, alpha: 0.22, flicker: true },
        { x: 626, y: 468, radius: 95, color: 0x00f0ff, alpha: 0.2, pulseSpeed: 3.1, pulseAmount: 0.04 },
        // Storefront interior cool convenience lighting
        { x: 300, y: 315, radius: 170, color: 0xf8fafc, alpha: 0.14 },
        { x: 740, y: 335, radius: 160, color: 0x38bdf8, alpha: 0.15 },
        // Barracks dim red/amber safe-house lamps
        { x: 585, y: 128, radius: 155, color: 0xff2a4b, alpha: 0.2, pulseSpeed: 1.8, pulseAmount: 0.04 },
        { x: 270, y: 145, radius: 135, color: 0xffb000, alpha: 0.14 },
        // East alley mag-lock terminal glow
        { x: 906, y: 144, radius: 85, color: 0x33ff88, alpha: 0.22, pulseSpeed: 3.5, pulseAmount: 0.05 },
        // ZhengDrive taxi amber idle lights
        { x: 230, y: 575, radius: 135, color: 0xffb000, alpha: 0.22 },
      ],
      props: [
        // Storefront snack shelves, hot food warmer, coffee machine
        { x: 280, y: 389, textureKey: 'prop_oxxo_shelf', depth: 20 },
        { x: 620, y: 389, textureKey: 'prop_oxxo_shelf', depth: 20 },
        {
          id: 'prop_hot_food_warmer',
          x: 825,
          y: 370,
          textureKey: 'prop_hot_food',
          depth: 20,
          label: 'HOT FOOD (30% MEAT)',
          labelColor: '#ff4fd8',
        },
        {
          id: 'prop_coffee_bar',
          x: 825,
          y: 305,
          textureKey: 'prop_coffee_machine',
          depth: 20,
          label: 'OXXO COFFEE',
          labelColor: '#00f0ff',
        },

        // ENS Barracks props
        { x: 225, y: 108, textureKey: 'prop_bunk_bed', depth: 20 },
        { x: 345, y: 108, textureKey: 'prop_bunk_bed', depth: 20 },
        { x: 470, y: 90, textureKey: 'prop_ens_flag', depth: 20 },
        { x: 700, y: 90, textureKey: 'prop_ens_flag', depth: 20 },
        {
          id: 'prop_vercingetorix',
          x: 585,
          y: 88,
          textureKey: 'prop_vercingetorix_painting',
          depth: 20,
          label: 'VERCINGETORIX',
          labelColor: '#ffb000',
        },
        {
          id: 'prop_la_pitt_flyers',
          x: 753,
          y: 161,
          textureKey: 'prop_notes_desk',
          depth: 20,
          label: 'LA PITT FLYERS',
          labelColor: '#ffb000',
        },

        // East alley hack terminal outside barracks_alley_door
        {
          id: 'prop_alley_terminal',
          x: 906,
          y: 144,
          textureKey: 'prop_kiosk',
          rotation: Math.PI / 2,
          scale: 0.72,
          depth: 20,
          label: 'ALLEY MAG-LOCK',
          labelColor: '#33ff88',
        },

        // ZhengDrive Taxi waiting outside on the wet avenue
        {
          id: 'prop_zhengdrive_taxi',
          x: 230,
          y: 575,
          textureKey: 'prop_taxi',
          depth: 22,
          label: 'ZHENGDRIVE TAXI',
          labelColor: '#ffb000',
        },

        // Cyber-Psycho KIA corpse after defeating the stickup
        {
          id: 'prop_psycho_kia_body',
          x: 468,
          y: 415,
          textureKey: 'prop_psycho_kia',
          depth: 22,
          label: 'CYBER-PSYCHO [KIA]',
          labelColor: '#ff2a4b',
          showWhenFlag: 'oxxo.psychoDefeated',
        },
      ],
      signs: [
        { x: 468, y: 444, text: 'OXXO // 奥克索', color: '#ff4fd8', fontSize: 16 },
        { x: 340, y: 468, text: 'HOT MEAL — 30% FRESH MEAT!', color: '#ffb000', fontSize: 9 },
        { x: 626, y: 468, text: 'OXXO LOYALTY COFFEE', color: '#00f0ff', fontSize: 9 },
        { x: 586, y: 246, text: 'STAFF / SAFE HOUSE', color: '#94a3b8', fontSize: 8 },
        { x: 896, y: 144, text: 'SERVICE\nDOOR', color: '#33ff88', fontSize: 8, rotation: -Math.PI / 2 },
      ],
    },
  },
};
