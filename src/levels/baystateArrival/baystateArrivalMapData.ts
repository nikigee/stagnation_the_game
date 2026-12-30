import type { LevelDefinition } from '@/core/Types';

export const BAYSTATE_ARRIVAL_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act2_baystate_arrival',
  title: 'THE OTHER SIDE OF MIDNIGHT',
  subtitle: 'EAST MARINA // BAYSTATE CITY — ACT II, EPISODE 9',
  timestamp: 'WEDNESDAY, 4:40 AM',
  defaultZoneId: 'east_marina_concourse',
  zones: {
    // =========================================================================
    // SEAMLESS NIGHT-CITY WATERFRONT STRIP (2260 x 1060)
    // West: East Marina Landing Pad (Air-Rich's VTOL)
    // Center: Rain-Slick Neon Concourse (Holo-Ads, Skyway, Noodle Stand, Runner)
    // East: Dataterm Plaza & Maelstrom Ambush Arena
    // =========================================================================
    east_marina_concourse: {
      id: 'east_marina_concourse',
      name: 'Su-Su Ramen → Baystate Neon Concourse',
      hudLabel: 'SU-SU RAMEN // BAYSTATE CITY',
      width: 2260,
      height: 1060,
      rainIntensity: 0.72,
      rainAudioLevel: 0.055,
      musicMode: 'baystate_streets',
      defaultSpawn: { x: 884, y: 296, angle: Math.PI * 0.5 },
      exteriorRects: [{ x: 0, y: 0, w: 2260, h: 1060 }],
      floors: [
        // Main Night-City rain-slick mirrored asphalt boulevard
        { x: 0, y: 0, w: 2260, h: 1060, textureKey: 'tile_baystate_asphalt', area: 'outdoor' },
        // West East Marina concrete landing pier
        { x: 96, y: 150, w: 564, h: 760, textureKey: 'tile_baystate_pier', area: 'outdoor' },
        // North megacity neon promenade sidewalk
        { x: 660, y: 118, w: 1552, h: 205, textureKey: 'tile_baystate_sidewalk', area: 'outdoor' },
        // South megacity neon promenade sidewalk
        { x: 660, y: 737, w: 1552, h: 205, textureKey: 'tile_baystate_sidewalk', area: 'outdoor' },
        // East Dataterm pedestrian plaza island
        { x: 1940, y: 323, w: 272, h: 414, textureKey: 'tile_baystate_sidewalk', area: 'outdoor' },
      ],
      walls: [
        // Outer perimeter walls (Skyscraper tower bases north/south, harbor seawall west, avenue barricade east)
        { x: 0, y: 0, w: 2260, h: 118, kind: 'wall', color: 0x0c1324, strokeColor: 0x38bdf8 },
        { x: 0, y: 942, w: 2260, h: 118, kind: 'wall', color: 0x0c1324, strokeColor: 0xf43f8e },
        { x: 0, y: 0, w: 96, h: 1060, kind: 'railing', blocksBullets: false, blocksSight: false, color: 0x0f253f, strokeColor: 0x38bdf8 },
        { x: 2212, y: 0, w: 48, h: 1060, kind: 'wall', color: 0x0c1324, strokeColor: 0x00f0ff },

        // Pier freight containers & chain-link perimeter fence separating empty drop strip from Neon Concourse
        // Wide 216px open entry gate at y: 422..638!
        { x: 644, y: 118, w: 18, h: 304, kind: 'railing', blocksBullets: false, blocksSight: false, color: 0x1e293b, strokeColor: 0x38bdf8 },
        { x: 644, y: 638, w: 18, h: 304, kind: 'railing', blocksBullets: false, blocksSight: false, color: 0x1e293b, strokeColor: 0xf43f8e },
        { x: 430, y: 214, w: 124, h: 52, kind: 'wall', color: 0x0d2238, strokeColor: 0x38bdf8 },
        { x: 430, y: 794, w: 124, h: 52, kind: 'wall', color: 0x271029, strokeColor: 0xf43f8e },

        // Central Concourse street structures & cover
        // Waterfront Noodle Stand counter
        { x: 822, y: 178, w: 124, h: 54, kind: 'counter', blocksBullets: true, blocksSight: false },
        // Skyway Support Pylons (wide open lanes between them!)
        { x: 1014, y: 344, w: 44, h: 44, kind: 'wall', color: 0x162033, strokeColor: 0x00f0ff },
        { x: 1014, y: 672, w: 44, h: 44, kind: 'wall', color: 0x162033, strokeColor: 0x00f0ff },
        // Concrete street planters / neon holo-kiosk dividers
        { x: 1272, y: 256, w: 74, h: 28, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1272, y: 774, w: 74, h: 28, kind: 'cover', blocksBullets: true, blocksSight: false },

        // East Dataterm Plaza Tactical Cover (Maelstrom Ambush Arena!)
        // West approach jersey barriers for Pliskin & crew
        { x: 1520, y: 378, w: 28, h: 86, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1520, y: 598, w: 28, h: 86, kind: 'cover', blocksBullets: true, blocksSight: false },
        // Hijacked Armored Courier Van (centerpiece of Maelstrom ambush)
        { x: 1712, y: 468, w: 116, h: 58, kind: 'cover', blocksBullets: true, blocksSight: true },
        // North & South flanking containers / barriers in Dataterm Plaza
        { x: 1718, y: 214, w: 124, h: 52, kind: 'wall', color: 0x0d2238, strokeColor: 0x38bdf8 },
        { x: 1718, y: 792, w: 124, h: 52, kind: 'wall', color: 0x271029, strokeColor: 0xf43f8e },
        { x: 1898, y: 360, w: 28, h: 72, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1898, y: 632, w: 28, h: 72, kind: 'cover', blocksBullets: true, blocksSight: false },
        // Public Baystate Dataterm pedestal (East Plaza focal point)
        { x: 2046, y: 501, w: 50, h: 58, kind: 'counter', blocksBullets: true, blocksSight: false },
      ],
      lights: [
        // East Marina landing pad amber/cyan beacon wash
        { x: 260, y: 530, radius: 220, color: 0x38bdf8, alpha: 0.2, pulseSpeed: 1.4, pulseAmount: 0.03 },
        { x: 350, y: 430, radius: 145, color: 0xfbbf24, alpha: 0.18 },
        // Night-City Neon Concourse blinding magenta / cyan / orange glow pools!
        { x: 884, y: 220, radius: 195, color: 0xfb923c, alpha: 0.25, pulseSpeed: 1.2, pulseAmount: 0.03 },
        { x: 1036, y: 530, radius: 290, color: 0x00f0ff, alpha: 0.18, pulseSpeed: 1.8, pulseAmount: 0.04 },
        { x: 1220, y: 210, radius: 230, color: 0xff2a4b, alpha: 0.22, pulseSpeed: 2.1, pulseAmount: 0.05 },
        { x: 1210, y: 830, radius: 230, color: 0xc084fc, alpha: 0.24, pulseSpeed: 1.6, pulseAmount: 0.04 },
        { x: 1440, y: 530, radius: 240, color: 0xf43f8e, alpha: 0.18 },
        // East Dataterm Plaza red Maelstrom hazard + electric cyan terminal beacon
        { x: 1770, y: 497, radius: 220, color: 0xff2a4b, alpha: 0.22, pulseSpeed: 3.0, pulseAmount: 0.06 },
        { x: 2070, y: 530, radius: 230, color: 0x00f0ff, alpha: 0.28, pulseSpeed: 1.9, pulseAmount: 0.04 },
      ],
      props: [
        // Pier freight containers (empty Pier 19 drop pad after Rich lifted off north!)
        { x: 492, y: 240, textureKey: 'prop_container_cyan', depth: 19 },
        { x: 492, y: 820, textureKey: 'prop_container_magenta', depth: 19 },
        // Steaming Su-Su Ramen Waterfront Stall
        { x: 884, y: 205, textureKey: 'prop_noodle_stand', depth: 19, label: 'SU-SU RAMEN', labelColor: '#fb923c' },
        // East Plaza containers & hijacked armored courier van
        { x: 1780, y: 240, textureKey: 'prop_container_cyan', depth: 19 },
        { x: 1780, y: 818, textureKey: 'prop_container_magenta', depth: 19 },
        { x: 1770, y: 497, textureKey: 'prop_cargo_van', depth: 20, label: 'HIJACKED COURIER VAN', labelColor: '#ff5a1f' },
        // Public Baystate Dataterm
        { x: 2071, y: 530, textureKey: 'prop_baystate_dataterm', depth: 20, label: 'PUBLIC DATATERM', labelColor: '#00f0ff' },
      ],
      signs: [
        { x: 250, y: 184, text: 'EAST MARINA // PIER 19 DROP STRIP', color: '#38bdf8', fontSize: 11 },
        { x: 644, y: 392, text: 'EAST MARINA BLVD →', color: '#fbbf24', fontSize: 10 },
        { x: 1036, y: 148, text: 'BAYSTATE SKYWAY OVERPASS', color: '#00f0ff', fontSize: 11 },
        { x: 1385, y: 148, text: 'NANODIGITAL // TECHNOLOGY DOES SOLVE PROBLEMS', color: '#c084fc', fontSize: 10 },
        { x: 1220, y: 906, text: 'SAKAPUNK // GIVE UP', color: '#38bdf8', fontSize: 10 },
        { x: 1768, y: 152, text: 'TRAUMA TEAM // DON’T TAKE A CHANCE', color: '#ff2a4b', fontSize: 11 },
        { x: 2071, y: 468, text: 'BAYSTATE CITY NET // DATATERM', color: '#00f0ff', fontSize: 10 },
      ],
    },
  },
};
