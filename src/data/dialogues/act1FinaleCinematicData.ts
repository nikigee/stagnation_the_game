import type { CampaignStateReader, DialogueNode, MusicMode, SfxName } from '@/core/Types';

export type Act1FinaleStageId =
  | 'ep7_paris_aftermath'
  | 'ep7_hades_contact'
  | 'ep7_act1_end_card';

export const ACT1_FINALE_STAGES: readonly Act1FinaleStageId[] = [
  'ep7_paris_aftermath',
  'ep7_hades_contact',
  'ep7_act1_end_card',
] as const;

export interface Act1FinaleBeat {
  id: string;
  stage: Act1FinaleStageId;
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

export interface Act1FinaleCallbacks {
  onStageChange?: (beat: Act1FinaleBeat) => void;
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
 * Episode 7 / Act I Finale Epilogue Cinematic — incorporates examples/episode7_hades_ending.md!
 *   Stage 1: Rainy Paris Docks Aftermath — Notre Dame burning across the Seine, ForeignLegion AVs
 *            claiming credit, grief over Mitch, and Skye's virus chat window pinging online.
 *   Stage 2: Encrypted transmission from HADES (strictly using shadowy 'hades_anon' portrait —
 *            NEVER unmasked 'hades' in Act I!), NanoDigital's looming manhunt, and Pliskin
 *            turning to Air-Rich to cross the Atlantic to Baystate City.
 *   Stage 3: END OF ACT I — PARIS // NEXT: ACT II — BAYSTATE CITY
 */
export function buildAct1FinaleBeats(
  _state?: CampaignStateReader,
  callbacks?: Act1FinaleCallbacks,
): Act1FinaleBeat[] {
  const beats: Act1FinaleBeat[] = [
    // =========================================================================
    // STAGE 1: RAINY PARIS DOCKS AFTERMATH — BURNING NOTRE DAME & DEAD STATIC
    // =========================================================================
    {
      id: 'ep7_paris_aftermath_beat',
      stage: 'ep7_paris_aftermath',
      hud: {
        kicker: 'SEINE RIVERBANK // 12:38 AM',
        title: 'ASHES OF NOTRE DAME',
        subtitle: 'PARIS UNDER LOCKDOWN // FREQUENCY 140.85 — NO CARRIER',
        telemetry: 'MITCH FLIGHT: LOST OVER ATLANTIC // FOREIGNLEGION AVS: ON STATION',
      },
      cue: 'paris_aftermath',
      sfx: 'codec_static',
      musicMode: 'mitch_confession',
      rainLevel: 0.09,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'system',
          mode: 'narration',
          freq: 'SEINE RIVERBANK',
          text: 'You watch as Notre Dame burns across the river. Already you can see the ForeignLegion AVs swooping in and dropping off soldiers, even as the threat was defeated.',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“As promised, they're already claiming credit for stopping the ENS...”",
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: '“Corpos… why did we have to work with them?”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“Without their leader, is that the end of the ENS? The EU is probably going to mobilise everything they have against whatever remains. My guess is they'll be driven out of Paris by the morning.”",
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: '“Who knows. Who cares. None of that matters anymore.”',
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“...I'm sorry for your loss, man. That's awful.”",
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: '...',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“I can't believe it. Did they take down a plane just to silence him...? What the hell is going on? Damn it! None of this makes any sense.”",
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: '“Verc mentioned that Athena lets them basically control anything... maybe they used that on the plane...”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: '“So what now? Is that it? No Athena. Guessing the cyborg woman has it now.”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: '“No Mitch...”',
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: '“Did we just lose?”',
        },
        {
          speaker: 'SKYE',
          portrait: 'skye',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          sfx: 'virus_surge',
          text: "“...I'm getting a ping...” They wince in pain, clutching their skull.",
        },
      ],
    },

    // =========================================================================
    // STAGE 2: HADES COMES ONLINE THROUGH SKYE'S VIRUS CHAT WINDOW (hades_anon!)
    // =========================================================================
    {
      id: 'ep7_hades_contact_beat',
      stage: 'ep7_hades_contact',
      hud: {
        kicker: 'NEURAL CHAT OVERRIDE // STATUS: ONLINE',
        title: 'INCOMING TRANSMISSION: HADES',
        subtitle: 'DAMIAN’S VIRUS EMBEDDED CHAT // ORIGIN: BAYSTATE CITY',
        telemetry: 'HANDLE: HADES [ONLINE] // NANODIGITAL MANHUNT: ACTIVE // DEST: BAYSTATE CITY',
      },
      cue: 'hades_contact',
      sfx: 'cyber_upload',
      musicMode: 'cinematic',
      rainLevel: 0.05,
      nodes: [
        {
          speaker: 'HADES [ENCRYPTED]',
          portrait: 'hades_anon',
          mode: 'codec',
          freq: 'HADES // ONLINE',
          sfx: 'codec',
          text: "“That's not an option.”",
        },
        {
          speaker: 'NARRATOR',
          portrait: 'system',
          mode: 'alert',
          freq: 'VIRUS CHAT WINDOW',
          sfx: 'holo_beep',
          text: "The chat window embedded in the virus inside of Skye's mind. Hades is online.",
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“Who the hell are you...? How'd you get into our comms?”",
        },
        {
          speaker: 'HADES [ENCRYPTED]',
          portrait: 'hades_anon',
          mode: 'codec',
          freq: 'HADES // ONLINE',
          text: "“I'm a netrunner, Pliskin. And I can get you out of this. Get you *all* out of this.”",
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“I'm sick of everyone knowing my damn name.”",
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: '“You were the one working with Damian.”',
        },
        {
          speaker: 'HADES [ENCRYPTED]',
          portrait: 'hades_anon',
          mode: 'codec',
          freq: 'HADES // ONLINE',
          text: "“Doesn't matter now. He's dead.”",
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“You don't seem very upset.”",
        },
        {
          speaker: 'HADES [ENCRYPTED]',
          portrait: 'hades_anon',
          mode: 'codec',
          freq: 'HADES // ONLINE',
          text: "“Nope. I am annoyed, though. Without him, that virus can never be finished. And in its unstable state, it'll burn your friend's mind unless we find a way to deploy it.”",
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“We?”",
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: '“Get us out of what?”',
        },
        {
          speaker: 'HADES [ENCRYPTED]',
          portrait: 'hades_anon',
          mode: 'codec',
          freq: 'HADES // ONLINE',
          text: "“The superweapon? The cyborg ninja? The ones pulling the strings here? It’s NanoDigital. Always has been. They're behind everything.”",
        },
        {
          speaker: 'HADES [ENCRYPTED]',
          portrait: 'hades_anon',
          mode: 'codec',
          freq: 'HADES // ONLINE',
          text: '“PROJECT: Athena is their project. You stumbled into this, and now you’re screwed because they’ll never stop hunting you. You simply know too much. Now, you have two choices: You either fight and burn alive or you run and never existed at all.”',
        },
        {
          speaker: 'HADES [ENCRYPTED]',
          portrait: 'hades_anon',
          mode: 'codec',
          freq: 'HADES // ONLINE',
          text: '“Question is, renegade. What are you willing to do to stay alive?”',
        },
        {
          speaker: 'HADES [ENCRYPTED]',
          portrait: 'hades_anon',
          mode: 'codec',
          freq: 'HADES // ONLINE',
          text: "“You want a normal life back? I'm your only option.”",
        },
        {
          speaker: 'HADES [ENCRYPTED]',
          portrait: 'hades_anon',
          mode: 'codec',
          freq: 'HADES // ONLINE',
          text: '“Come to Baystate City. You manage to find me? We have business. You don’t? Well. Then you weren’t worth contacting anyway.”',
        },
        {
          speaker: 'NARRATOR',
          portrait: 'system',
          mode: 'narration',
          freq: 'HADES // OFFLINE',
          sfx: 'codec_static',
          text: 'Before anybody can reply, she disconnects, leaving the group hanging.',
        },
        {
          speaker: 'NARRATOR',
          portrait: 'system',
          mode: 'narration',
          freq: 'PARIS // 12:44 AM',
          text: 'Silence settles over the wet stone embankment—heavier than the storm clouds overhead. NanoDigital is not some street gang. They invented the nanomachines coursing through most of the world’s bloodstreams; the ones flowing through your blood. Minutes ago, they shot a transatlantic airliner out of the sky to silence your friend. And now to cover up their illegal Super AI, they want you dead. Being hunted by the largest megacorporation on Earth means there is no hiding spot left. Anywhere.',
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: '“So what do we do?”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“Guess we're going to America. We don't have a choice in the matter.”",
        },
        {
          speaker: 'SKYE',
          portrait: 'skye',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“But that's where NanoDigital's HQ is located... we're going to the home of the people hunting us?”",
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“I don't trust this 'Hades'. Athena... Hades... funny, isn't it?”",
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“Well, I don't trust you, yet I gotta stay with you. Isn't that also funny?”",
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“I'm in the same position as you, kid. Verge is small compared to NanoDigital. I'm just as screwed as you are.”",
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: "“We don't have time to argue with each other. Or mourn. Like it or not, we're all in the same boat now. And this netrunner is our only lead going forward.”",
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'SEINE RIVERBANK',
          text: '“Lucky for us, I know a guy who can get us across the Atlantic, no questions asked.”',
        },
      ],
    },

    // =========================================================================
    // STAGE 3: END OF ACT I — PARIS // NEXT: ACT II — BAYSTATE CITY
    // =========================================================================
    {
      id: 'ep7_act1_end_card_beat',
      stage: 'ep7_act1_end_card',
      hud: {
        kicker: 'END OF ACT I — PARIS',
        title: 'CYBERPUNK: STAGNATION',
        subtitle: 'NEXT: ACT II — BAYSTATE CITY',
        telemetry: 'ACT I COMPLETE // EPISODES 01 – 07 CLEARED // TO BE CONTINUED',
      },
      cue: 'act1_end_card',
      sfx: 'codec',
      musicMode: 'victory',
      rainLevel: 0.03,
      nodes: [
        {
          speaker: 'END OF ACT I — PARIS',
          portrait: 'system',
          mode: 'narration',
          freq: 'ACT I COMPLETE',
          text: 'Behind them, Notre Dame smolders beneath the stagnant Parisian rain. Ahead lies the Atlantic, Air-Rich’s twin engines, a shadow netrunner named Hades, and the neon sprawl of Baystate City—where the true architects of PROJECT: Athena await.',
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
  beats: Act1FinaleBeat[],
  callbacks: Act1FinaleCallbacks,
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

export function flattenAct1FinaleNodes(
  beats: Act1FinaleBeat[],
  callbacks?: Act1FinaleCallbacks,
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

export function getAct1FinaleLoreText(state?: CampaignStateReader): string {
  const beats = buildAct1FinaleBeats(state);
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
