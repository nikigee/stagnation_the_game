import type { LevelDefinition } from '@/core/Types';

export const INTERVIEW_JOYTOYS_LEVEL_DEFINITION: LevelDefinition = {
  id: 'act2_interview_joytoys',
  title: 'MEDICAL CENTER: STREET INQUIRIES',
  subtitle: 'MEDICAL CENTER NEON STRIP — EP. 10B',
  timestamp: 'WEDNESDAY, 7:10 AM',
  defaultZoneId: 'medical_center_strip',
  zones: {
    // =========================================================================
    // DENSE MEGACITY SKYSCRAPER HEART — MEDICAL CENTER STRIP (1960 x 980)
    // Zero-combat Night-City immersion: The Grand Illusion, Crisis Medical Center,
    // Skyway overpass, 3 Joytoy interviews, and Princess's Gang soldiers confrontation.
    // =========================================================================
    medical_center_strip: {
      id: 'medical_center_strip',
      name: 'Medical Center Neon Strip — Baystate City',
      hudLabel: 'MEDICAL CENTER // BAYSTATE CITY',
      width: 1960,
      height: 980,
      rainIntensity: 0.78,
      rainAudioLevel: 0.058,
      musicMode: 'baystate_streets',
      defaultSpawn: { x: 240, y: 256, angle: 0 },
      exteriorRects: [{ x: 0, y: 0, w: 1960, h: 980 }],
      floors: [
        // Rain-soaked wet boulevard asphalt
        { x: 0, y: 0, w: 1960, h: 980, textureKey: 'tile_baystate_asphalt', area: 'outdoor' },
        // Wide north skyscraper promenade
        { x: 40, y: 122, w: 1880, h: 204, textureKey: 'tile_baystate_sidewalk', area: 'outdoor' },
        // Wide south skyscraper promenade
        { x: 40, y: 654, w: 1880, h: 204, textureKey: 'tile_baystate_sidewalk', area: 'outdoor' },
      ],
      walls: [
        // Towering skyscraper facades north & south + avenue barriers west & east
        { x: 0, y: 0, w: 1960, h: 122, kind: 'wall', color: 0x0b1020, strokeColor: 0xc084fc },
        { x: 0, y: 858, w: 1960, h: 122, kind: 'wall', color: 0x0b1020, strokeColor: 0x00f0ff },
        { x: 0, y: 0, w: 40, h: 980, kind: 'wall', color: 0x0b1020, strokeColor: 0x38bdf8 },
        { x: 1920, y: 0, w: 40, h: 980, kind: 'wall', color: 0x0b1020, strokeColor: 0xf43f8e },

        // The Grand Illusion Club marquee entrance facade (North-Center)
        { x: 960, y: 134, w: 148, h: 42, kind: 'counter', blocksBullets: true, blocksSight: false },

        // Skyway Support Pylons (wide open boulevard center)
        { x: 1312, y: 342, w: 44, h: 44, kind: 'wall', color: 0x162033, strokeColor: 0x00f0ff },
        { x: 1312, y: 594, w: 44, h: 44, kind: 'wall', color: 0x162033, strokeColor: 0x00f0ff },

        // Street planters & holographic ad kiosks
        { x: 440, y: 214, w: 72, h: 28, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 740, y: 740, w: 72, h: 28, kind: 'cover', blocksBullets: true, blocksSight: false },
        { x: 1480, y: 740, w: 72, h: 28, kind: 'cover', blocksBullets: true, blocksSight: false },
      ],
      lights: [
        { x: 560, y: 265, radius: 220, color: 0xf43f8e, alpha: 0.25, pulseSpeed: 1.4, pulseAmount: 0.04 },
        { x: 1034, y: 210, radius: 260, color: 0xd946ef, alpha: 0.28, pulseSpeed: 1.9, pulseAmount: 0.05 },
        { x: 1085, y: 716, radius: 230, color: 0x00f0ff, alpha: 0.24, pulseSpeed: 1.6, pulseAmount: 0.04 },
        { x: 1334, y: 490, radius: 290, color: 0x38bdf8, alpha: 0.2, pulseSpeed: 1.7, pulseAmount: 0.04 },
        { x: 1560, y: 280, radius: 230, color: 0xc084fc, alpha: 0.25, pulseSpeed: 1.3, pulseAmount: 0.04 },
        { x: 350, y: 720, radius: 210, color: 0x2dd4bf, alpha: 0.2 },
      ],
      props: [
        {
          x: 1034,
          y: 155,
          textureKey: 'prop_grand_illusion_marquee',
          depth: 19,
          label: 'THE GRAND ILLUSION',
          labelColor: '#d946ef',
        },
        {
          x: 344,
          y: 794,
          textureKey: 'prop_noodle_stand',
          depth: 19,
          label: '24/7 SYNTH-CAFÉ',
          labelColor: '#2dd4bf',
        },
      ],
      signs: [
        { x: 260, y: 152, text: 'CRISIS MEDICAL CENTER // TRAUMA ACCESS', color: '#2dd4bf', fontSize: 10 },
        { x: 560, y: 152, text: 'MEDICAL CENTER // 22ND ST PROMENADE', color: '#f43f8e', fontSize: 10 },
        { x: 1334, y: 152, text: 'BAYSTATE SKYWAY CENTRAL CORRIDOR', color: '#00f0ff', fontSize: 10 },
        { x: 1620, y: 152, text: 'NANODIGITAL BIO-CLINICS // OPEN 24/7', color: '#c084fc', fontSize: 10 },
        { x: 1085, y: 828, text: 'SAKAPUNK // GIVE UP', color: '#00f0ff', fontSize: 10 },
        { x: 1580, y: 828, text: 'TRAUMA TEAM // PLATINUM RESPONSE', color: '#ff2a4b', fontSize: 10 },
      ],
      crowd: {
        density: 0.8,
        maxCount: 110,
        umbrellaRatio: 0.42,
        rimColor: 0x38bdf8,
        secondaryRimColor: 0xf43f8e,
        lanes: [
          // North skyscraper promenade two-way pedestrian stream
          { axis: 'x', start: 64, end: 1896, bandMin: 204, bandMax: 306, minSpeed: 42, maxSpeed: 84, weight: 1.15 },
          // South skyscraper promenade two-way pedestrian stream
          { axis: 'x', start: 64, end: 1896, bandMin: 676, bandMax: 786, minSpeed: 38, maxSpeed: 78, weight: 1.05 },
        ],
        clusters: [
          // Outside The Grand Illusion marquee entrance
          { id: 'grand_illusion_queue', x: 1034, y: 212, radius: 74, maxAgents: 12 },
          // Hanging around 24/7 Synth-Café
          { id: 'synth_cafe_group', x: 368, y: 746, radius: 52, maxAgents: 8 },
          // East neon transit cluster
          { id: 'east_transit_group', x: 1560, y: 256, radius: 60, maxAgents: 7 },
        ],
      },
      traffic: {
        density: 0.65,
        maxCount: 16,
        lanes: [
          // Westbound 2-lane carriageway (strictly clear of north Skyway pylon y: 342-386)
          { id: 'wb_outer', axis: 'x', start: 40, end: 1920, pos: 416, dir: -1, minSpeed: 135, maxSpeed: 195 },
          { id: 'wb_inner', axis: 'x', start: 40, end: 1920, pos: 460, dir: -1, minSpeed: 165, maxSpeed: 225 },
          // Eastbound 2-lane carriageway (strictly clear of south Skyway pylon y: 594-638)
          { id: 'eb_inner', axis: 'x', start: 40, end: 1920, pos: 520, dir: 1, minSpeed: 160, maxSpeed: 220 },
          { id: 'eb_outer', axis: 'x', start: 40, end: 1920, pos: 564, dir: 1, minSpeed: 130, maxSpeed: 190 },
        ],
        crosswalks: [
          // West crosswalk near Crisis Medical Center & Synth-Café
          { x: 400, y: 332, width: 52, height: 316, axis: 'vertical' },
          // Central crosswalk right outside The Grand Illusion
          { x: 1008, y: 332, width: 52, height: 316, axis: 'vertical' },
        ],
      },
    },
  },
};
