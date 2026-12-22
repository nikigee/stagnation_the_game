import type { DialogueNode, MusicMode, SfxName } from '@/core/Types';

export type RiverbedEpilogueStageId =
  | 'ep5_riverbed_recap'
  | 'ep5_foreignlegion_rayner'
  | 'ep5_title_outro';

export const RIVERBED_EPILOGUE_STAGES: readonly RiverbedEpilogueStageId[] = [
  'ep5_riverbed_recap',
  'ep5_foreignlegion_rayner',
  'ep5_title_outro',
] as const;

export interface RiverbedEpilogueBeat {
  id: string;
  stage: RiverbedEpilogueStageId;
  hud: {
    kicker: string;
    title: string;
    subtitle: string;
    telemetry: string;
  };
  cue?: string;
  sfx?: SfxName;
  musicMode?: MusicMode;
  rainLevel?: number;
  nodes: DialogueNode[];
}

export interface RiverbedEpilogueCallbacks {
  onStageChange?: (beat: RiverbedEpilogueBeat) => void;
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

/**
 * Episode 5 Post-Climax Epilogue: Muddy Seine Riverbed & ForeignLegion Rayner Intercept.
 * Strictly Pliskin POV — reveals NanoDigital / Athena / Notre Dame recap & Rayner's armored
 * convoy leading to the Eiffel Tower without leaking Houston's private secrets.
 */
export function buildRiverbedEpilogueBeats(
  callbacks?: RiverbedEpilogueCallbacks,
): RiverbedEpilogueBeat[] {
  const beats: RiverbedEpilogueBeat[] = [
    // =========================================================================
    // STAGE 1: SOAKED ON THE SEINE RIVERBED — RECAP OF BITUITUS'S CONFESSION
    // =========================================================================
    {
      id: 'ep5_riverbed_crawl',
      stage: 'ep5_riverbed_recap',
      hud: {
        kicker: 'SEINE RIVERBANK // 10:12 PM',
        title: 'AFTER THE BLAST',
        subtitle: 'EASTERN COMBAT ZONE EMBANKMENT // PAST 10:00 PM CURFEW',
        telemetry: 'PENTHOUSE: DESTROYED // TARGET BITUITUS: KIA // SEINE CURRENT: HEAVY',
      },
      cue: 'riverbed_recap',
      sfx: 'water_splash',
      musicMode: 'cinematic',
      rainLevel: 0.085,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'system',
          mode: 'narration',
          freq: 'SEINE RIVERBED',
          text: 'Black river water spits the Renegades onto a slick, mud-choked embankment beneath a rusted highway overpass. Across the dark current, orange smoke pours out of Bituitus’s blown-out panoramic window—and of the grey-poncho phantom who walked on the Seine, there is not even a ripple left.',
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'RIVERBED',
          text: '“*Cough*—ugh, I swallowed half the Seine! Did everybody make it?! That psycho in the poncho stood right ON TOP of the river and blew Bituitus off the map!”',
        },
        {
          speaker: 'SKYE',
          portrait: 'skye',
          mode: 'npc',
          freq: 'RIVERBED',
          text: '“I’m intact... barely. She didn’t aim for us. She led us straight to Bituitus, waited until he talked, and silenced him before he could finish his sentence.”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'RIVERBED',
          text: '“And what he said before the rocket hit changes everything. NanoDigital—the largest megacorp on earth—is funding the ENS. They handed Vercingetorix a super AI called PROJECT: Athena. And he’s launching his attack at Notre Dame at midnight.”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'RIVERBED',
          text: '“Less than two hours until midnight, and Paris is locked down under military curfew. Mitch is going to lose his mind when we—wait. Heads down. Engines coming fast along the embankment.”',
        },
        {
          speaker: 'MITCH [CODEC]',
          portrait: 'mitch',
          mode: 'codec',
          freq: '140.85',
          sfx: 'codec',
          text: '“Pliskin?! Talk to me—my scanner just lit up with a thermal blast over La Pitt! Are you guys alive down there—?!”',
        },
      ],
    },

    // =========================================================================
    // STAGE 2: THREE MATTE-BLACK FOREIGNLEGION SUVS & RAYNER INTERCEPT
    // =========================================================================
    {
      id: 'ep5_rayner_intercept',
      stage: 'ep5_foreignlegion_rayner',
      hud: {
        kicker: 'ARMORED CONVOY // 10:15 PM',
        title: 'FOREIGNLEGION INTERCEPT',
        subtitle: 'THREE MATTE-BLACK SUVS // RAYNER // EIFFEL TOWER SUMMONS',
        telemetry: 'OPTIC LOCK: TWIN RED SKULL-CAMERAS // DESTINATION: EIFFEL TOWER',
      },
      cue: 'rayner_convoy',
      sfx: 'convoy_rumble',
      musicMode: 'mitch_confession',
      rainLevel: 0.075,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'system',
          mode: 'narration',
          freq: 'EMBANKMENT',
          text: 'Blinding LED floodlights slice through the downpour as three matte-black armored SUVs roar down the concrete ramp and box the soaked crew against the water’s edge. Crisp white stencils gleam along every reinforced door: FOREIGNLEGION.',
        },
        {
          speaker: 'NARRATOR',
          portrait: 'system',
          mode: 'narration',
          freq: 'EMBANKMENT',
          text: 'The lead door swings wide. Out steps a towering, inhumanly muscular colossus—easily six foot five—draped in a rain-dark tactical coat. Where his eyes should be, twin red cybernetic skull-cameras whirr, click, and refocus with mechanical precision directly onto Pliskin.',
        },
        {
          speaker: 'RAYNER [FOREIGNLEGION]',
          portrait: 'rayner',
          mode: 'npc',
          freq: 'FOREIGNLEGION',
          sfx: 'laser_lock',
          text: '“Relax the trigger fingers, renegades. If ForeignLegion wanted four waterlogged corpses in the Seine, we wouldn’t have wasted the gas driving down here. Name’s Rayner.”',
        },
        {
          speaker: 'RAYNER [FOREIGNLEGION]',
          portrait: 'rayner',
          mode: 'npc',
          freq: 'FOREIGNLEGION',
          text: '“You’ve had a very noisy evening—Grizzly Grotto, Suites La Rosière, OXXO, Shelter Paris East, and now a smoking hole in La Pitt. My employer has been watching the whole show, and she’s invited you to the Eiffel Tower.”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'EMBANKMENT',
          text: '“And if we turn down the corporate invitation?”',
          choices: [
            {
              label: '“We don’t take rides from megacorp mercs, Rayner.”',
              badge: 'DEFIANT',
              next: [
                {
                  speaker: 'RAYNER [FOREIGNLEGION]',
                  portrait: 'rayner',
                  mode: 'npc',
                  freq: 'FOREIGNLEGION',
                  text: '“Suit yourself—though I’d check your roster first. Your loud friend Kostika didn’t disappear into an ordinary EU holding cell tonight. My boss holds his leash... and she’s the only one who can get you past the military cordon around Notre Dame before midnight.”',
                },
              ],
            },
            {
              label: '“Does your boss know what Vercingetorix is planning at Notre Dame?”',
              badge: 'PRAGMATIC',
              next: [
                {
                  speaker: 'RAYNER [FOREIGNLEGION]',
                  portrait: 'rayner',
                  mode: 'npc',
                  freq: 'FOREIGNLEGION',
                  text: '“Smart soldier. She knows more about tonight’s clock than the EU Garrison does—and she happens to be holding your friend Kostika’s transfer papers. Climb in dry, talk terms at the Eiffel Tower, and maybe Paris survives past twelve.”',
                },
              ],
            },
          ],
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'EMBANKMENT',
          text: '“They’ve got Kostika?! Damn it... we’re out of time and surrounded by three armored trucks anyway. Let’s hear what ForeignLegion wants.”',
        },
        {
          speaker: 'RAYNER [FOREIGNLEGION]',
          portrait: 'rayner',
          mode: 'npc',
          freq: 'FOREIGNLEGION',
          text: '“Sensible choice. Middle truck, dry towels in the back. Next stop: Corporate Zone de Paris—the Eiffel Tower.”',
        },
      ],
    },

    // =========================================================================
    // STAGE 3: KOJIMA-STYLE EPISODE 05 OUTRO CARD
    // =========================================================================
    {
      id: 'ep5_outro_card',
      stage: 'ep5_title_outro',
      hud: {
        kicker: 'ACT I // EPISODE 05 COMPLETE',
        title: 'LA PITT',
        subtitle: 'NEXT: FOREIGNLEGION — EIFFEL TOWER // TUESDAY, 10:30 PM',
        telemetry: 'NANODIGITAL CONFIRMED // ATHENA: SUPER AI // NOTRE DAME: MIDNIGHT',
      },
      cue: 'title_outro',
      sfx: 'codec',
      musicMode: 'victory',
      rainLevel: 0.04,
      nodes: [
        {
          speaker: 'ACT I // EPISODE 05 COMPLETE',
          portrait: 'system',
          mode: 'narration',
          freq: 'PARIS, 2083 — 10:18 PM',
          text: 'As the three matte-black ForeignLegion SUVs climb out of the Combat Zone toward the illuminated lattice of the Eiffel Tower, less than two hours remain until midnight at Notre Dame.',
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
  beats: RiverbedEpilogueBeat[],
  callbacks: RiverbedEpilogueCallbacks,
): void {
  beats.forEach((beat, beatIdx) => {
    const firstNode = beat.nodes[0];
    if (firstNode) {
      firstNode.onEnter = () => callbacks.onStageChange?.(beat);
    }
    if (beatIdx === beats.length - 1) {
      const lastNode = beat.nodes[beat.nodes.length - 1];
      if (lastNode && (!lastNode.choices || lastNode.choices.length === 0)) {
        lastNode.onDone = () => callbacks.onComplete?.();
      }
    }
  });
}

export function flattenRiverbedEpilogueNodes(
  beats: RiverbedEpilogueBeat[],
  callbacks?: RiverbedEpilogueCallbacks,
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

export function getRiverbedEpilogueLoreText(): string {
  const beats = buildRiverbedEpilogueBeats();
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
