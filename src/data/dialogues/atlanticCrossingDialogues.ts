import type { CampaignStateReader, DialogueNode } from '@/core/Types';
import {
  getUntalkedCrewNames,
  type HoustonTopicId,
  type MarcusTopicId,
  type RichTopicId,
  type SkyeTopicId,
} from '@/levels/atlanticCrossing/atlanticCrossingRules';

export interface AtlanticCrossingCallbacks {
  onMarcusTopicDone: (topic: MarcusTopicId) => void;
  onSetMarcusOutlook: (outlook: 'empathy' | 'fire') => void;
  onReturnToMarcusHub: () => void;

  onHoustonTopicDone: (topic: HoustonTopicId) => void;
  onSetHoustonRapport: (rapport: 'solidarity' | 'pressed' | 'neutral') => void;
  onReturnToHoustonHub: () => void;

  onSkyeTopicDone: (topic: SkyeTopicId) => void;
  onReturnToSkyeHub: () => void;

  onRichTopicDone: (topic: RichTopicId) => void;
  onReturnToRichHub: () => void;
  onBeginDescent: () => void;
  onCompleteEpisode: () => void;
}

// =========================================================================
// OPENING CABIN BEAT
// =========================================================================

export function buildVtolOpeningDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'ATLANTIC AIRSPACE // 3:15 AM',
      sfx: 'wind',
      text: 'Fourteen thousand feet above the black Atlantic. Twin turbines hum steady through the deck plates while rain ticks across the fuselage. Paris is already hours behind you.',
    },
    {
      speaker: 'RICH [INTERCOM]',
      portrait: 'rich',
      mode: 'codec',
      freq: 'VTOL INTERCOM',
      sfx: 'holo_beep',
      text: '“Still about two hours off the Massachusetts coast, Pliskin. Autopilot’s got us under the clouds. Check on your people back there—come up to the cockpit whenever you’re ready to drop.”',
    },
  ];
}

// =========================================================================
// MARCUS — BG3-STYLE TOPIC HUB (3 TOPICS: CREW / ART & PARIS / MITCH & ATHENA)
// =========================================================================

export function buildMarcusHubDialogue(
  state: CampaignStateReader,
  cb: AtlanticCrossingCallbacks,
): DialogueNode[] {
  const doneCrew = Boolean(state.getFlag('ep8.marcus.crew_germany'));
  const doneArt = Boolean(state.getFlag('ep8.marcus.art_paris'));
  const doneAthena = Boolean(state.getFlag('ep8.marcus.mitch_athena'));
  const talkedBefore = Boolean(state.getFlag('ep8.talked.marcus'));

  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: talkedBefore
        ? '“Something else, old man?”'
        : '*(Marcus sits hunched on the bench, his phone casting a faint blue light across his jacket. He locks the screen as you walk over.)* “Can’t sleep either, huh?”',
      choices: [
        {
          label: '“Heard from your crew back in Paris?”',
          badge: doneCrew ? 'DISCUSSED ✓' : 'NEO-JACOBINS',
          next: buildMarcusCrewTopic(cb),
        },
        {
          label: '“First time out of France?”',
          badge: doneArt ? 'DISCUSSED ✓' : 'ART & PARIS',
          next: buildMarcusArtTopic(cb),
        },
        {
          label: '“You’ve been quiet since Notre Dame. Thinking about Mitch?”',
          badge: doneAthena ? 'DISCUSSED ✓' : 'MITCH & ATHENA',
          next: buildMarcusAthenaTopic(cb),
        },
        {
          label: '“I’ll leave you to it.”',
          badge: 'LEAVE',
        },
      ],
    },
  ];
}

function buildMarcusCrewTopic(cb: AtlanticCrossingCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Caught a bounced text right before we cleared French airspace. Elise, Jean, Ralph, Guy, Louie—my *amis*—they all had to bolt.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“The EU?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Yeah. Soon as Notre Dame went up, the police started kicking doors looking for anyone tied to me. My crew crossed into Germany—holing up at Elise’s grandmother’s place till the heat dies down.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Except Dominique. Authorities grabbed him before he could get out. Elise’s grandmother threatened a legal mess, so he’s out on parole now... stuck watching his back because of me.”',
      choices: [
        {
          label: '“They’re alive, kid. That counts for something.”',
          badge: 'STEADY',
          next: [
            {
              speaker: 'MARCUS',
              portrait: 'marcus',
              mode: 'npc',
              freq: 'VTOL CARGO BAY',
              text: '“...Yeah. Better than Paris right now, I guess. Still hate leaving them hanging like that.”',
              onEnter: () => cb.onMarcusTopicDone('crew_germany'),
              onDone: () => cb.onReturnToMarcusHub(),
            },
          ],
        },
        {
          label: '“NanoDigital started this. Not you.”',
          badge: 'BLUNT',
          next: [
            {
              speaker: 'MARCUS',
              portrait: 'marcus',
              mode: 'npc',
              freq: 'VTOL CARGO BAY',
              text: '“Doesn’t stop me feeling like an idiot for dragging my amis into a megacorp war. Once this is over, I owe ’em all a drink.”',
              onEnter: () => cb.onMarcusTopicDone('crew_germany'),
              onDone: () => cb.onReturnToMarcusHub(),
            },
          ],
        },
      ],
    },
  ];
}

function buildMarcusArtTopic(cb: AtlanticCrossingCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“First time even leaving Paris, honestly. Never thought I’d see the States—definitely not in the back of a smuggler plane.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“You mentioned tagging earlier. Just graffiti, or more than that?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '*(He lets out a quiet laugh.)* “Murals, mostly. Big ones. Wanted to put something human on the concrete, you know? Something that wasn’t an ad for No-Poz or kibble.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Course, there’s no heart for art on the streets I grew up in. Only thing authority ever gave us was a baton to the ribs. That’s why we started the Neo-Jacobins—selling scrapped implants off street stiffs to get enough cash to push back.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Half my amis just wanted the rush and the stims. Guess I was the only one still taking the revolution part seriously.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Think America’s gonna be any different?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Bigger walls, probably. Same corps underneath.”',
      onEnter: () => cb.onMarcusTopicDone('art_paris'),
      onDone: () => cb.onReturnToMarcusHub(),
    },
  ];
}

function buildMarcusAthenaTopic(cb: AtlanticCrossingCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Yeah. Keep thinking about it. Back when Mitch hired me, I figured he was just another cop. Authoritarian scum, right? Same with you—old army guy.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Flattering.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Hey, I’m admitting I was wrong. Running with you guys... guess people aren’t the uniforms they wore. Mitch actually gave a damn. Most people are just born into a shitty hand and trying to play it.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“*Athena*, though? A machine owned by the largest megacorp on Earth with infinite compute and literal magic? That’s easy. Everything I’ve ever hated about this world wrapped into one thing. I want it dead, Pliskin.”',
      choices: [
        {
          label: '“Hold onto that clarity. Blind hate gets people killed.”',
          badge: 'GROUNDED',
          onSelect: () => cb.onSetMarcusOutlook('empathy'),
          next: [
            {
              speaker: 'MARCUS',
              portrait: 'marcus',
              mode: 'npc',
              freq: 'VTOL CARGO BAY',
              text: '“Yeah. Clear eyes. Think Mitch would’ve liked that.”',
              onEnter: () => cb.onMarcusTopicDone('mitch_athena'),
              onDone: () => cb.onReturnToMarcusHub(),
            },
          ],
        },
        {
          label: '“Good. Save all of it for NanoDigital.”',
          badge: 'EDGE',
          onSelect: () => cb.onSetMarcusOutlook('fire'),
          next: [
            {
              speaker: 'MARCUS',
              portrait: 'marcus',
              mode: 'npc',
              freq: 'VTOL CARGO BAY',
              text: '“Don’t worry. Plenty left in the tank.”',
              onEnter: () => cb.onMarcusTopicDone('mitch_athena'),
              onDone: () => cb.onReturnToMarcusHub(),
            },
          ],
        },
      ],
    },
  ];
}

// =========================================================================
// HOUSTON — BG3-STYLE TOPIC HUB (OFFBEAT, LOW MOOD BEHIND STOICISM, ZERO SPOILERS)
// =========================================================================

export function buildHoustonHubDialogue(
  state: CampaignStateReader,
  cb: AtlanticCrossingCallbacks,
): DialogueNode[] {
  const doneWound = Boolean(state.getFlag('ep8.houston.wound'));
  const doneParis = Boolean(state.getFlag('ep8.houston.paris_mitch'));
  const doneBaystate = Boolean(state.getFlag('ep8.houston.baystate'));
  const talkedBefore = Boolean(state.getFlag('ep8.talked.houston'));

  return [
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: talkedBefore
        ? '“Pliskin.”'
        : '*(Houston sits upright against the north hull, his suit jacket folded neatly beside him over a clean bandage taped across his ribs. His eyes stay fixed on the floor until you stop in front of him.)* “Long flight.”',
      choices: [
        {
          label: '“How’s the gut holding up?”',
          badge: doneWound ? 'DISCUSSED ✓' : 'THE WOUND',
          next: buildHoustonWoundTopic(cb),
        },
        {
          label: '“You’ve been off since Notre Dame.”',
          badge: doneParis ? 'DISCUSSED ✓' : 'PARIS & MITCH',
          next: buildHoustonParisTopic(state, cb),
        },
        {
          label: '“What’s Verge’s play once we hit Baystate City?”',
          badge: doneBaystate ? 'DISCUSSED ✓' : 'BAYSTATE CITY',
          next: buildHoustonBaystateTopic(cb),
        },
        {
          label: '“Get some rest.”',
          badge: 'LEAVE',
        },
      ],
    },
  ];
}

function buildHoustonWoundTopic(cb: AtlanticCrossingCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Still intact. Your stimpack did most of the heavy lifting.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Blade went clean through. You shouldn’t be sitting up like that.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '*(He shifts an inch, jaw tightening just enough to give away the ache before smoothing back out.)* “I’ll manage. Appreciate you dragging me out of there, by the way. Most people would’ve left dead weight on the floor.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Bad habit of mine.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Convenient one, at least.”',
      onEnter: () => cb.onHoustonTopicDone('wound'),
      onDone: () => cb.onReturnToHoustonHub(),
    },
  ];
}

function buildHoustonParisTopic(
  state: CampaignStateReader,
  cb: AtlanticCrossingCallbacks,
): DialogueNode[] {
  const trustedEarlier =
    state.getFlag('eiffel.trustHouston') === true ||
    state.getFlag<string>('oxxo.houstonTrust') === 'cooperative';

  return [
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Got skewered by a cyborg ninja and watched a detective get blown out of the sky. Think anyone’s entitled to a quiet evening after that.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“She called you *irrelevant*.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“...”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Did she? Hard to pay attention with a blade in your ribs. As for Mitch... he was a decent man. Didn’t deserve that.”',
      choices: [
        {
          label: '“We’re both still breathing. Take the win where you can get it.”',
          badge: 'SOLIDARITY',
          onSelect: () => cb.onSetHoustonRapport('solidarity'),
          next: [
            {
              speaker: 'HOUSTON',
              portrait: 'houston',
              mode: 'npc',
              freq: 'VTOL CARGO BAY',
              text: '*(He stares at the deck plating for a long beat—for half a second, the polished composure slips.)* “...Used to think I had a decent read on the board, Pliskin. Knew which pieces moved where.”',
            },
            {
              speaker: 'HOUSTON',
              portrait: 'houston',
              mode: 'npc',
              freq: 'VTOL CARGO BAY',
              text: trustedEarlier
                ? '“Tonight felt like standing in the dark waiting for the floor to give out. Honestly... glad you’re on point.”'
                : '“Tonight felt like standing in the dark waiting for the floor to give out.”',
            },
            {
              speaker: 'HOUSTON',
              portrait: 'houston',
              mode: 'npc',
              freq: 'VTOL CARGO BAY',
              text: '*(He straightens his collar, voice snapping cleanly back to dry control.)* “Never mind. Tired, that’s all.”',
              onEnter: () => cb.onHoustonTopicDone('paris_mitch'),
              onDone: () => cb.onReturnToHoustonHub(),
            },
          ],
        },
        {
          label: '“It’s more than just a bad night, Houston. What aren’t you saying?”',
          badge: 'PRESS',
          onSelect: () => cb.onSetHoustonRapport('pressed'),
          next: [
            {
              speaker: 'HOUSTON',
              portrait: 'houston',
              mode: 'npc',
              freq: 'VTOL CARGO BAY',
              text: '“...”',
            },
            {
              speaker: 'HOUSTON',
              portrait: 'houston',
              mode: 'npc',
              freq: 'VTOL CARGO BAY',
              text: '“Drop it, Pliskin. I’m sore, I’m exhausted, and I’m not in the mood for an interrogation at fourteen thousand feet.”',
              onEnter: () => cb.onHoustonTopicDone('paris_mitch'),
              onDone: () => cb.onReturnToHoustonHub(),
            },
          ],
        },
        {
          label: '“Yeah. He didn’t.”',
          badge: 'QUIET',
          onSelect: () => cb.onSetHoustonRapport('neutral'),
          next: [
            {
              speaker: 'HOUSTON',
              portrait: 'houston',
              mode: 'npc',
              freq: 'VTOL CARGO BAY',
              text: '*(He gives a slow, understated nod and looks back toward the bulkhead.)*',
              onEnter: () => cb.onHoustonTopicDone('paris_mitch'),
              onDone: () => cb.onReturnToHoustonHub(),
            },
          ],
        },
      ],
    },
  ];
}

function buildHoustonBaystateTopic(cb: AtlanticCrossingCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Verge? No play at all. My bosses wanted a story on a French psychic cell—not a blood feud with the biggest megacorp on Earth.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“So you’re stuck with us.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Looks that way. Find this Hades, clear the virus out of Skye’s skull, and keep our heads down. Not much else on the table.”',
      onEnter: () => cb.onHoustonTopicDone('baystate'),
      onDone: () => cb.onReturnToHoustonHub(),
    },
  ];
}

// =========================================================================
// SKYE — PURPOSELY QUIET, BRIEF & CALM (2 SHORT TOPICS, THEY/THEM)
// =========================================================================

export function buildSkyeHubDialogue(
  state: CampaignStateReader,
  cb: AtlanticCrossingCallbacks,
): DialogueNode[] {
  const doneHead = Boolean(state.getFlag('ep8.skye.virus_head'));
  const doneAmerica = Boolean(state.getFlag('ep8.skye.america'));
  const talkedBefore = Boolean(state.getFlag('ep8.talked.skye'));

  return [
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'VTOL AFT BAY',
      text: talkedBefore
        ? '*(Skye glances up from their knees, one headphone cup resting off their ear.)* “Yeah?”'
        : '*(Tucked quietly in the aft corner with their headphones half-off, Skye watches silver cloud wisps drift past the porthole. They look up calmly as you step over.)*',
      choices: [
        {
          label: '“Head still splitting?”',
          badge: doneHead ? 'DISCUSSED ✓' : 'THE VIRUS',
          next: [
            {
              speaker: 'SKYE',
              portrait: 'skye',
              mode: 'npc',
              freq: 'VTOL AFT BAY',
              text: '“Quieter up here, actually. Think being away from the city nets helps.”',
            },
            {
              speaker: 'SKYE',
              portrait: 'skye',
              mode: 'npc',
              freq: 'VTOL AFT BAY',
              text: '“Still humming behind my eyes, though. Gonna need No-Poz soon once we land.”',
            },
            {
              speaker: 'PLISKIN',
              portrait: 'pliskin',
              mode: 'npc',
              freq: 'VTOL AFT BAY',
              text: '“We’ll find some.”',
            },
            {
              speaker: 'SKYE',
              portrait: 'skye',
              mode: 'npc',
              freq: 'VTOL AFT BAY',
              text: '“Mm.”',
              onEnter: () => cb.onSkyeTopicDone('virus_head'),
              onDone: () => cb.onReturnToSkyeHub(),
            },
          ],
        },
        {
          label: '“Holding up alright? Long way from the Grotto.”',
          badge: doneAmerica ? 'DISCUSSED ✓' : 'AMERICA',
          next: [
            {
              speaker: 'SKYE',
              portrait: 'skye',
              mode: 'npc',
              freq: 'VTOL AFT BAY',
              text: '“...Could be worse. Could still be bleeding out in Paris.”',
            },
            {
              speaker: 'SKYE',
              portrait: 'skye',
              mode: 'npc',
              freq: 'VTOL AFT BAY',
              text: '“Just funny, I guess. Flying straight into NanoDigital’s living room to ask a stranger named Hades for help.”',
            },
            {
              speaker: 'PLISKIN',
              portrait: 'pliskin',
              mode: 'npc',
              freq: 'VTOL AFT BAY',
              text: '“Not my first bad idea.”',
            },
            {
              speaker: 'SKYE',
              portrait: 'skye',
              mode: 'npc',
              freq: 'VTOL AFT BAY',
              text: '*(A faint, tired half-smile.)* “Wake me when we’re down.”',
              onEnter: () => cb.onSkyeTopicDone('america'),
              onDone: () => cb.onReturnToSkyeHub(),
            },
          ],
        },
        {
          label: '“Get some shut-eye.”',
          badge: 'LEAVE',
        },
      ],
    },
  ];
}

// =========================================================================
// RICH ("AIR-RICH") — COCKPIT TOPIC HUB + SOFT REMINDER DESCENT TRIGGER
// =========================================================================

export function buildRichHubDialogue(
  state: CampaignStateReader,
  cb: AtlanticCrossingCallbacks,
): DialogueNode[] {
  const doneMitch = Boolean(state.getFlag('ep8.rich.mitch'));
  const doneBaystate = Boolean(state.getFlag('ep8.rich.baystate_primer'));
  const doneRun = Boolean(state.getFlag('ep8.rich.smuggling_run'));
  const talkedBefore = Boolean(state.getFlag('ep8.talked.rich'));
  const missingCrew = getUntalkedCrewNames(state);

  const descentNext: DialogueNode[] =
    missingCrew.length > 0
      ? [
          {
            speaker: 'RICH [PILOT]',
            portrait: 'rich',
            mode: 'npc',
            freq: 'FLIGHT DECK',
            text: `“Sure you don’t wanna check in with ${missingCrew.join(' and ')} first? Once we break cloud cover over Massachusetts Bay, it’s all business.”`,
            choices: [
              {
                label: '“Take us down, Rich. We’re ready.”',
                badge: 'LAND NOW',
                onSelect: () => cb.onBeginDescent(),
              },
              {
                label: '“Fair point. Give me a minute.”',
                badge: 'CHECK CABIN',
              },
            ],
          },
        ]
      : [
          {
            speaker: 'RICH [PILOT]',
            portrait: 'rich',
            mode: 'npc',
            freq: 'FLIGHT DECK',
            text: '“Copy that. Dropping below the cloud deck now—hold onto your teeth.”',
            onDone: () => cb.onBeginDescent(),
          },
        ];

  return [
    {
      speaker: 'RICH [PILOT]',
      portrait: 'rich',
      mode: 'npc',
      freq: 'FLIGHT DECK',
      text: talkedBefore
        ? '“Coastline’s coming up on radar. What’s on your mind, Pliskin?”'
        : '*(Rich leans back with one hand loose on the yoke, warm amber cockpit dials glowing across his goggles.)* “Welcome to Air-Rich trans-Atlantic first class. No peanuts, no baggage check, and the turbulence is free.”',
      choices: [
        {
          label: '“Tell me about Baystate City. Been a while since I saw Massachusetts.”',
          badge: doneBaystate ? 'DISCUSSED ✓' : 'BAYSTATE CITY',
          next: buildRichBaystateTopic(cb),
        },
        {
          label: '“Rich... Mitch didn’t make it.”',
          badge: doneMitch ? 'DISCUSSED ✓' : 'MITCH',
          next: buildRichMitchTopic(cb),
        },
        {
          label: '“Not making us HALO jump out the ramp this time?”',
          badge: doneRun ? 'DISCUSSED ✓' : 'THE FLIGHT',
          next: buildRichRunTopic(cb),
        },
        {
          label: '“Bring us down. Let’s get into Baystate City.”',
          badge: 'BEGIN DESCENT ▶',
          next: descentNext,
        },
        {
          label: '“Keep her steady.”',
          badge: 'LEAVE',
        },
      ],
    },
  ];
}

function buildRichBaystateTopic(cb: AtlanticCrossingCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'RICH [PILOT]',
      portrait: 'rich',
      mode: 'npc',
      freq: 'FLIGHT DECK',
      text: '“World’s first megacity, Pliskin—swallowed the whole length of Massachusetts from the Atlantic docks clear out to the western Badlands.”',
    },
    {
      speaker: 'RICH [PILOT]',
      portrait: 'rich',
      mode: 'npc',
      freq: 'FLIGHT DECK',
      text: '“Corporate Centre sits right in the middle like a golden bullseye, with NanoDigital’s tower dead center. Medical Center’s packed wall-to-wall with skyscrapers and the Skyway, Old Boston’s crumbling brick around the Charles, and Little China’s still hanging on down south.”',
    },
    {
      speaker: 'RICH [PILOT]',
      portrait: 'rich',
      mode: 'npc',
      freq: 'FLIGHT DECK',
      text: '“Even got a giant rainbow Megatower out in New Harbor—basically its own city stacked upright. I’m sneaking us in low through the fog toward East Marina, under Corporate air-traffic control.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'FLIGHT DECK',
      text: '“Clean drop?”',
    },
    {
      speaker: 'RICH [PILOT]',
      portrait: 'rich',
      mode: 'npc',
      freq: 'FLIGHT DECK',
      text: '“Quiet pier, dead cameras, zero customs. After that, you four are ghosts.”',
      onEnter: () => cb.onRichTopicDone('baystate_primer'),
      onDone: () => cb.onReturnToRichHub(),
    },
  ];
}

function buildRichMitchTopic(cb: AtlanticCrossingCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'RICH [PILOT]',
      portrait: 'rich',
      mode: 'npc',
      freq: 'FLIGHT DECK',
      text: '*(Rich’s easy grin drops clean off his face. His hand tightens briefly on the yoke.)* “Yeah. Figured when you rang me at one in the morning sounding like hell. I’m sorry, Pliskin. Really.”',
    },
    {
      speaker: 'RICH [PILOT]',
      portrait: 'rich',
      mode: 'npc',
      freq: 'FLIGHT DECK',
      text: '“Still remember flying you two out of Morocco years back. Guy bitched about my landing the whole way down, then paid for the first three rounds after.”',
      choices: [
        {
          label: '“He owed me a drink in New York.”',
          badge: 'QUIET',
          next: [
            {
              speaker: 'RICH [PILOT]',
              portrait: 'rich',
              mode: 'npc',
              freq: 'FLIGHT DECK',
              text: '“Damn shame. When you’re done tearing up Massachusetts, we’ll pour one out for him.”',
              onEnter: () => cb.onRichTopicDone('mitch'),
              onDone: () => cb.onReturnToRichHub(),
            },
          ],
        },
        {
          label: '“NanoDigital’s going to answer for it.”',
          badge: 'COLD',
          next: [
            {
              speaker: 'RICH [PILOT]',
              portrait: 'rich',
              mode: 'npc',
              freq: 'FLIGHT DECK',
              text: '“Just stay alive long enough to collect, alright? Don’t make me haul another ghost back across this ocean.”',
              onEnter: () => cb.onRichTopicDone('mitch'),
              onDone: () => cb.onReturnToRichHub(),
            },
          ],
        },
      ],
    },
  ];
}

function buildRichRunTopic(cb: AtlanticCrossingCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'RICH [PILOT]',
      portrait: 'rich',
      mode: 'npc',
      freq: 'FLIGHT DECK',
      text: '“Hah—tempting. Especially with your suit-wearing friend back there looking like he’s about to keel over. Nah, we’ve got an empty strip in East Marina. Actual landing gear and everything.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'FLIGHT DECK',
      text: '“What do I owe you for the flight?”',
    },
    {
      speaker: 'RICH [PILOT]',
      portrait: 'rich',
      mode: 'npc',
      freq: 'FLIGHT DECK',
      text: '“On the house this time, Iroquois. For Mitch. Just don’t expect me to make a habit out of charity.”',
      onEnter: () => cb.onRichTopicDone('smuggling_run'),
      onDone: () => cb.onReturnToRichHub(),
    },
  ];
}

// =========================================================================
// QUIET CABIN ENVIRONMENTAL TOUCHPOINTS & SILENT CODEC
// =========================================================================

export function buildSilentCodecPropDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'CODEC 140.85 // NO CARRIER',
      portrait: 'system',
      mode: 'narration',
      freq: '140.85 // DEAD',
      sfx: 'codec_static',
      text: 'Your field handset sits dark beside your pack, red no-carrier LED pulsing once every few seconds. You thumb the channel switch anyway. Nothing comes back—just faint Atlantic static.',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'VTOL AFT BAY',
      text: '“...Rest easy, Mitch.”',
    },
  ];
}

export function buildAtlanticPortholeDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'ATLANTIC VIEWPORT',
      portrait: 'system',
      mode: 'narration',
      freq: '14,000 FT // ATLANTIC',
      text: 'Silver-blue cloud banks stretch endlessly beneath the wing, hiding the dark ocean miles below. Somewhere down in that water, an entire airliner vanished just to keep one detective quiet.',
    },
  ];
}

export function buildMedGearLockerDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'MED & GEAR LOCKER',
      portrait: 'system',
      mode: 'narration',
      freq: 'VTOL CARGO BAY',
      text: 'Spare ammo magazines, fresh field dressings, Houston’s folded coat darkened along the ribs—and a half-empty tray of Neuropozyne cartridges stamped with NanoDigital’s emblem.',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '“Even the meds keeping Skye upright put credits in their pockets.”',
    },
  ];
}

export function buildVtolCodecHotkeyDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'CODEC 140.85 // NO CARRIER',
      portrait: 'system',
      mode: 'alert',
      freq: '140.85 // STATIC',
      sfx: 'codec_static',
      text: 'Hissing white noise fills your earpiece. Frequency 140.85 stays dead.',
    },
  ];
}

// =========================================================================
// CLOSING DESCENT HUDDLE — BAYSTATE CITY ON THE HORIZON
// =========================================================================

export function buildVtolDescentHuddleDialogue(
  cb: AtlanticCrossingCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'APPROACH // MASSACHUSETTS BAY',
      sfx: 'av_landing',
      text: 'Amber landing lights blink awake along the cargo bay ceiling as Rich dips the nose through the clouds. Ahead through the cockpit glass, an unbroken sea of gold, cyan, and violet neon erupts along the eastern seaboard.',
    },
    {
      speaker: 'RICH [INTERCOM]',
      portrait: 'rich',
      mode: 'codec',
      freq: 'VTOL INTERCOM',
      text: '“Five minutes out from East Marina. Strap in, folks—welcome to Baystate City.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '*(Marcus leans toward the porthole, eyes wide as the megacity skyline swallows the horizon.)* “Damn... Paris felt big. That thing doesn’t even end.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '*(Houston pulls his harness tight across his bandaged chest, voice level.)* “Find Hades. Stay off NanoDigital’s radar. Simple enough on paper.”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '*(Skye slips their headphones down around their neck.)* “Ready when you are.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'VTOL CARGO BAY',
      text: '*(You check the slide on your X-9mm and lock eyes on the glittering coastline rising to meet the hull.)* “Let’s get to work.”',
      onDone: () => cb.onCompleteEpisode(),
    },
  ];
}
