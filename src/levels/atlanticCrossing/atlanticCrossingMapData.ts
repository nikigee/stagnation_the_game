import type { LevelDefinition } from '@/core/Types';

export const ATLANTIC_CROSSING_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act2_atlantic_crossing',
  title: 'ACROSS THE ATLANTIC',
  subtitle: 'ATLANTIC AIRSPACE — ACT II, EPISODE 8',
  timestamp: 'WEDNESDAY, 3:15 AM',
  defaultZoneId: 'vtol_cabin',
  zones: {
    // =========================================================================
    // WALKABLE TWIN-ENGINE SMUGGLER VTOL INTERIOR ("BG3 CAMP" CABIN)
    // West Sealed Rear Ramp -> Main Passenger / Cargo Bay -> East Flight Deck
    // Surrounded by Moving Moonlit Atlantic Clouds, Rain Streaks & Twin Nacelles
    // =========================================================================
    vtol_cabin: {
      id: 'vtol_cabin',
      name: 'Air-Rich’s VTOL — Atlantic Crossing',
      hudLabel: 'VTOL CABIN // ATLANTIC AIRSPACE',
      width: 1240,
      height: 720,
      rainIntensity: 0.42,
      rainAudioLevel: 0.036,
      musicMode: 'vtol_crossing',
      defaultSpawn: { x: 435, y: 360, angle: 0 },
      exteriorRects: [
        { x: 0, y: 0, w: 1240, h: 174 },
        { x: 0, y: 546, w: 1240, h: 174 },
        { x: 0, y: 174, w: 148, h: 372 },
        { x: 1094, y: 174, w: 146, h: 372 },
      ],
      floors: [
        // Midnight Atlantic cloud deck surrounding the entire fuselage
        { x: 0, y: 0, w: 1240, h: 720, textureKey: 'tile_atlantic_clouds', area: 'outdoor' },
        // Rear cargo ramp vestibule
        { x: 162, y: 224, w: 158, h: 272, textureKey: 'tile_vtol_deck', area: 'indoor' },
        // Main passenger & gear camp cabin
        { x: 320, y: 186, w: 566, h: 348, textureKey: 'tile_vtol_deck', area: 'indoor' },
        // Forward flight deck / cockpit
        { x: 886, y: 226, w: 194, h: 268, textureKey: 'tile_vtol_deck', area: 'indoor' },
      ],
      walls: [
        // Rear Cargo Ramp Sealed Bulkhead (West) — VTOL cabin is fully enclosed on all sides
        { x: 148, y: 208, w: 20, h: 304, kind: 'wall' },
        { x: 168, y: 208, w: 152, h: 18, kind: 'wall' },
        { x: 168, y: 494, w: 152, h: 18, kind: 'wall' },

        // Main Cabin North Hull Wall — with two wide Atlantic viewing portholes (glass!)
        { x: 306, y: 170, w: 144, h: 18, kind: 'wall' },
        {
          id: 'vtol_porthole_north_1',
          x: 450,
          y: 172,
          w: 144,
          h: 14,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },
        { x: 594, y: 170, w: 106, h: 18, kind: 'wall' },
        {
          id: 'vtol_porthole_north_2',
          x: 700,
          y: 172,
          w: 112,
          h: 14,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },
        { x: 812, y: 170, w: 88, h: 18, kind: 'wall' },

        // Main Cabin South Hull Wall — with matching south portholes
        { x: 306, y: 532, w: 144, h: 18, kind: 'wall' },
        {
          id: 'vtol_porthole_south_1',
          x: 450,
          y: 534,
          w: 144,
          h: 14,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },
        { x: 594, y: 532, w: 106, h: 18, kind: 'wall' },
        {
          id: 'vtol_porthole_south_2',
          x: 700,
          y: 534,
          w: 112,
          h: 14,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },
        { x: 812, y: 532, w: 88, h: 18, kind: 'wall' },

        // Aft Step Transitions (connecting wider main bay to rear ramp)
        { x: 306, y: 188, w: 16, h: 38, kind: 'wall' },
        { x: 306, y: 494, w: 16, h: 38, kind: 'wall' },

        // Cockpit Partition Bulkhead (leaves generous 148px central passage y: 286..434)
        { x: 882, y: 188, w: 18, h: 98, kind: 'wall' },
        { x: 882, y: 434, w: 18, h: 98, kind: 'wall' },

        // Forward Cockpit North & South Fuselage Walls
        { x: 900, y: 210, w: 186, h: 18, kind: 'wall' },
        { x: 900, y: 492, w: 186, h: 18, kind: 'wall' },

        // Forward Cockpit Panoramic Glass Canopy (East nose looking toward Baystate City!)
        {
          id: 'vtol_cockpit_canopy',
          x: 1078,
          y: 228,
          w: 16,
          h: 264,
          kind: 'glass',
          blocksBullets: true,
          blocksSight: false,
        },

        // Strapped cargo crates in rear-north corner
        { x: 204, y: 242, w: 58, h: 52, kind: 'cover', blocksBullets: true, blocksSight: false },
        // Cockpit avionics panel along nose
        { x: 1034, y: 285, w: 40, h: 150, kind: 'counter', blocksBullets: true, blocksSight: false },
      ],
      lights: [
        // Dim moody cool-blue overhead cabin strip lights
        { x: 460, y: 360, radius: 220, color: 0x38bdf8, alpha: 0.16, pulseSpeed: 0.9, pulseAmount: 0.02 },
        { x: 720, y: 360, radius: 220, color: 0x6366f1, alpha: 0.15, pulseSpeed: 1.1, pulseAmount: 0.02 },
        // Soft violet mood wash in Skye's rear corner
        { x: 365, y: 255, radius: 130, color: 0xc084fc, alpha: 0.16 },
        // Warm amber instrument glow inside Rich's cockpit
        { x: 1015, y: 360, radius: 195, color: 0xfbbf24, alpha: 0.24, pulseSpeed: 1.5, pulseAmount: 0.03 },
        // Subtle green status spill by medical/gear locker
        { x: 375, y: 495, radius: 110, color: 0x33ff88, alpha: 0.15 },
        // Faint crimson no-carrier LED glow by Pliskin's Codec pack
        { x: 240, y: 455, radius: 95, color: 0xff2a4b, alpha: 0.15, pulseSpeed: 2.0, pulseAmount: 0.05 },
      ],
      props: [
        // Sealed rear cargo ramp hatch
        { x: 184, y: 360, textureKey: 'prop_cargo_ramp', depth: 18, label: 'CARGO RAMP', labelColor: '#fbbf24' },
        // Strapped cargo crates in rear-north bay
        { x: 232, y: 268, textureKey: 'prop_crates', depth: 20 },
        // Pliskin's gear pack & silent Codec 140.85 handset
        { x: 240, y: 456, textureKey: 'prop_codec_pack', depth: 20, label: 'CODEC 140.85', labelColor: '#ff2a4b' },
        // Med & Gear Locker on south-west cabin bulkhead
        { x: 372, y: 504, textureKey: 'prop_med_locker', depth: 20, label: 'MED & GEAR LOCKER', labelColor: '#33ff88' },
        // Jumpseat benches lining north & south walls
        { x: 372, y: 208, textureKey: 'prop_vtol_bench', depth: 19 },
        { x: 702, y: 208, textureKey: 'prop_vtol_bench', depth: 19 },
        { x: 568, y: 508, textureKey: 'prop_vtol_bench', depth: 19 },
        { x: 742, y: 508, textureKey: 'prop_vtol_bench', depth: 19 },
        // Forward cockpit instrument console
        { x: 1054, y: 360, textureKey: 'prop_cockpit_console', depth: 20, label: 'FLIGHT DECK', labelColor: '#00f0ff' },
      ],
      signs: [
        { x: 522, y: 198, text: 'ATLANTIC VIEWPORT', color: '#38bdf8', fontSize: 9 },
        { x: 575, y: 360, text: 'CARGO BAY // ALT 14,000 FT', color: '#475569', fontSize: 9 },
        { x: 966, y: 244, text: 'COCKPIT // AIR-RICH', color: '#fbbf24', fontSize: 9 },
      ],
    },
  },
};
