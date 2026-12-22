import type { LevelDefinition } from '@/core/Types';

export const LA_PITT_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act1_la_pitt',
  title: 'LA PITT',
  subtitle: 'PARIS, 2083 — ACT I, EPISODE 5',
  timestamp: 'TUESDAY, 9:35 PM',
  defaultZoneId: 'la_pitt_surface',
  zones: {
    // =========================================================================
    // ZONE 1: LA PITT SURFACE BLACK MARKET (2400 x 1440)
    // West Alleyway Entrance -> Luxury AV Landing Pads + Sheet-Metal Bazaar
    // -> Tourist Lounge & Gambling -> Metro Descent -> The Rave Trap -> Secret Tunnel
    // =========================================================================
    la_pitt_surface: {
      id: 'la_pitt_surface',
      name: 'La Pitt — Surface Market',
      hudLabel: 'LA PITT // SURFACE BLACK MARKET',
      width: 2400,
      height: 1440,
      rainIntensity: 0.95,
      rainAudioLevel: 0.06,
      musicMode: 'la_pitt_market',
      defaultSpawn: { x: 140, y: 740, angle: 0 },
      exteriorRects: [{ x: 24, y: 24, w: 2352, h: 1392 }],
      floors: [
        // Base market cobbled & oil-stained asphalt
        { x: 24, y: 24, w: 2352, h: 1392, textureKey: 'tile_pitt_market', area: 'outdoor' },
        // West entry alley
        { x: 24, y: 560, w: 520, h: 360, textureKey: 'tile_alley', area: 'outdoor' },
        // Northwest Luxury AV Landing Apron (glossy corporate concrete amid shacks)
        { x: 580, y: 70, w: 860, h: 280, textureKey: 'tile_sidewalk', area: 'outdoor' },
        // Central Tourist Lounge & Gambling deck
        { x: 650, y: 800, w: 620, h: 250, textureKey: 'tile_bar_floor', area: 'outdoor' },
        // South Metro stairwell apron
        { x: 920, y: 1180, w: 320, h: 236, textureKey: 'tile_metro_platform', area: 'outdoor' },
        // Southeast "The Rave" underground club interior
        { x: 1718, y: 838, w: 620, h: 524, textureKey: 'tile_stage', area: 'indoor' },
        // Northeast reinforced service yard (hiding Bituitus's tunnel hatch)
        { x: 1860, y: 70, w: 490, h: 360, textureKey: 'tile_storage', area: 'outdoor' },
      ],
      walls: [
        // Outer boundary (24px)
        { x: 0, y: 0, w: 2400, h: 24, kind: 'wall' },
        { x: 0, y: 1416, w: 2400, h: 24, kind: 'wall' },
        { x: 0, y: 0, w: 24, h: 1440, kind: 'wall' },
        { x: 2376, y: 0, w: 24, h: 1440, kind: 'wall' },

        // ---- WEST ALLEYWAY ENTRANCE FRAME ----
        { x: 24, y: 24, w: 496, h: 536, kind: 'wall' },
        { x: 24, y: 920, w: 496, h: 496, kind: 'wall' },
        // Alley checkpoint guard shack (leaves 180px entry lane y: 650..830)
        { x: 500, y: 560, w: 24, h: 90, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 500, y: 830, w: 24, h: 90, kind: 'cover', blocksBullets: true, blocksSight: false },

        // ---- BLACK MARKET STALL COUNTERS (kind: 'counter' so player talks over them!) ----
        // Illicit Arms Dealer counter (Slot [5] FN-RAL, Stims, Ammo)
        { x: 700, y: 495, w: 110, h: 36, kind: 'counter', blocksBullets: true, blocksSight: false },
        // Ripper & Armor Stall counter (Subdermal Kevlar +35 Max HP)
        { x: 1080, y: 495, w: 110, h: 36, kind: 'counter', blocksBullets: true, blocksSight: false },
        // Sheet-metal shack partitions behind the bazaar stalls
        { x: 680, y: 400, w: 150, h: 20, kind: 'wall' },
        { x: 1060, y: 400, w: 150, h: 20, kind: 'wall' },

        // ---- TOURIST LOUNGE BAR & GAMBLING ----
        { x: 720, y: 890, w: 120, h: 36, kind: 'counter', blocksBullets: true, blocksSight: false },
        { x: 1020, y: 886, w: 78, h: 48, kind: 'counter', blocksBullets: true, blocksSight: false },

        // ---- MARKET COVER CRATES & SHACK DIVIDERS ----
        { x: 1420, y: 455, w: 54, h: 34, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1420, y: 745, w: 54, h: 34, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1620, y: 640, w: 48, h: 48, kind: 'cover', blocksBullets: true, blocksSight: false },

        // ---- SOUTHEAST "THE RAVE" CLUB SHELL (x: 1700..2356, y: 820..1380) ----
        { x: 1700, y: 820, w: 656, h: 20, kind: 'wall' },
        { x: 1700, y: 1360, w: 656, h: 20, kind: 'wall' },
        { x: 2336, y: 820, w: 20, h: 560, kind: 'wall' },
        // West wall with 100px entry doorway (y: 1020..1120)
        { x: 1700, y: 840, w: 20, h: 180, kind: 'wall' },
        { x: 1700, y: 1120, w: 20, h: 240, kind: 'wall' },
        // Interior Rave tactical cover speakers & VIP pillars
        { x: 1860, y: 950, w: 44, h: 44, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1860, y: 1180, w: 44, h: 44, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 2120, y: 950, w: 44, h: 44, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 2120, y: 1180, w: 44, h: 44, kind: 'cover', blocksBullets: true, blocksSight: false },

        // ---- NORTHEAST SERVICE ALCOVE & SECRET TUNNEL SHUTTER ----
        { x: 1850, y: 70, w: 20, h: 190, kind: 'wall' },
        // 110px walkway entry from west (y: 260..370)
        { x: 1850, y: 370, w: 20, h: 60, kind: 'wall' },
        { x: 1850, y: 410, w: 500, h: 20, kind: 'wall' },
        // Reinforced Tunnel Hatch Wall along y: 210 (96px keypad door x: 2040..2136)
        { x: 1870, y: 210, w: 170, h: 22, kind: 'wall' },
        {
          id: 'bituitus_tunnel_door',
          x: 2040,
          y: 210,
          w: 96,
          h: 22,
          kind: 'door',
          doorFlag: 'laPitt.tunnelUnlocked',
        },
        { x: 2136, y: 210, w: 214, h: 22, kind: 'wall' },
      ],
      lights: [
        // West entrance alley rain-lamp
        { x: 320, y: 740, radius: 190, color: 0xffb000, alpha: 0.22 },
        // Luxury AV landing pad corporate white/cyan spotlights
        { x: 780, y: 210, radius: 220, color: 0x38bdf8, alpha: 0.28, pulseSpeed: 2.0, pulseAmount: 0.05 },
        { x: 1220, y: 210, radius: 220, color: 0x00f0ff, alpha: 0.24, pulseSpeed: 2.3, pulseAmount: 0.05 },
        // Arms Dealer & Ripper Stalls neon awnings
        { x: 755, y: 510, radius: 165, color: 0x33ff88, alpha: 0.24 },
        { x: 1135, y: 510, radius: 165, color: 0xc084fc, alpha: 0.24 },
        // Tourist Lounge & Gambling neon gold/pink glow
        { x: 780, y: 910, radius: 175, color: 0xff4fd8, alpha: 0.24, flicker: true },
        { x: 1060, y: 910, radius: 165, color: 0xfbbf24, alpha: 0.24 },
        // Metro Descent yellow-cyan station lamp
        { x: 1080, y: 1320, radius: 185, color: 0x38bdf8, alpha: 0.26, pulseSpeed: 1.8, pulseAmount: 0.04 },
        // The Rave pulsing magenta/cyan club strobes
        { x: 1710, y: 1070, radius: 160, color: 0xd946ef, alpha: 0.34, pulseSpeed: 4.4, pulseAmount: 0.14 },
        { x: 2020, y: 1090, radius: 260, color: 0xd946ef, alpha: 0.32, pulseSpeed: 5.2, pulseAmount: 0.16 },
        { x: 2210, y: 1090, radius: 210, color: 0x00f0ff, alpha: 0.28, pulseSpeed: 4.8, pulseAmount: 0.14 },
        // Northeast Tunnel Keypad glow
        { x: 2088, y: 245, radius: 125, color: 0xffb000, alpha: 0.24, pulseSpeed: 2.5, pulseAmount: 0.06 },
      ],
      props: [
        // Alley tourist sedan
        { x: 240, y: 848, textureKey: 'prop_taxi', depth: 21, label: 'TOURIST SEDAN', labelColor: '#94a3b8' },
        // Luxury Corporate AVs parked right beside corrugated market shacks
        { x: 780, y: 210, textureKey: 'prop_luxury_av', depth: 22, label: 'LUXURY AV // TAX-FREE VIP', labelColor: '#38bdf8' },
        { x: 1220, y: 210, textureKey: 'prop_luxury_av', rotation: Math.PI, depth: 22, label: 'CORPO AV', labelColor: '#00f0ff' },
        // Black Market Stalls
        { x: 755, y: 513, textureKey: 'prop_market_stall', depth: 20, label: 'ARMS STALL [FN-RAL]', labelColor: '#33ff88' },
        { x: 1135, y: 513, textureKey: 'prop_market_stall', depth: 20, label: 'RIPPER & ARMOR', labelColor: '#c084fc' },
        // Tourist Lounge Bar & Gambling
        { x: 780, y: 908, textureKey: 'prop_bar_counter', scale: 0.65, depth: 20, label: 'TOURIST BAR', labelColor: '#ff4fd8' },
        { x: 1059, y: 910, textureKey: 'prop_gambling_table', depth: 20, label: 'HIGH-STAKES DICE', labelColor: '#fbbf24' },
        // Supply Crates
        { x: 1447, y: 472, textureKey: 'prop_crates', depth: 20 },
        { x: 1447, y: 762, textureKey: 'prop_crates', depth: 20 },
        // The Rave speakers
        { x: 1882, y: 972, textureKey: 'prop_rave_speaker', depth: 20 },
        { x: 1882, y: 1202, textureKey: 'prop_rave_speaker', depth: 20 },
        { x: 2142, y: 972, textureKey: 'prop_rave_speaker', depth: 20 },
        { x: 2142, y: 1202, textureKey: 'prop_rave_speaker', depth: 20 },
        // Secret Tunnel Keypad Console
        {
          id: 'prop_tunnel_keypad',
          x: 2005,
          y: 252,
          textureKey: 'prop_kiosk',
          scale: 0.65,
          depth: 20,
          label: 'SERVICE KEYPAD',
          labelColor: '#ffb000',
        },
      ],
      signs: [
        { x: 380, y: 590, text: 'LA PITT // TAX-FREE ZONE', color: '#ffb000', fontSize: 11 },
        { x: 1000, y: 98, text: 'AV LANDING PADS // NO EU CUSTOMS', color: '#38bdf8', fontSize: 10 },
        { x: 755, y: 425, text: 'ILLICIT HARDWARE & AMMO', color: '#33ff88', fontSize: 10 },
        { x: 1135, y: 425, text: 'BLACK-MARKET CHROME & ARMOR', color: '#c084fc', fontSize: 10 },
        { x: 920, y: 825, text: 'SURFACE LOUNGE // TOURISTS WELCOME', color: '#ff4fd8', fontSize: 10 },
        { x: 1080, y: 1220, text: '▼ MÉTRO LA PITT // UNDERBELLY ▼', color: '#38bdf8', fontSize: 11 },
        { x: 1690, y: 965, text: 'THE RAVE\nEXCLUSIVE', color: '#d946ef', fontSize: 12, rotation: -Math.PI / 2 },
        { x: 2088, y: 175, text: 'RESTRICTED TUNNEL // AUTHORIZED ONLY', color: '#ff2a4b', fontSize: 9 },
      ],
    },

    // =========================================================================
    // ZONE 2: THE METRO UNDERBELLY (1560 x 1080)
    // Louis (Emperor of the Rats), ENS Tax Shakedown, Madame the Psychic, Metro Clinic
    // =========================================================================
    la_pitt_metro: {
      id: 'la_pitt_metro',
      name: 'La Pitt — Metro Underbelly',
      hudLabel: 'LA PITT // MÉTRO UNDERBELLY',
      width: 1560,
      height: 1080,
      rainIntensity: 0.08,
      rainAudioLevel: 0.015,
      musicMode: 'la_pitt_metro',
      defaultSpawn: { x: 780, y: 145, angle: Math.PI / 2 },
      exteriorRects: [{ x: 24, y: 24, w: 1512, h: 1032 }],
      floors: [
        // Dark rail pit backdrop
        { x: 24, y: 24, w: 1512, h: 1032, textureKey: 'tile_alley', area: 'indoor' },
        // North Metro Platform (Arrival, Louis's Court, East ENS Shakedown)
        { x: 80, y: 80, w: 1400, h: 360, textureKey: 'tile_metro_platform', area: 'indoor' },
        // Pedestrian Overpass Bridge across the rail trench (x: 680..880)
        { x: 680, y: 440, w: 200, h: 180, textureKey: 'tile_sidewalk', area: 'indoor' },
        // South Metro Platform (Madame's Psychic Sanctuary & Metro Clinic)
        { x: 80, y: 620, w: 1400, h: 380, textureKey: 'tile_metro_platform', area: 'indoor' },
      ],
      walls: [
        // Outer boundary
        { x: 0, y: 0, w: 1560, h: 24, kind: 'wall' },
        { x: 0, y: 1056, w: 1560, h: 24, kind: 'wall' },
        { x: 0, y: 0, w: 24, h: 1080, kind: 'wall' },
        { x: 1536, y: 0, w: 24, h: 1080, kind: 'wall' },

        // Station walls framing North & South platforms
        { x: 24, y: 24, w: 1512, h: 56, kind: 'wall' },
        { x: 24, y: 1000, w: 1512, h: 56, kind: 'wall' },
        { x: 24, y: 80, w: 56, h: 920, kind: 'wall' },
        { x: 1480, y: 80, w: 56, h: 920, kind: 'wall' },

        // Rail Trench barriers (leaving wide 200px central crossover bridge x: 680..880)
        { x: 80, y: 440, w: 600, h: 180, kind: 'railing', blocksBullets: false, blocksSight: false },
        { x: 880, y: 440, w: 600, h: 180, kind: 'railing', blocksBullets: false, blocksSight: false },

        // Platform structural columns (cover for ENS shakedown skirmish)
        { x: 1030, y: 210, w: 36, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1030, y: 345, w: 36, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 520, y: 220, w: 36, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 520, y: 760, w: 36, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },

        // Madame's quiet psychic alcove partition (110px open south entry x: 520..630)
        { x: 80, y: 620, w: 20, h: 380, kind: 'wall' },
        { x: 560, y: 620, w: 20, h: 140, kind: 'wall' },
        { x: 560, y: 890, w: 20, h: 110, kind: 'wall' },
      ],
      lights: [
        // Surface stairwell exit
        { x: 780, y: 110, radius: 170, color: 0x38bdf8, alpha: 0.25 },
        // Louis's warm scrap-fire throne light
        { x: 330, y: 290, radius: 220, color: 0xf59e0b, alpha: 0.3, flicker: true },
        // East ENS Tax Shakedown harsh red light
        { x: 1265, y: 290, radius: 195, color: 0xff2a4b, alpha: 0.26, pulseSpeed: 2.8, pulseAmount: 0.06 },
        // Madame's violet psychic sanctuary candles
        { x: 320, y: 820, radius: 230, color: 0xc084fc, alpha: 0.36, pulseSpeed: 2.2, pulseAmount: 0.08 },
        // South-East Metro Clinic sterile dim teal glow
        { x: 1190, y: 820, radius: 200, color: 0x2dd4bf, alpha: 0.22 },
      ],
      props: [
        // Derelict graffiti-covered Metro cars resting in the rail trench
        { x: 380, y: 530, textureKey: 'prop_metro_train', depth: 20 },
        { x: 1180, y: 530, textureKey: 'prop_metro_train', depth: 20 },
        // Louis's scrap throne & crates
        { x: 245, y: 290, textureKey: 'prop_crates', depth: 20 },
        { x: 395, y: 220, textureKey: 'prop_crates', depth: 20 },
        // East Platform ration crates
        { x: 1365, y: 290, textureKey: 'prop_crates', depth: 20, label: 'METRO RATIONS', labelColor: '#ffb000' },
        // Madame's reading table
        { x: 260, y: 820, textureKey: 'prop_round_table', depth: 20, label: 'PSYCHIC ALTAR', labelColor: '#c084fc' },
        // South-East Metro Clinic cots
        { x: 1160, y: 865, textureKey: 'prop_bunk_bed', depth: 20, label: 'METRO CLINIC', labelColor: '#2dd4bf' },
        { x: 1290, y: 865, textureKey: 'prop_bunk_bed', depth: 20 },
      ],
      signs: [
        { x: 780, y: 92, text: '▲ STAIRS TO LA PITT SURFACE ▲', color: '#38bdf8', fontSize: 10 },
        { x: 330, y: 175, text: 'COURT OF THE RATS // LOUIS', color: '#f59e0b', fontSize: 11 },
        { x: 1265, y: 175, text: 'EAST PLATFORM // RATION DEPOT', color: '#ff2a4b', fontSize: 10 },
        { x: 320, y: 690, text: 'MADAME // SHROUD SANCTUARY', color: '#c084fc', fontSize: 11 },
        { x: 1200, y: 690, text: 'MAKESHIFT CLINIC // OUTCAST WARD', color: '#2dd4bf', fontSize: 10 },
      ],
    },

    // =========================================================================
    // ZONE 3: BITUITUS'S LUXURY RIVERFRONT PENTHOUSE (1320 x 880)
    // West Tunnel Arrival -> Luxury Corporate Marble Lounge & Boss Arena
    // -> Wide Panoramic Glass Wall (x: 1020) Overlooking the Seine & Paris Skyline
    // =========================================================================
    bituitus_penthouse: {
      id: 'bituitus_penthouse',
      name: 'Bituitus’s Riverfront Penthouse',
      hudLabel: 'BITUITUS // RIVERFRONT PENTHOUSE',
      width: 1320,
      height: 880,
      rainIntensity: 0.75,
      rainAudioLevel: 0.045,
      musicMode: 'apartment',
      defaultSpawn: { x: 145, y: 440, angle: 0 },
      exteriorRects: [{ x: 1040, y: 24, w: 256, h: 832 }],
      floors: [
        // Dark Seine river exterior water along east edge (x: 1040..1296)
        { x: 1040, y: 24, w: 256, h: 832, textureKey: 'tile_water', area: 'outdoor' },
        // West access tunnel floor
        { x: 40, y: 340, w: 200, h: 200, textureKey: 'tile_storage', area: 'indoor' },
        // Main Luxury Corporate Marble Penthouse floor
        { x: 240, y: 90, w: 780, h: 700, textureKey: 'tile_penthouse_marble', area: 'indoor' },
      ],
      walls: [
        // Outer boundary
        { x: 0, y: 0, w: 1320, h: 24, kind: 'wall' },
        { x: 0, y: 856, w: 1320, h: 24, kind: 'wall' },
        { x: 0, y: 0, w: 24, h: 880, kind: 'wall' },
        { x: 1296, y: 0, w: 24, h: 880, kind: 'wall' },

        // Penthouse North & South walls
        { x: 220, y: 70, w: 820, h: 22, kind: 'wall' },
        { x: 220, y: 788, w: 820, h: 22, kind: 'wall' },

        // West Tunnel walls (leaves 140px entrance opening y: 370..510)
        { x: 24, y: 320, w: 216, h: 22, kind: 'wall' },
        { x: 24, y: 538, w: 216, h: 22, kind: 'wall' },
        { x: 220, y: 92, w: 22, h: 250, kind: 'wall' },
        { x: 220, y: 538, w: 22, h: 250, kind: 'wall' },

        // WIDE PANORAMIC FLOOR-TO-CEILING GLASS WINDOW OVERLOOKING THE SEINE!
        {
          id: 'penthouse_panoramic_glass',
          x: 1020,
          y: 92,
          w: 20,
          h: 696,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
          doorFlag: 'laPitt.glassShattered',
        },

        // 4 Marble Cover Pillars for Boss Fight
        { x: 380, y: 290, w: 42, h: 42, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 380, y: 548, w: 42, h: 42, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 710, y: 290, w: 42, h: 42, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 710, y: 548, w: 42, h: 42, kind: 'cover', blocksBullets: true, blocksSight: false },

        // Designer Lounge Sofas & Champagne Bar Cover
        { x: 520, y: 225, w: 92, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 520, y: 618, w: 92, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 390, y: 120, w: 110, h: 38, kind: 'counter', blocksBullets: true, blocksSight: false },
      ],
      lights: [
        // Luxury gold & violet penthouse chandeliers
        { x: 560, y: 440, radius: 290, color: 0xc084fc, alpha: 0.24, pulseSpeed: 1.6, pulseAmount: 0.04 },
        { x: 445, y: 150, radius: 160, color: 0xfbbf24, alpha: 0.26 },
        { x: 860, y: 440, radius: 250, color: 0x38bdf8, alpha: 0.28, pulseSpeed: 2.1, pulseAmount: 0.05 },
        // Seine river reflection glow outside the panoramic glass
        { x: 1150, y: 440, radius: 280, color: 0x00f0ff, alpha: 0.26, pulseSpeed: 2.4, pulseAmount: 0.06 },
      ],
      props: [
        { x: 445, y: 139, textureKey: 'prop_champagne_bar', depth: 20, label: 'CHAMPAGNE BAR', labelColor: '#fbbf24' },
        { x: 566, y: 243, textureKey: 'prop_penthouse_sofa', depth: 20 },
        { x: 566, y: 636, textureKey: 'prop_penthouse_sofa', depth: 20 },
        { x: 840, y: 735, textureKey: 'prop_notes_desk', depth: 20, label: 'CORPORATE LEDGER', labelColor: '#c084fc' },
      ],
      signs: [
        { x: 140, y: 360, text: 'SERVICE TUNNEL', color: '#94a3b8', fontSize: 9 },
        { x: 965, y: 440, text: 'PANORAMIC SEINE VIEW', color: '#38bdf8', fontSize: 9, rotation: -Math.PI / 2 },
      ],
    },
  },
};
