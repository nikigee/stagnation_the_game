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
    // STAGE 1: PHONE NOTIFICATION STORM & ENS / EDEN CLUB MEDIA BARRAGE
    // =========================================================================
    {
      id: 'ep4_phone_storm',
      stage: 'ep4_media_barrage',
      hud: {
        kicker: 'PARIS NET-FEED // 8:44 PM',
        title: 'BREAKING NEWS BARRAGE',
        subtitle: 'EDEN CLUB ATTACK // CAROLINA HERRERA CASE // ENS LINK',
        telemetry: 'ALERTS: 14 UNREAD // PARIS METRO GRID: EMERGENCY PUSH',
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
          freq: 'NET-PHONE ALERT',
          text: 'Before the rain even dries from OXXO’s alley, every burner and Net-Phone in the backseat erupts at once—breaking news bulletins, live-streamed clips, and EU Emergency alerts flooding the cabin.',
        },
        {
          speaker: 'ENS NEWS DESK // CHANNEL 4',
          portrait: 'news_anchor',
          mode: 'alert',
          freq: 'LIVE BROADCAST',
          text: '“A massive update to the case regarding the Eden Club Attacks. Authorities now believe a group known only as the ‘ENS’ may have had ties to the brutal attacks last Thursday. What may have seemed like a simple case of homicide could now be considered a political act of terror.”',
        },
        {
          speaker: 'ENS NEWS DESK // CHANNEL 4',
          portrait: 'news_anchor',
          mode: 'alert',
          freq: 'LIVE BROADCAST',
          text: '“In a press conference just half an hour ago Paris Mayor Jean Delanoë described them as a group of fanatical psychics hell bent on the destruction of the European Union.”',
        },
      ],
    },

    // =========================================================================
    // STAGE 2: MAYOR JEAN DELANOE 10 PM CURFEW & TAXI CHECKPOINT ARRIVAL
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
          text: '“Make no mistake what we face is an enemy unlike any other. One that holds all Europe in contempt, deeply unnationalistic and one we cannot tolerate as citizens of this great Union.”',
        },
        {
          speaker: 'MAYOR JEAN DELANOË',
          portrait: 'mayor_delanoe',
          mode: 'alert',
          freq: 'EU PRIORITY FEED',
          text: '“I declare a State of Emergency and call for the Military to take charge of the situation. We’ve talked with the commander of Paris’ Military Garrison and we agree a 10pm curfew is necessary for peace and security. We will also be opening up the National Security Hotline.”',
        },
        {
          speaker: 'MEDIA COMMENTARY // PARIS 24',
          portrait: 'news_anchor',
          mode: 'narration',
          freq: 'SOCIAL CLIP',
          text: '“What this means for the case involving Carolina Herrera and her ties to the Eden Club attack is unknown at this time. What is clear is that this response is divisive. For some, confirmation that psychics pose a danger to our society — to others a conspiracy, a made-up enemy to boost public opinion and voter turnout ahead of elections and to a few; the end of the European Union as we know it.”',
        },
      ],
    },
    {
      id: 'ep4_taxi_checkpoint_drop',
      stage: 'ep4_mayor_broadcast',
      hud: {
        kicker: 'ZHENGDRIVE TAXI // EASTERN PERIMETER',
        title: 'COMBAT ZONE CHECKPOINT',
        subtitle: '8:53 PM // 67 MINUTES UNTIL CURFEW // MITCH ON CODEC 140.85',
        telemetry: 'EU GARRISON BARRICADE AHEAD // TAXI DROP-OFF',
      },
      cue: 'checkpoint_drop',
      sfx: 'codec',
      rainLevel: 0.065,
      nodes: [
        {
          speaker: 'MITCH [CODEC]',
          portrait: 'mitch',
          mode: 'codec',
          freq: '140.85',
          text: '“You see that? Military checkpoints sealing every avenue out of the East Side before 10:00 PM. Even the ZhengDrive cabs refuse to cross the line. Keep your weapons low past the EU barricade—and find a way toward La Pitt.”',
          choices: [
            {
              label: '“Curfew gives us an hour before the streets lock down completely. Let’s move.”',
              badge: 'FOCUS',
              next: [
                {
                  speaker: 'HOUSTON',
                  portrait: 'houston',
                  mode: 'npc',
                  freq: 'TAXI CAB',
                  text: '“Watch the alleys once we clear the floodlights. No EU badges inside the Combat Zone—just nomads, corporate billboards, and whatever else the city swept past the wall.”',
                },
              ],
            },
            {
              label: '“Delanoë’s timing is awfully convenient. Stay sharp on 140.85, Mitch.”',
              badge: 'SKEPTICAL',
              next: [
                {
                  speaker: 'SKYE',
                  portrait: 'skye',
                  mode: 'npc',
                  freq: 'TAXI CAB',
                  text: '“My head’s already buzzing from the emergency broadcast towers. Let’s get inside the zone and find Bituitus before this virus spikes again.”',
                },
              ],
            },
          ],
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
