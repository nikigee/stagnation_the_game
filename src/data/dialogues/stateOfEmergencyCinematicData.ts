import type { DialogueNode, MusicMode, SfxName } from '@/core/Types';

export type StateOfEmergencyStageId =
  | 'ep4_media_barrage'
  | 'ep4_mayor_broadcast'
  | 'ep4_title_card';

export const STATE_OF_EMERGENCY_STAGES: readonly StateOfEmergencyStageId[] = [
  'ep4_media_barrage',
  'ep4_mayor_broadcast',
  'ep4_title_card',
] as const;

export interface StateOfEmergencyBeat {
  id: string;
  stage: StateOfEmergencyStageId;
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

export interface StateOfEmergencyCallbacks {
  onStageChange?: (beat: StateOfEmergencyBeat) => void;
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

export function buildStateOfEmergencyBeats(
  callbacks?: StateOfEmergencyCallbacks,
): StateOfEmergencyBeat[] {
  const beats: StateOfEmergencyBeat[] = [
    // =========================================================================
    // STAGE 1: TAXI CABIN TV — BREAKING NEWS ON THE ENS & EDEN CLUB ATTACKS
    // =========================================================================
    {
      id: 'ep4_phone_storm',
      stage: 'ep4_media_barrage',
      hud: {
        kicker: 'ZHENGDRIVE TAXI // CABIN TV // 8:44 PM',
        title: 'BREAKING NEWS',
        subtitle: 'EDEN CLUB ATTACKS // JOY DE BOLLE CASE // ENS LINK',
        telemetry: 'LIVE CABIN FEED // PARIS METRO GRID: EMERGENCY PUSH',
      },
      cue: 'media_barrage',
      sfx: 'news_alert',
      musicMode: 'cinematic',
      rainLevel: 0.055,
      nodes: [
        {
          speaker: 'NARRATOR',
          portrait: 'system',
          mode: 'narration',
          freq: 'TAXI CABIN TV',
          text: 'The TV playing in the cabin of the taxi catches your eye. Breaking News. Involving the ENS.',
        },
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“Wait, what’s that? The ENS on the news now?”',
        },
        {
          speaker: 'NEWS ANCHOR',
          portrait: 'news_anchor',
          mode: 'alert',
          freq: 'LIVE BROADCAST',
          text: '“A massive update to the case regarding the Eden Club Attacks. Authorities now believe a group known only as the ‘ENS’ may have had ties to the brutal attacks last Thursday. What may have seemed like a simple case of homicide could now be considered a political act of terror.”',
        },
        {
          speaker: 'NEWS ANCHOR',
          portrait: 'news_anchor',
          mode: 'alert',
          freq: 'LIVE BROADCAST',
          text: '“In a press conference just half an hour ago, Paris Mayor Jean Delanoë described them as a group of fanatical psychics hell-bent on the destruction of the European Union.”',
        },
      ],
    },

    // =========================================================================
    // STAGE 2A: MAYOR JEAN DELANOË'S 10 PM CURFEW & STATE OF EMERGENCY ADDRESS
    // =========================================================================
    {
      id: 'ep4_mayor_speech',
      stage: 'ep4_mayor_broadcast',
      hud: {
        kicker: 'HÔTEL DE VILLE // EMERGENCY ADDRESS',
        title: 'STATE OF EMERGENCY',
        subtitle: 'MAYOR JEAN DELANOË // 10:00 PM CURFEW // EU MILITARY GARRISON',
        telemetry: 'DIRECTIVE: 10 PM CURFEW // NATIONAL SECURITY HOTLINE: ACTIVE',
      },
      cue: 'mayor_podium',
      sfx: 'alarm',
      rainLevel: 0.06,
      nodes: [
        {
          speaker: 'MAYOR JEAN DELANOË',
          portrait: 'mayor_delanoe',
          mode: 'alert',
          freq: 'EU PRIORITY FEED',
          text: '“Make no mistake: what we face is an enemy unlike any other. One that holds all Europe in contempt, deeply unnationalistic and one we cannot tolerate as citizens of this great Union.”',
        },
        {
          speaker: 'MAYOR JEAN DELANOË',
          portrait: 'mayor_delanoe',
          mode: 'alert',
          freq: 'EU PRIORITY FEED',
          text: '“I declare a State of Emergency and call for the Military to take charge of the situation. We’ve talked with the commander of Paris’ Military Garrison, and we agree a 10 pm curfew is necessary for peace and security. We will also be opening up the National Security Hotline.”',
        },
        {
          speaker: 'NEWS ANCHOR',
          portrait: 'news_anchor',
          mode: 'narration',
          freq: 'LIVE BROADCAST',
          text: '“What this means for the case involving Joy de Bolle and her ties to the Eden Club attack is unknown at this time. What is clear is that this response is divisive. For some, confirmation that psychics pose a danger to our society – to others, a conspiracy, a made-up enemy to boost public opinion and voter turnout ahead of elections and to a few; the end of the European Union as we know it.”',
        },
      ],
    },

    // =========================================================================
    // STAGE 2B: TAXI CABIN CONVERSATION — EDEN CLUB TRUTH & COINCIDENCES
    // =========================================================================
    {
      id: 'ep4_taxi_checkpoint_drop',
      stage: 'ep4_mayor_broadcast',
      hud: {
        kicker: 'ZHENGDRIVE TAXI // EASTERN PERIMETER',
        title: 'COMBAT ZONE APPROACH',
        subtitle: '8:53 PM // 67 MINUTES UNTIL CURFEW // EN ROUTE TO CHECKPOINT',
        telemetry: 'EU GARRISON BARRICADE AHEAD // CABIN AUDIO',
      },
      cue: 'checkpoint_drop',
      rainLevel: 0.065,
      nodes: [
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“Eden Club attacks...”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“Eden Club attacks?”',
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“What? You don’t know?”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“I’m new here.”',
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“Tourist...”',
        },
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“It was a nightclub that got bombed, the way I hear it. By a psychic. Some EU politician got caught in the crossfire, which spooked the government.”',
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“The politician and his killer are all the media talks about... not the other victims.”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“They’re wrong.”',
        },
        {
          speaker: 'NARRATOR',
          portrait: 'system',
          mode: 'narration',
          freq: 'TAXI CAB',
          text: 'You and the others turn toward him.',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“There was no bombing.”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“No bombing?”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“I was there. The way the media frames it isn’t how it played out. And the ENS definitely wasn’t behind it.”',
        },
        {
          speaker: 'SKYE',
          portrait: 'skye',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“I was there too, actually. I happened to be performing that night. I thought I saw you there...”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“…”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“So what did happen there?”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“I don’t want to talk about it.”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“Hm.”',
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“Joy de Bolle. She’s just a scapegoat. An excuse to go after the psychics. That’s what I believe.”',
        },
        {
          speaker: 'SKYE',
          portrait: 'skye',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“I’m inclined to agree.”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“...”',
        },
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“ENS. 10 PM Curfew. Funny, I was musing about how the EU wasn’t taking them seriously—now they’re declaring a State of Emergency about ’em. I really should learn to bite my tongue sometimes. It’s a remarkable coincidence, isn’t it? Right as we’re investigating them.”',
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“Guess the Government is taking them seriously now...”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“I didn’t know detectives believe in coincidence.”',
        },
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“They don’t.”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'TAXI CAB',
          text: '“Let’s just focus on stopping the ENS. And if we can help it, let’s stay out of the government’s way.”',
        },
      ],
    },

    // =========================================================================
    // STAGE 3: KOJIMA-STYLE EPISODE 04 TITLE CARD
    // =========================================================================
    {
      id: 'ep4_title_card',
      stage: 'ep4_title_card',
      hud: {
        kicker: 'ACT I // EPISODE 04',
        title: 'STATE OF EMERGENCY',
        subtitle: 'EASTERN COMBAT ZONE — PARIS, 2083 // TUESDAY, 8:53 PM',
        telemetry: 'CHECKPOINT REACHED // ENTERING EASTERN COMBAT ZONE',
      },
      cue: 'title_card',
      sfx: 'codec',
      rainLevel: 0.065,
      nodes: [
        {
          speaker: 'ACT I // EPISODE 04',
          portrait: 'system',
          mode: 'narration',
          freq: 'PARIS, 2083 — 8:53 PM',
          text: 'STATE OF EMERGENCY — Eastern Combat Zone, Tuesday 8:53 PM. Beyond the EU military checkpoint lies a neon-drenched wasteland of automated kiosks, silent alleys, and the path toward La Pitt.',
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
  beats: StateOfEmergencyBeat[],
  callbacks: StateOfEmergencyCallbacks,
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

export function flattenStateOfEmergencyNodes(
  beats: StateOfEmergencyBeat[],
  callbacks?: StateOfEmergencyCallbacks,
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

export function getStateOfEmergencyLoreText(): string {
  const beats = buildStateOfEmergencyBeats();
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
