import type { DialogueNode, SfxName } from '@/core/Types';

export type CinematicStageId =
  | 'era_optimism_decline'
  | 'era_incursion_stagnation'
  | 'vtol_paris'
  | 'halo_jump'
  | 'memory_mitch'
  | 'title_card';

export const OPENING_CINEMATIC_STAGES: readonly CinematicStageId[] = [
  'era_optimism_decline',
  'era_incursion_stagnation',
  'vtol_paris',
  'halo_jump',
  'memory_mitch',
  'title_card',
] as const;

export interface CinematicBeat {
  id: string;
  stage: CinematicStageId;
  hud: {
    kicker: string;
    title: string;
    subtitle: string;
    telemetry: string;
  };
  /** Optional visual sub-cue for stage renderer (e.g. 'ramp_open', 'course_correct', 'phone_ring') */
  cue?: string;
  /** Optional SFX emitted on beat enter */
  sfx?: SfxName;
  /** Optional rain audio level override */
  rainLevel?: number;
  /** DialogueSystem node(s) displayed at bottom letterbox during this beat */
  nodes: DialogueNode[];
}

export interface OpeningCinematicCallbacks {
  onStageChange?: (beat: CinematicBeat) => void;
  onComplete?: () => void;
}

function cloneNode(node: DialogueNode): DialogueNode {
  return {
    ...node,
    choices: node.choices?.map((choice) => ({
      ...choice,
      next: choice.next?.map((nextNode) => cloneNode(nextNode)),
    })),
  };
}

export function buildOpeningCinematicBeats(
  callbacks?: OpeningCinematicCallbacks,
): CinematicBeat[] {
  const beats: CinematicBeat[] = [
    // =========================================================================
    // STAGE 1: 2020s–2050s — AGE OF OPTIMISM & SHARP DECLINE
    // =========================================================================
    {
      id: 'era_optimism_2020s_2030s',
      stage: 'era_optimism_decline',
      hud: {
        kicker: 'HISTORICAL BRIEFING // 2020–2039',
        title: 'THE AGE OF OPTIMISM',
        subtitle: 'GRAPHENE POWER // EU FEDERATION (2035) // MARS OUTPOST (2037)',
        telemetry: 'GLOBAL VECTOR MAP // NANODIGITAL & ZHENGIO RISE',
      },
      cue: 'optimism',
      rainLevel: 0.02,
      nodes: [
        {
          speaker: 'ARCHIVE // 2020s–2030s',
          portrait: 'system',
          mode: 'narration',
          freq: 'HISTORICAL RECORD 01',
          text: 'The 2020s and 2030s burned bright with promise. Graphene batteries unlocked clean power, medical AI saved millions, and in 2035 Europe united into a single European Union federation—though the UK declined to join.',
        },
        {
          speaker: 'ARCHIVE // 2036–2037',
          portrait: 'system',
          mode: 'narration',
          freq: 'HISTORICAL RECORD 02',
          text: 'In 2036, America elected its first female president as startup NanoDigital invented functional nanomachines and China’s ZhengIO pioneered industrial robotics. By 2037, NASA’s manned Mars mission planted a permanent research outpost.',
        },
      ],
    },
    {
      id: 'era_decline_2040s_2050s',
      stage: 'era_optimism_decline',
      hud: {
        kicker: 'HISTORICAL BRIEFING // 2040–2061',
        title: 'THE SHARP DECLINE',
        subtitle: 'ARCTIC MELT // THREE SUPERPOWERS // SCOTTISH PROXY WAR',
        telemetry: 'SEA LEVEL: CRITICAL // ARCTIC PASSAGE CONTESTED',
      },
      cue: 'decline',
      rainLevel: 0.03,
      nodes: [
        {
          speaker: 'ARCHIVE // 2040s–2050s',
          portrait: 'system',
          mode: 'narration',
          freq: 'HISTORICAL RECORD 03',
          text: 'Then the bill came due. Race riots, crushing unemployment, a failing US dollar, and a second pandemic tore through the 2040s. By the 2050s the Northern Arctic ice vanished—submerging Pacific nations like the Solomon Islands and crowding displaced millions into Mega-Cities.',
        },
        {
          speaker: 'ARCHIVE // 2058–2061',
          portrait: 'system',
          mode: 'narration',
          freq: 'GEOPOLITICAL FLASHPOINT',
          text: 'An open Arctic trade shortcut pitted the United States & Allies against the Sino-Russian Confederacy and the European Union. After leaving NATO, EU forces backed an independent Scotland against US-funded Britain in the 2058–2061 Scottish Proxy War—giving birth to the French PMC ForeignLegion.',
        },
      ],
    },

    // =========================================================================
    // STAGE 2: 2060–2083 — THE INCURSION & THE AGE OF STAGNATION
    // =========================================================================
    {
      id: 'era_incursion_2060_2065',
      stage: 'era_incursion_stagnation',
      hud: {
        kicker: 'ANOMALY ARCHIVE // 2060–2065',
        title: 'THE INCURSION',
        subtitle: 'PSIONIC STORMS // THE SHROUD DISCOVERED // STALEMATE',
        telemetry: 'INFRASTRUCTURE DISRUPTION // SHROUD POCKETS DETECTED',
      },
      cue: 'incursion',
      sfx: 'psy_charge',
      rainLevel: 0.035,
      nodes: [
        {
          speaker: 'ARCHIVE // THE INCURSION',
          portrait: 'system',
          mode: 'narration',
          freq: 'SHROUD TELEMETRY',
          text: 'Between 2060 and 2065, humanity stood on the brink of World War III—until The Incursion struck. Global psionic storms disrupted technological infrastructure worldwide, forcing the superpowers into an uneasy cold stalemate.',
        },
        {
          speaker: 'ARCHIVE // THE SHROUD',
          portrait: 'system',
          mode: 'narration',
          freq: 'ANOMALY FILE',
          text: 'The storms tore open humanity’s awareness of The Shroud: an immaterial psionic dimension harboring uncontacted entities. Pockets of psionic energy lingered in population centers, awakening unexplained psychic phenomena and reshaping reality itself.',
        },
      ],
    },
    {
      id: 'era_stagnation_2065_2083',
      stage: 'era_incursion_stagnation',
      hud: {
        kicker: 'WORLD STATE // 2083',
        title: 'THE AGE OF STAGNATION',
        subtitle: 'NANODIGITAL // ZHENGIO // FOREIGNLEGION // +0.0% TECH GROWTH',
        telemetry: 'YEAR: 2083 // PROGRESS FROZEN SINCE THE 2060s',
      },
      cue: 'stagnation',
      rainLevel: 0.04,
      nodes: [
        {
          speaker: 'ARCHIVE // 2065–2083',
          portrait: 'system',
          mode: 'narration',
          freq: 'PRESENT DAY: 2083',
          text: 'Today it is 2083. Megacorporations—NanoDigital, ZhengIO, and ForeignLegion—rule a decaying Earth while poverty climbs and a mysterious terror organization stalks the shadows. In the unified EU, peace and unity are bought by burying dissent and blasting propaganda.',
        },
        {
          speaker: 'ARCHIVE // STAGNATION',
          portrait: 'system',
          mode: 'narration',
          freq: 'TECH INDEX: FLATLINE',
          text: 'And strangest of all: technological progress has mysteriously stalled for twenty years since the 2060s. Every shiny new product is marginal at best—clever advertising painted over a frozen world.',
        },
      ],
    },

    // =========================================================================
    // STAGE 3: 20,000FT OVER PARIS — AIR-RICH VTOL DROP
    // =========================================================================
    {
      id: 'vtol_approach',
      stage: 'vtol_paris',
      hud: {
        kicker: 'PARIS AIRSPACE // 20,000 FT',
        title: 'AIR-RICH COVERT VTOL',
        subtitle: 'RESTRICTED EU AIRSPACE // TWIN-JET INFILTRATION',
        telemetry: 'ALT: 20,000 FT // CABIN ALARM: ACTIVE',
      },
      cue: 'cabin_alarm',
      sfx: 'alarm',
      rainLevel: 0.03,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'pliskin',
          mode: 'narration',
          freq: 'VTOL CARGO BAY',
          text: '20,000 feet above Paris—crown jewel of the European Union. Inside a twin-jet VTOL, a restricted-airspace alarm pulses red across the bulkhead. Pliskin slips a cheap cigar from his inside pocket; he’d been saving it for a special occasion.',
        },
        {
          speaker: 'NARRATOR',
          portrait: 'pliskin',
          mode: 'narration',
          freq: 'VTOL CARGO BAY',
          text: 'Some grandparents still talked about the old days, when a global flu and a corrupt presidency felt like the end of the world. Their kids inherited the 2040s—race riots, collapsed currency, rising seas, and a second pandemic.',
        },
      ],
    },
    {
      id: 'vtol_ramp_open',
      stage: 'vtol_paris',
      hud: {
        kicker: 'PARIS AIRSPACE // 20,000 FT',
        title: 'CARGO RAMP DEPLOYED',
        subtitle: 'PILOT: RICH // GEAR CHECK: GAS MASK & CHUTE',
        telemetry: 'ALT: 20,000 FT // SLIPSTREAM: 190 KTS',
      },
      cue: 'ramp_open',
      sfx: 'wind',
      rainLevel: 0.045,
      nodes: [
        {
          speaker: 'RICH [PILOT]',
          portrait: 'rich',
          mode: 'npc',
          freq: 'VTOL INTERCOM',
          text: 'The rear cargo doors roar open, a freezing rush of slipstream snapping Pliskin’s cigar out before it’s lit—a sharp reminder to seal his gas mask. Rich tosses him a parachute pack: "Hope you’re not afraid of heights, Pliskin. This is where you get off—hope you know how to perform a HALO jump."',
          choices: [
            {
              label: '"Just keep the engines steady until I clear the ramp."',
              badge: 'CALM',
              next: [
                {
                  speaker: 'PLISKIN',
                  portrait: 'pliskin',
                  mode: 'npc',
                  freq: 'VTOL INTERCOM',
                  text: 'Pliskin tightens the harness straps and steps up to the open threshold, boots braced against the howling wind.',
                },
              ],
            },
            {
              label: '"Next time, drop me closer to the bar—and skip the breeze."',
              badge: 'DRY',
              next: [
                {
                  speaker: 'PLISKIN',
                  portrait: 'pliskin',
                  mode: 'npc',
                  freq: 'VTOL INTERCOM',
                  text: 'Pliskin tucks the ruined cigar back into his coat, seals his visor, and eyes the neon void below.',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'vtol_brief_jump',
      stage: 'vtol_paris',
      hud: {
        kicker: 'PARIS AIRSPACE // 20,000 FT',
        title: 'DROP THRESHOLD',
        subtitle: 'AUTO-CHUTE: 2,000 FT // NO BAG CHECKS ON AIR-RICH',
        telemetry: 'ALT: 20,000 FT // PARIS SKYLINE: BELOW',
      },
      cue: 'ramp_open',
      rainLevel: 0.045,
      nodes: [
        {
          speaker: 'RICH [PILOT]',
          portrait: 'rich',
          mode: 'npc',
          freq: 'VTOL INTERCOM',
          text: 'You stand on the ramp overlooking Paris—miles of skyscrapers and holographic ads, neon lights and raw unfettered capitalism glowing through the rain. Rich leans over the intercom: "Remember, don’t bother trying to pull the line. It’ll deploy itself at exactly 2,000ft. Just focus on not hitting any buildings on the way down."',
          choices: [
            {
              label: '"Auto-deploy at 2,000ft. See you on the ground, Rich."',
              badge: 'COPY',
              next: [
                {
                  speaker: 'PLISKIN',
                  portrait: 'pliskin',
                  mode: 'npc',
                  freq: 'VTOL INTERCOM',
                  text: 'Pliskin gives a two-finger salute over the roar of the twin jets.',
                },
              ],
            },
            {
              label: '"If that chute jams, I’m haunting your VTOL."',
              badge: 'BANTER',
              next: [
                {
                  speaker: 'PLISKIN',
                  portrait: 'pliskin',
                  mode: 'npc',
                  freq: 'VTOL INTERCOM',
                  text: 'Rich laughs into the headset over the slipstream thunder.',
                },
              ],
            },
          ],
        },
        {
          speaker: 'RICH [PILOT]',
          portrait: 'rich',
          mode: 'npc',
          freq: 'AIR-RICH',
          text: '"Oh, and before I forget—if you need to fly Air-Rich again, be sure to contact me by Net-Phone. The civvy stuff may have better amenities for less credits, but I don’t check your bags on boarding."',
        },
      ],
    },

    // =========================================================================
    // STAGE 4: THE HALO JUMP — FREEFALL, COURSE CORRECTION & CORPORATE ZONE LANDING
    // =========================================================================
    {
      id: 'halo_freefall',
      stage: 'halo_jump',
      hud: {
        kicker: 'HALO DESCENT // PARIS NIGHTSCAPE',
        title: 'TERMINAL VELOCITY',
        subtitle: 'HIGH-ALTITUDE LOW-OPENING // GPS CHECK',
        telemetry: 'ALT: 13,400 FT // DESCENT: 175 MPH',
      },
      cue: 'freefall',
      sfx: 'wind',
      rainLevel: 0.055,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'pliskin',
          mode: 'narration',
          freq: 'FREEFALL',
          text: 'You dive off the ramp into freezing air rushing across every inch of your suit. Remembering your training, you reach for your GPS device to track wind drift—shit. The pocket zipper is jammed tight against the slipstream.',
        },
      ],
    },
    {
      id: 'halo_course_correct',
      stage: 'halo_jump',
      hud: {
        kicker: 'HALO DESCENT // WIND SHEAR',
        title: 'COURSE CORRECTION',
        subtitle: 'DRIFT: +3 CLICKS LEFTWARD // MISSED WAYPOINT',
        telemetry: 'ALT: 6,800 FT // STEERING TO DROP ZONE',
      },
      cue: 'course_correct',
      rainLevel: 0.06,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'pliskin',
          mode: 'narration',
          freq: 'FREEFALL // GPS',
          text: 'You yank the zipper free and squint at the display while barreling past blinding holographic billboards. While you fumbled with the pocket, a crosswind shoved you off course by more than 3 clicks leftwards—banking hard, you tuck your shoulders and carve back toward the landing corridor.',
        },
      ],
    },
    {
      id: 'halo_chute_deploy',
      stage: 'halo_jump',
      hud: {
        kicker: 'HALO DESCENT // 2,000 FT',
        title: 'AUTO-CHUTE DEPLOYED',
        subtitle: 'CANOPY OPEN ON CUE // FINAL APPROACH',
        telemetry: 'ALT: 2,000 FT // CHUTE: LOCKED',
      },
      cue: 'chute_open',
      sfx: 'dash',
      rainLevel: 0.06,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'pliskin',
          mode: 'narration',
          freq: 'FINAL STRETCH',
          text: 'Final stretch—dots and neon streaks swell into towering concrete facades racing up to meet you. Right at 2,000ft, the auto-chute snaps open on cue, jolting your harness taut as you stabilize the lines through the rain.',
        },
      ],
    },
    {
      id: 'halo_landing',
      stage: 'halo_jump',
      hud: {
        kicker: 'PARIS // CORPORATE ZONE',
        title: 'TOUCHDOWN',
        subtitle: 'CIVILIAN WITNESSES // HOLO-PHONE CAMERAS',
        telemetry: 'ALT: 0 FT // STATUS: CLEAR',
      },
      cue: 'landing',
      sfx: 'impact',
      rainLevel: 0.06,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'pliskin',
          mode: 'narration',
          freq: 'CORPORATE ZONE',
          text: 'You drop onto wet pavement in a hero pose, drawing stares from a well-dressed crowd as you unclasp the chute. Half of them are filming on flagship holo-phones—tomorrow you’ll probably be an overnight meme. Still, landing in a Corporate Zone beats a Combat Zone with nothing more than a knife. Time to vanish before security arrives.',
        },
      ],
    },

    // =========================================================================
    // STAGE 5: MEMORY — ONE WEEK AGO (MITCH'S CALL)
    // =========================================================================
    {
      id: 'memory_apartment_call',
      stage: 'memory_mitch',
      hud: {
        kicker: 'MEMORY // ONE WEEK AGO',
        title: 'RETIREMENT APARTMENT',
        subtitle: 'INCOMING NET-PHONE CALL // OLD FRIEND',
        telemetry: 'SIGNAL: ENCRYPTED // CALLER: MITCH',
      },
      cue: 'phone_ring',
      sfx: 'phone_ring',
      rainLevel: 0.055,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'pliskin',
          mode: 'narration',
          freq: 'MEMORY // -7 DAYS',
          text: 'Walking through the Parisian rain, your mind drifts back one week to your cramped, rain-streaked retirement apartment. You woke up to your Net-Phone ringing—a call from an old friend you hadn’t spoken to in years.',
        },
        {
          speaker: 'MITCH [NET-PHONE]',
          portrait: 'mitch',
          mode: 'codec',
          freq: 'NET-PHONE',
          text: '"Hey Pliskin, it’s Mitch."',
        },
      ],
    },
    {
      id: 'memory_war_buddies',
      stage: 'memory_mitch',
      hud: {
        kicker: 'MEMORY // SERVICE DOSSIER',
        title: 'BROTHERS IN ARMS',
        subtitle: 'ENGLAND (UN) // MOROCCO (MARINES) // DC COVERT OPS',
        telemetry: 'NYPD // MARIA // 10 YEARS OF SILENCE',
      },
      cue: 'dossier',
      rainLevel: 0.06,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'mitch',
          mode: 'narration',
          freq: 'MEMORY // DOSSIER',
          text: 'Mitch is an old war-buddy—you served together in England as UN Peacekeepers, briefly as Marines in Morocco, and then inside a three-letter covert ops team in DC. Back then, you were best friends. Ten years ago, Mitch left the military to join the NYPD, hoping to do some good.',
        },
        {
          speaker: 'NARRATOR',
          portrait: 'pliskin',
          mode: 'narration',
          freq: 'MEMORY // PRESENT',
          text: 'You heard he married an AI researcher named Maria before the two of you drifted apart. Now you’re retired, boots wet on Paris pavement, heading for a riverside bar to find out what made Mitch call you across an ocean after all this time.',
        },
      ],
    },

    // =========================================================================
    // STAGE 6: KOJIMA-STYLE CHAPTER TITLE CARD -> LEVEL SCENE
    // =========================================================================
    {
      id: 'title_card_grotto',
      stage: 'title_card',
      hud: {
        kicker: 'ACT I // CHAPTER 01',
        title: 'THE GRIZZLY GROTTO',
        subtitle: 'PARIS, 2083 — TUESDAY, 6:21 PM',
        telemetry: 'INSERTION COMPLETE // PROCEED TO THE SEINE BRIDGE',
      },
      cue: 'title_card',
      sfx: 'codec',
      rainLevel: 0.065,
      nodes: [
        {
          speaker: 'ACT I // CHAPTER 01',
          portrait: 'system',
          mode: 'narration',
          freq: 'PARIS, 2083 — 6:21 PM',
          text: 'THE GRIZZLY GROTTO — Tuesday, 6:21 PM. A dim riverside dive tucked beside a rain-slicked bridge over the Seine, where Mitch waits with answers.',
        },
      ],
    },
  ];

  if (callbacks) {
    attachCallbacksToBeats(beats, callbacks);
  }

  return beats;
}

function attachCallbacksToBeats(
  beats: CinematicBeat[],
  callbacks: OpeningCinematicCallbacks,
): void {
  beats.forEach((beat, beatIdx) => {
    const firstNode = beat.nodes[0];
    if (firstNode) {
      firstNode.onEnter = () => callbacks.onStageChange?.(beat);
    }
    if (beatIdx === beats.length - 1) {
      const lastNode = beat.nodes[beat.nodes.length - 1];
      // Never attach completion onDone to a node with choices.
      if (lastNode && (!lastNode.choices || lastNode.choices.length === 0)) {
        lastNode.onDone = () => callbacks.onComplete?.();
      }
    }
  });
}

export function flattenOpeningCinematicNodes(
  beats: CinematicBeat[],
  callbacks?: OpeningCinematicCallbacks,
): DialogueNode[] {
  const clonedBeats = beats.map((beat) => ({
    ...beat,
    nodes: beat.nodes.map((node) => cloneNode(node)),
  }));

  if (callbacks) {
    attachCallbacksToBeats(clonedBeats, callbacks);
  }

  const flattened: DialogueNode[] = [];
  for (const beat of clonedBeats) {
    for (const node of beat.nodes) {
      flattened.push(node);
    }
  }
  return flattened;
}

export function getOpeningCinematicLoreText(): string {
  const beats = buildOpeningCinematicBeats();
  const parts: string[] = [];
  const pushNode = (node: DialogueNode) => {
    parts.push(node.speaker, node.freq ?? '', node.text);
    if (node.choices) {
      for (const ch of node.choices) {
        parts.push(ch.label);
        if (ch.next) {
          for (const nextNode of ch.next) pushNode(nextNode);
        }
      }
    }
  };

  for (const beat of beats) {
    parts.push(beat.hud.kicker, beat.hud.title, beat.hud.subtitle, beat.hud.telemetry);
    for (const node of beat.nodes) {
      pushNode(node);
    }
  }
  return parts.join('\n');
}
