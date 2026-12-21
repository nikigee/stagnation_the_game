import type { LevelDefinition } from '@/core/Types';

export const SUITES_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act1_suites_la_rosiere',
  title: 'SUITES LA ROSIÈRE',
  subtitle: 'PARIS, 2070s — ACT I, CHAPTER 2',
  timestamp: 'TUESDAY, 7:30 PM',
  defaultZoneId: 'floor1_street_lobby',
  zones: {
    // =========================================================================
    // FLOOR 1 — RAINY RUE, ARASAKE NOODLE SOUP, SIDE ALLEY & SUITES LOBBY
    // =========================================================================
    floor1_street_lobby: {
      id: 'floor1_street_lobby',
      name: 'Street & Suites Lobby',
      hudLabel: 'FLOOR 1 // STREET & LOBBY',
      width: 1120,
      height: 780,
      rainIntensity: 1.0,
      rainAudioLevel: 0.075,
      musicMode: 'explore',
      defaultSpawn: { x: 455, y: 552, angle: -Math.PI / 2 },
      exteriorRects: [
        { x: 24, y: 455, w: 1072, h: 185 },
        { x: 24, y: 70, w: 126, h: 385 },
        { x: 870, y: 70, w: 226, h: 686 },
      ],
      floors: [
        // Rain-slicked street asphalt
        { x: 24, y: 455, w: 1072, h: 301, textureKey: 'tile_asphalt', area: 'outdoor' },
        // Front sidewalk strip
        { x: 150, y: 455, w: 720, h: 34, textureKey: 'tile_sidewalk', area: 'outdoor' },
        // West side alley
        { x: 24, y: 70, w: 126, h: 385, textureKey: 'tile_alley', area: 'outdoor' },
        // East overpass under-alley leading to Arasake back access
        { x: 870, y: 70, w: 226, h: 686, textureKey: 'tile_alley', area: 'outdoor' },
        // Suites La Rosière lobby hardwood
        { x: 170, y: 90, w: 680, h: 345, textureKey: 'tile_hardwood', area: 'indoor' },
        // Sav's security room slate floor
        { x: 668, y: 318, w: 182, h: 117, textureKey: 'tile_security', area: 'indoor' },
        // Arasake Noodle Soup storefront interior
        { x: 200, y: 642, w: 590, h: 114, textureKey: 'tile_ramen', area: 'indoor' },
      ],
      walls: [
        // World boundary
        { x: 0, y: 0, w: 1120, h: 24, kind: 'wall' },
        { x: 0, y: 756, w: 1120, h: 24, kind: 'wall' },
        { x: 0, y: 0, w: 24, h: 780, kind: 'wall' },
        { x: 1096, y: 0, w: 24, h: 780, kind: 'wall' },

        // Suites La Rosière outer shell
        { x: 150, y: 70, w: 720, h: 20, kind: 'wall' },
        { x: 850, y: 70, w: 20, h: 385, kind: 'wall' },

        // West building wall + Side Alley hackable door (y: 285..355)
        { x: 150, y: 70, w: 20, h: 215, kind: 'wall' },
        {
          id: 'side_alley_door',
          x: 150,
          y: 285,
          w: 20,
          h: 70,
          kind: 'door',
          doorFlag: 'suites.sideDoorUnlocked',
        },
        { x: 150, y: 355, w: 20, h: 100, kind: 'wall' },

        // South front wall + Bulletproof Blue Sliding Doors + Exterior Security Intercom Window
        { x: 150, y: 435, w: 240, h: 20, kind: 'wall' },
        {
          id: 'front_sliding_doors',
          x: 390,
          y: 435,
          w: 130,
          h: 20,
          kind: 'door',
          doorFlag: 'suites.frontDoorUnlocked',
        },
        { x: 520, y: 435, w: 140, h: 20, kind: 'wall' },
        {
          id: 'sav_exterior_window',
          x: 660,
          y: 435,
          w: 120,
          h: 20,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },
        { x: 780, y: 435, w: 90, h: 20, kind: 'wall' },

        // Sav's Security Room interior partitions (chain-link window on west face)
        { x: 650, y: 300, w: 200, h: 18, kind: 'wall' },
        {
          x: 650,
          y: 318,
          w: 18,
          h: 117,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },

        // Lobby tactical cover pillars
        { x: 315, y: 235, w: 48, h: 48, kind: 'cover' },
        { x: 545, y: 235, w: 48, h: 48, kind: 'cover' },

        // Lobby check-in kiosk counter
        { x: 198, y: 350, w: 74, h: 30, kind: 'counter', blocksBullets: true },

        // Arasake Noodle Soup storefront framing (east doorway open for back bridge access!)
        { x: 180, y: 634, w: 20, h: 122, kind: 'wall' },
        { x: 180, y: 634, w: 590, h: 16, kind: 'glass', blocksBullets: true, blocksSight: false },
        { x: 770, y: 634, w: 20, h: 122, kind: 'wall' },

        // Steel overpass support columns on the east side
        { x: 960, y: 220, w: 32, h: 32, kind: 'cover' },
        { x: 960, y: 385, w: 32, h: 32, kind: 'cover' },
      ],
      lights: [
        // Intense pulsing red neon from Arasake Noodle Soup washing across the street
        { x: 480, y: 635, radius: 290, color: 0xff2a4b, alpha: 0.34, pulseSpeed: 3.1, pulseAmount: 0.08 },
        { x: 690, y: 630, radius: 190, color: 0xff5a2a, alpha: 0.2, pulseSpeed: 2.2, pulseAmount: 0.06 },
        // Harsh flickering fluorescent subway bulbs in lobby
        { x: 340, y: 240, radius: 210, color: 0xc8f2ff, alpha: 0.14, flicker: true },
        { x: 580, y: 240, radius: 210, color: 0xc8f2ff, alpha: 0.13, flicker: true },
        // Cyan holoscreen entrance glow
        { x: 455, y: 445, radius: 110, color: 0x00f0ff, alpha: 0.2 },
        // Overpass amber service lamp
        { x: 965, y: 585, radius: 135, color: 0xffb000, alpha: 0.22, pulseSpeed: 2.0, pulseAmount: 0.04 },
      ],
      props: [
        { x: 235, y: 365, textureKey: 'prop_kiosk', depth: 20 },
        { x: 194, y: 132, textureKey: 'prop_vending', depth: 20, label: 'ZETATECH', labelColor: '#38bdf8' },
        { x: 475, y: 695, textureKey: 'prop_ramen_counter', depth: 20 },
        // Sav sprite (alive before breach, KIA after breach)
        {
          id: 'sav_alive',
          x: 735,
          y: 382,
          textureKey: 'char_sav',
          rotation: Math.PI / 2,
          depth: 29,
          label: 'SAV',
          labelColor: '#ff2a4b',
          hideWhenFlag: 'suites.breachDone',
        },
        {
          id: 'sav_kia',
          x: 735,
          y: 382,
          textureKey: 'char_sav_kia',
          depth: 22,
          label: 'SAV [KIA]',
          labelColor: '#ff2a4b',
          showWhenFlag: 'suites.breachDone',
        },
        // Post-combat burner phone on lobby floor
        {
          id: 'ens_burner_phone',
          x: 455,
          y: 315,
          textureKey: 'prop_burner_phone',
          depth: 24,
          label: 'BURNER PHONE',
          labelColor: '#ffb000',
          showWhenFlag: 'suites.burnerPhoneVisible',
          hideWhenFlag: 'suites.leaderPhoneLooted',
        },
      ],
      signs: [
        { x: 475, y: 660, text: 'ARASAKE NOODLE SOUP // ラーメン', color: '#ff2a4b', fontSize: 16 },
        { x: 455, y: 422, text: 'SUITES LA ROSIÈRE', color: '#00f0ff', fontSize: 12 },
        { x: 720, y: 468, text: 'SECURITY INTERCOM', color: '#ff6b7a', fontSize: 10 },
        { x: 675, y: 104, text: 'STAIRS ▲ F2', color: '#00f0ff', fontSize: 11 },
        { x: 775, y: 104, text: 'ELEVATOR', color: '#00f0ff', fontSize: 11 },
        { x: 965, y: 552, text: 'OVERPASS ACCESS ▲', color: '#ffb000', fontSize: 11 },
        { x: 88, y: 318, text: 'SERVICE\nALLEY', color: '#64748b', fontSize: 10 },
      ],
    },

    // =========================================================================
    // FLOOR 2 — DAMIAN'S APARTMENT, OPEN BALCONY & OVERPASS BRIDGE
    // =========================================================================
    floor2_apartment: {
      id: 'floor2_apartment',
      name: 'Damian’s Apartment & Overpass',
      hudLabel: 'FLOOR 2 // DAMIAN’S SUITE',
      width: 1120,
      height: 700,
      rainIntensity: 0.75,
      rainAudioLevel: 0.04,
      musicMode: 'apartment',
      defaultSpawn: { x: 215, y: 515, angle: -Math.PI / 2 },
      // Rain only visibly falls on the open balcony & overpass bridge!
      exteriorRects: [
        { x: 810, y: 40, w: 300, h: 640 },
      ],
      floors: [
        // Apartment hallway & kitchen
        { x: 130, y: 100, w: 660, h: 480, textureKey: 'tile_apartment', area: 'indoor' },
        // Bathroom ceramic tile
        { x: 338, y: 100, w: 202, h: 140, textureKey: 'tile_bathroom', area: 'indoor' },
        // Bedroom darker tint
        { x: 556, y: 100, w: 234, h: 480, textureKey: 'tile_apartment', tint: 0xdfd0dc, area: 'indoor' },
        // Damian's open balcony slab
        { x: 810, y: 325, w: 86, h: 170, textureKey: 'tile_sidewalk', area: 'outdoor' },
        // Elevated Overpass Bridge steel grating
        { x: 955, y: 100, w: 120, h: 520, textureKey: 'tile_overpass', area: 'outdoor' },
      ],
      walls: [
        // World boundary
        { x: 0, y: 0, w: 1120, h: 24, kind: 'wall' },
        { x: 0, y: 676, w: 1120, h: 24, kind: 'wall' },
        { x: 0, y: 0, w: 24, h: 700, kind: 'wall' },
        { x: 1096, y: 0, w: 24, h: 700, kind: 'wall' },

        // Damian's Apartment outer walls
        { x: 110, y: 80, w: 700, h: 20, kind: 'wall' },
        { x: 110, y: 580, w: 700, h: 20, kind: 'wall' },
        { x: 110, y: 80, w: 20, h: 520, kind: 'wall' },

        // East apartment wall with OPEN GLASS BALCONY DOORWAY (y: 360..448)
        { x: 790, y: 80, w: 20, h: 280, kind: 'wall' },
        { x: 790, y: 448, w: 20, h: 152, kind: 'wall' },

        // Hallway / Kitchen divider with doorway (y: 310..395)
        { x: 320, y: 100, w: 18, h: 210, kind: 'wall' },
        { x: 320, y: 395, w: 18, h: 185, kind: 'wall' },

        // Bathroom walls (x: 338..540, y: 100..256) with doorway facing kitchen (x: 410..480)
        { x: 338, y: 240, w: 72, h: 16, kind: 'wall' },
        { x: 480, y: 240, w: 60, h: 16, kind: 'wall' },
        { x: 540, y: 100, w: 16, h: 156, kind: 'wall' },

        // Kitchen / Bedroom divider with doorway (y: 350..434)
        { x: 540, y: 256, w: 16, h: 94, kind: 'wall' },
        { x: 540, y: 434, w: 16, h: 146, kind: 'wall' },

        // Kitchen island cover
        { x: 405, y: 425, w: 84, h: 38, kind: 'counter', blocksBullets: true },

        // Balcony railings (north, south, east edges keep player safely on balcony until vault)
        { x: 810, y: 317, w: 92, h: 10, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 810, y: 493, w: 92, h: 10, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 894, y: 317, w: 10, h: 186, kind: 'railing', blocksBullets: false, blocksSight: false },

        // Overpass Bridge safety railings (west edge blocks falling into gap, east/north/south closed)
        { x: 945, y: 95, w: 10, h: 530, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 1075, y: 95, w: 10, h: 530, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 945, y: 95, w: 140, h: 10, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 945, y: 615, w: 140, h: 10, kind: 'railing', blocksBullets: false, blocksSight: false },
      ],
      lights: [
        // Intense red neon from Arasake Noodle Soup bathing Damian's apartment through the balcony
        { x: 815, y: 404, radius: 380, color: 0xff2a4b, alpha: 0.34, pulseSpeed: 2.8, pulseAmount: 0.06 },
        { x: 640, y: 320, radius: 260, color: 0xff2a4b, alpha: 0.16 },
        // Server rack green/cyan terminal glow
        { x: 740, y: 165, radius: 115, color: 0x33ff88, alpha: 0.22, pulseSpeed: 5.0, pulseAmount: 0.05 },
        // Cold bathroom fluorescent light
        { x: 445, y: 165, radius: 130, color: 0x80e5ff, alpha: 0.16, flicker: true },
        // Overpass amber streetlights
        { x: 1015, y: 200, radius: 160, color: 0xffb000, alpha: 0.2 },
        { x: 1015, y: 520, radius: 160, color: 0xffb000, alpha: 0.2 },
      ],
      props: [
        // Evidence #1: Server Rack
        { x: 745, y: 165, textureKey: 'prop_server_rack', depth: 20, label: 'SERVER RACK', labelColor: '#33ff88' },
        // Evidence #2: Balcony Desk ("Hades's code" & surveillance photos)
        { x: 745, y: 515, textureKey: 'prop_desk_balcony', depth: 20, label: 'BALCONY DESK', labelColor: '#00f0ff' },
        // Evidence #3: Conspiracy Wall & Burners
        { x: 185, y: 158, textureKey: 'prop_conspiracy', depth: 20, label: 'CONSPIRACY WALL', labelColor: '#ffb000' },
        // Evidence #4: Kitchen island No-Poz, Stims & Mother cans
        { x: 447, y: 444, textureKey: 'prop_nopoz', depth: 21, label: 'NO-POZ & STIMS', labelColor: '#00f0ff' },
        // Evidence #5: Self-destruct protocol notes
        { x: 618, y: 148, textureKey: 'prop_notes_desk', depth: 20, label: 'PROTOCOL NOTES', labelColor: '#ffb000' },
        // Bedroom bed
        { x: 625, y: 525, textureKey: 'prop_bed', depth: 19 },
        // Elise standing in bedroom until resolved or hostile
        {
          id: 'elise_npc',
          x: 665,
          y: 345,
          textureKey: 'char_elise',
          rotation: Math.PI,
          depth: 29,
          label: 'ELISE',
          labelColor: '#d946ef',
          hideWhenFlag: 'suites.eliseNpcHidden',
        },
      ],
      signs: [
        { x: 215, y: 556, text: 'STAIRS ▼ FLOOR 1', color: '#00f0ff', fontSize: 11 },
        { x: 854, y: 345, text: 'OPEN BALCONY', color: '#ff6b7a', fontSize: 10 },
        { x: 1015, y: 132, text: 'OVERPASS BRIDGE', color: '#ffb000', fontSize: 11 },
        { x: 1015, y: 585, text: 'LADDER ▼ STREET', color: '#ffb000', fontSize: 10 },
      ],
    },
  },
};
