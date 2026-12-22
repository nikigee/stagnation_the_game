import type { DialogueNode, MusicMode, SfxName } from '@/core/Types';

export type MitchDiscoveryStageId =
  | 'mitch_dgsi_mystery'
  | 'mitch_maria_confession'
  | 'ep3_title_outro';

export const MITCH_DISCOVERY_STAGES: readonly MitchDiscoveryStageId[] = [
  'mitch_dgsi_mystery',
  'mitch_maria_confession',
  'ep3_title_outro',
] as const;

export interface MitchDiscoveryBeat {
  id: string;
  stage: MitchDiscoveryStageId;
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

export interface MitchDiscoveryCallbacks {
  onStageChange?: (beat: MitchDiscoveryBeat) => void;
  onGrantTransfer?: () => void;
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

export function buildMitchDiscoveryBeats(
  callbacks?: MitchDiscoveryCallbacks,
): MitchDiscoveryBeat[] {
  const beats: MitchDiscoveryBeat[] = [
    // =========================================================================
    // BEAT 1: RAIN-DRENCHED OXXO BACK ALLEY — MITCH'S DGSI MYSTERY
    // =========================================================================
    {
      id: 'mitch_dgsi_mystery',
      stage: 'mitch_dgsi_mystery',
      hud: {
        kicker: 'OXXO BACK ALLEY // 8:38 PM',
        title: 'MITCH’S DISCOVERY',
        subtitle: 'DGSI CONTACTS // ENS ANOMALY // UNCHECKED GROWTH',
        telemetry: 'RAIN: HEAVY // CHANNEL: ENCRYPTED // PARIS 2083',
      },
      cue: 'dgsi_mystery',
      rainLevel: 0.055,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'mitch',
          mode: 'narration',
          freq: 'BACK ALLEY // OXXO',
          text: 'After dealing with the ENS at OXXO, Mitch pulls Pliskin and the Renegades into the rain-drenched, neon-pink back alley behind the store—away from storefront cams and passing patrols.',
        },
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'npc',
          freq: 'DGSI INTEL',
          text: '"According to the few friends I still have at the DGSI, the ENS isn’t just some street gang. In a short period of time, they’ve become the largest criminal and terrorist organisation in all of France."',
        },
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'npc',
          freq: 'DGSI INTEL',
          text: '"Give me the resources the Military here has, I could take out the ENS within the week—there’s no way they could get this big without some sort of response. It’s as if someone’s protecting them, but why?"',
        },
      ],
    },

    // =========================================================================
    // BEAT 2: SUBWAY MEMORY — MARIA, UNBORN SON, ATHENA & PLISKIN'S OATH
    // =========================================================================
    {
      id: 'mitch_maria_confession',
      stage: 'mitch_maria_confession',
      hud: {
        kicker: 'CONFESSION // NYPD ARCHIVE',
        title: 'MARIA & PROJECT: ATHENA',
        subtitle: 'ONCOMING TRAIN // UNBORN SON // DAMIAN PARALLEL',
        telemetry: 'OFFICIAL RULING: SUICIDE [CONTESTED] // LEAD: ATHENA AI',
      },
      cue: 'maria',
      musicMode: 'mitch_confession',
      rainLevel: 0.06,
      nodes: [
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'npc',
          freq: 'CONFESSION',
          text: '"Never thought this job would be quick and simple, but man. Terrorists? Superweapon? Conspiracy? Crazy shit… Look, it’s time I came clean. You can probably tell I know a little more than I let on."',
        },
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'npc',
          freq: 'MARIA // NYPD',
          text: '"Truth is, my wife, Maria? She’s dead. Fell in front of an oncoming train carrying my unborn son—my own colleagues ruled it suicide. I called it murder, but I never found anything. She had this job she was on, all secretive about it."',
        },
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'npc',
          freq: 'PROJECT: ATHENA',
          text: '"When Damian, this programmer, died in a similar way and then popped up in Europe, I thought maybe—who knows, maybe I’d find my wife, or at least the bastards who killed her. You know, Project Athena… if Maria was involved, it’s probably some kind of super AI, considering her whole thing was researching that kind of thing. I don’t know what the ENS has to do with it, but it’s not the kind of question we can just leave unanswered."',
        },
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'npc',
          freq: 'THE OATH',
          text: '"Well, we already found Damian—and technically that was the job. But that doesn’t solve the case. Why’d they kill him? What’s the ENS got to do with it? Now this Athena thing? This world needs some justice right now, and if they killed her, then I’m willing to do anything to see them pay. Just promise me one thing. No mercy for the wicked. No compromise."',
          choices: [
            {
              label: '"No mercy for the wicked. No compromise. We see this through, Mitch."',
              badge: 'OATH',
              next: [
                {
                  speaker: 'PLISKIN',
                  portrait: 'pliskin',
                  mode: 'npc',
                  freq: 'THE OATH',
                  text: '"You have my word, Mitch. No mercy for the wicked. No compromise. Whoever’s hiding behind ENS and Athena, we’re tearing them out by the roots."',
                },
              ],
            },
            {
              label: '"I dropped into Paris for a brother-in-arms. Point me at La Pitt."',
              badge: 'LOYAL',
              next: [
                {
                  speaker: 'PLISKIN',
                  portrait: 'pliskin',
                  mode: 'npc',
                  freq: 'THE OATH',
                  text: '"We didn’t come this far to stop at a half-answer. No mercy, no compromise—let’s take the fight straight to Bituitus."',
                },
              ],
            },
          ],
        },
      ],
    },

    // =========================================================================
    // BEAT 3: LIVE EUROCREDIT WIRE TRANSFER (+€2,000)
    // =========================================================================
    {
      id: 'mitch_eurocredit_transfer',
      stage: 'mitch_maria_confession',
      hud: {
        kicker: 'WIRE TRANSFER // HALF PAYMENT',
        title: '+€2,000 EUROCREDITS',
        subtitle: 'MITCH → PLISKIN // RETAINER SETTLEMENT',
        telemetry: 'TRANSFER CONFIRMED: +€2,000 // CODEX UNLOCK: MARIA',
      },
      cue: 'transfer',
      sfx: 'cash_transfer',
      rainLevel: 0.055,
      nodes: [
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'codec',
          freq: 'EUROCREDIT WIRE',
          text: '"Speaking of pay, I’ll transfer half now. That’s €2,000 Credits. It’s only fair after what you’ve done so far. I don’t know what we’re stumbling on, but it’s big."',
        },
      ],
    },

    // =========================================================================
    // BEAT 4: KOJIMA-STYLE EPISODE 03 CLOSING CARD
    // =========================================================================
    {
      id: 'ep3_title_outro',
      stage: 'ep3_title_outro',
      hud: {
        kicker: 'ACT I // EPISODE 03 COMPLETE',
        title: 'OXXO & MITCH’S DISCOVERY',
        subtitle: 'NEXT LEAD: LA PITT — EAST SIDE COMBAT ZONE (8:53 PM)',
        telemetry: 'CASE FILE UPDATED // PROCEED TO EPISODE DEBRIEF',
      },
      cue: 'title_card',
      sfx: 'codec',
      rainLevel: 0.065,
      nodes: [
        {
          speaker: 'ACT I // EPISODE 03 COMPLETE',
          portrait: 'system',
          mode: 'narration',
          freq: 'PARIS, 2083 — 8:42 PM',
          text: 'OXXO & MITCH’S DISCOVERY — Next Lead: La Pitt — East Side Combat Zone (8:53 PM).',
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
  beats: MitchDiscoveryBeat[],
  callbacks: MitchDiscoveryCallbacks,
): void {
  beats.forEach((beat, beatIdx) => {
    const firstNode = beat.nodes[0];
    if (firstNode) {
      firstNode.onEnter = () => {
        callbacks.onStageChange?.(beat);
        if (beat.id === 'mitch_eurocredit_transfer') {
          callbacks.onGrantTransfer?.();
        }
      };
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

export function flattenMitchDiscoveryNodes(
  beats: MitchDiscoveryBeat[],
  callbacks?: MitchDiscoveryCallbacks,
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

export function getMitchDiscoveryLoreText(): string {
  const beats = buildMitchDiscoveryBeats();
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
