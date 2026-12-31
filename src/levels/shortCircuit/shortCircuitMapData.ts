import type { LevelDefinition } from '@/core/Types';

export const SHORT_CIRCUIT_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act2_short_circuit',
  title: 'SHORT CIRCUIT',
  subtitle: 'ARGUS INC. ROOFTOP BAR → STREET EXIT — EP. 11',
  timestamp: 'WEDNESDAY, 8:25 AM',
  defaultZoneId: 'short_circuit_bar',
  zones: {
    // =========================================================================
    // ZONE 1: SHORT CIRCUIT — ROOFTOP NETRUNNER BAR ABOVE ARGUS INC. (1280 x 720)
    // Zero-combat atmosphere: wrap-around rain glass overlooking Medical Center,
    // glowing cyan bar counter, ice-bath booth, server racks, Livewire & 3 regulars.
    // =========================================================================
    short_circuit_bar: {
      id: 'short_circuit_bar',
      name: 'Short Circuit — Rooftop Bar Above Argus Inc.',
      hudLabel: 'SHORT CIRCUIT // ARGUS INC. ROOFTOP',
      width: 1280,
      height: 720,
      rainIntensity: 0.45,
      rainAudioLevel: 0.04,
      musicMode: 'short_circuit_bar',
      defaultSpawn: { x: 200, y: 360, angle: 0 },
      exteriorRects: [{ x: 40, y: 0, w: 1200, h: 120 }],
      floors: [
        // Panoramic neon skyline exterior ledge along the top glass
        { x: 0, y: 0, w: 1280, h: 124, textureKey: 'tile_baystate_asphalt', area: 'outdoor' },
        // Sleek dark slate interior bar floor
        { x: 64, y: 124, w: 1152, h: 532, textureKey: 'tile_bar_floor', area: 'indoor' },
        // Dim wet concrete alcove beside the service lift
        { x: 64, y: 270, w: 110, h: 180, textureKey: 'tile_baystate_sidewalk', area: 'indoor' },
      ],
      walls: [
        // Outer perimeter walls (top is tall panoramic glass overlooking Medical Center)
        { x: 0, y: 112, w: 1280, h: 16, kind: 'glass', blocksBullets: true, blocksSight: false, strokeColor: 0x00f0ff },
        { x: 0, y: 656, w: 1280, h: 64, kind: 'wall', color: 0x0b1020, strokeColor: 0x38bdf8 },
        { x: 0, y: 112, w: 64, h: 560, kind: 'wall', color: 0x0b1020, strokeColor: 0x00f0ff },
        { x: 1216, y: 112, w: 64, h: 560, kind: 'wall', color: 0x0b1020, strokeColor: 0xc084fc },

        // Glowing central-east bar counter where Livewire stands
        { x: 640, y: 210, w: 280, h: 42, kind: 'counter', blocksBullets: true, blocksSight: false },
        { x: 640, y: 210, w: 36, h: 120, kind: 'counter', blocksBullets: true, blocksSight: false },

        // Ice-bath booth divider wall (south-west)
        { x: 320, y: 500, w: 20, h: 140, kind: 'wall', color: 0x162033, strokeColor: 0x2dd4bf },

        // Low booth tables for Kestrel & Null
        { x: 860, y: 500, w: 110, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 520, y: 500, w: 110, h: 36, kind: 'cover', blocksBullets: true, blocksSight: false },
      ],
      lights: [
        { x: 780, y: 240, radius: 260, color: 0x00f0ff, alpha: 0.28, pulseSpeed: 1.5, pulseAmount: 0.04 },
        { x: 250, y: 540, radius: 210, color: 0x2dd4bf, alpha: 0.24, pulseSpeed: 1.8, pulseAmount: 0.04 },
        { x: 915, y: 520, radius: 200, color: 0xc084fc, alpha: 0.22, pulseSpeed: 1.3, pulseAmount: 0.03 },
        { x: 575, y: 520, radius: 190, color: 0x38bdf8, alpha: 0.2, pulseSpeed: 1.6, pulseAmount: 0.03 },
        { x: 1120, y: 310, radius: 180, color: 0xf43f8e, alpha: 0.16, pulseSpeed: 1.9, pulseAmount: 0.04 },
        { x: 130, y: 360, radius: 150, color: 0xfbbf24, alpha: 0.16, pulseSpeed: 1.2, pulseAmount: 0.03 },
      ],
      props: [
        {
          x: 210,
          y: 550,
          textureKey: 'prop_netrunner_icebath',
          depth: 15,
          label: 'ICE BATH',
          labelColor: '#2dd4bf',
        },
        {
          x: 1164,
          y: 230,
          textureKey: 'prop_server_rack',
          depth: 15,
        },
        {
          x: 1164,
          y: 342,
          textureKey: 'prop_server_rack',
          depth: 15,
        },
        {
          x: 1164,
          y: 454,
          textureKey: 'prop_server_rack',
          depth: 15,
        },
      ],
      signs: [
        { x: 400, y: 148, text: 'SHORT CIRCUIT // ARGUS INC. 60F — DECKS OFF THE TABLE', color: '#00f0ff', fontSize: 11 },
        { x: 140, y: 245, text: 'SERVICE LIFT // STREET EXIT', color: '#fbbf24', fontSize: 10 },
        { x: 780, y: 192, text: 'LIVEWIRE’S BAR', color: '#00f0ff', fontSize: 10 },
        { x: 210, y: 618, text: 'DEEP-DIVE COOLING BAY', color: '#2dd4bf', fontSize: 10 },
      ],
    },

    // =========================================================================
    // ZONE 2: ARGUS INC. STREET EXIT — RAIN-SOAKED ALLEY & BLACK SUV AMBUSH
    // =========================================================================
    argus_street_exit: {
      id: 'argus_street_exit',
      name: 'Argus Inc. Side Alley — Street Exit',
      hudLabel: 'ARGUS INC. // STREET EXIT',
      width: 1120,
      height: 620,
      rainIntensity: 0.9,
      rainAudioLevel: 0.068,
      musicMode: 'baystate_streets',
      defaultSpawn: { x: 200, y: 310, angle: 0 },
      exteriorRects: [{ x: 0, y: 0, w: 1120, h: 620 }],
      floors: [
        { x: 0, y: 0, w: 1120, h: 620, textureKey: 'tile_baystate_asphalt', area: 'outdoor' },
        { x: 48, y: 110, w: 260, h: 400, textureKey: 'tile_baystate_sidewalk', area: 'outdoor' },
      ],
      walls: [
        { x: 0, y: 0, w: 1120, h: 90, kind: 'wall', color: 0x0b1020, strokeColor: 0x38bdf8 },
        { x: 0, y: 530, w: 1120, h: 90, kind: 'wall', color: 0x0b1020, strokeColor: 0xf43f8e },
        { x: 0, y: 0, w: 48, h: 620, kind: 'wall', color: 0x0b1020, strokeColor: 0x00f0ff },
        { x: 1072, y: 0, w: 48, h: 620, kind: 'wall', color: 0x0b1020, strokeColor: 0xf43f8e },
      ],
      lights: [
        { x: 220, y: 310, radius: 190, color: 0x00f0ff, alpha: 0.2, pulseSpeed: 1.5, pulseAmount: 0.04 },
        { x: 560, y: 310, radius: 240, color: 0xfef3c7, alpha: 0.24, pulseSpeed: 0.8, pulseAmount: 0.02 },
        { x: 760, y: 310, radius: 220, color: 0xf43f8e, alpha: 0.24, pulseSpeed: 1.7, pulseAmount: 0.04 },
      ],
      props: [
        {
          x: 640,
          y: 310,
          textureKey: 'prop_black_suv',
          depth: 20,
        },
      ],
      signs: [
        { x: 190, y: 120, text: 'ARGUS INC. // SERVICE EXIT', color: '#38bdf8', fontSize: 10 },
        { x: 620, y: 120, text: 'CURB ACCESS // NO STOPPING', color: '#f43f8e', fontSize: 10 },
      ],
      crowd: {
        density: 0.15,
        maxCount: 8,
        umbrellaRatio: 0.5,
        rimColor: 0x38bdf8,
        secondaryRimColor: 0xf43f8e,
        lanes: [
          // Very sparse passers-by along the alley fringe to preserve ambush tension
          { axis: 'x', start: 80, end: 1040, bandMin: 132, bandMax: 168, minSpeed: 40, maxSpeed: 64, weight: 1 },
          { axis: 'x', start: 80, end: 1040, bandMin: 460, bandMax: 500, minSpeed: 38, maxSpeed: 60, weight: 0.8 },
        ],
      },
    },
  },
};
