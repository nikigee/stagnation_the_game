import type { CampaignStateReader, DialogueNode, LevelPhase } from '@/core/Types';
import { canEnterHammerheadSquare } from '@/levels/combatZone/combatZoneRules';

export interface CombatZoneDialogueCallbacks {
  onLogStateOfEmergency: () => void;
  onHelpVagrants: (method: 'credits' | 'stim') => void;
  onUnlockGarageDoor: () => void;
  onStartExteriorNomadFight: () => void;
  onInspectNomadVisas: () => void;
  onPullJadeBlocker: () => void;
  onFinalizeTraumaBreach: () => void;
  onStartC208Disarm: (approach: 'call_out' | 'draw_weapon' | 'step_closer') => void;
  onContinueAfterC208Pause: () => void;
  onCompleteChapter: () => void;
}

export function buildArrivalBanterDialogue(state: CampaignStateReader): DialogueNode[] {
  const trust = state.getFlag<string>('oxxo.houstonTrust', 'cautious');
  let houstonLine =
    '“Keep your weapons slung while we clear the EU floodlights. Past those concrete barriers, city patrols stop answering calls.”';

  if (trust === 'cooperative') {
    houstonLine =
      '“Verge recon shows the curfew perimeter hardening fast, Pliskin. Stay tight with me—we track Bituitus’s La Pitt trail through this sector before 10:00 PM.”';
  } else if (trust === 'suspicious') {
    houstonLine =
      '“I’m still walking point with you until we hit La Pitt, soldier. Just don’t blame Verge if the EU Garrison locks the gates behind us.”';
  }

  return [
    {
      speaker: 'PARIS, 2083 // TUESDAY, 8:53 PM',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'EU CHECKPOINT',
      text: 'The ZhengDrive taxi brakes hard beside concrete barricades and armored EU APCs. Beyond the checkpoint’s harsh floodlights, the Eastern Combat Zone stretches into wet neon silence—more like a deserted warzone than a Paris avenue.',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'CHECKPOINT',
      text: '“Eight-fifty-three. Sixty-seven minutes till Delanoë’s 10 PM curfew slams shut. Even the cabbie wouldn’t roll ten meters past these sandbags.”',
    },
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'npc',
      freq: 'CHECKPOINT',
      text: houstonLine,
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'CHECKPOINT',
      text: '“...Quiet out here. Too quiet. Let’s move down the avenue and keep our eyes on the rooftops.”',
    },
  ];
}

export function buildCurfewTerminalDialogue(
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'EU GARRISON // CURFEW TERMINAL',
      portrait: 'mayor_delanoe',
      mode: 'alert',
      freq: 'PUBLIC NOTICE',
      text: 'EMERGENCY DECREE — MAYOR JEAN DELANOË: "A Metropolitan State of Emergency is in effect under EU Military Garrison command. Mandatory 10:00 PM curfew enforced across all districts. Report suspected ENS psychic operatives to the National Security Hotline."',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'DOSSIER SYNC',
      text: 'You download the emergency bulletin’s ENS-link summary and curfew coordinates into your dossier. Sixty-seven minutes until the garrison seals every gate.',
      onDone: () => cb.onLogStateOfEmergency(),
    },
  ];
}

export function buildBillboardDialogue(which: 'fl' | 'tt'): DialogueNode[] {
  if (which === 'fl') {
    return [
      {
        speaker: 'ELECTRONIC BILLBOARD // FOREIGNLEGION',
        portrait: 'system',
        mode: 'narration',
        freq: 'STREET AD',
        text: 'A towering holographic ForeignLegion recruitment screen flickers through the drizzle—glossy armored contractors grinning above burning ruins. Because of course ForeignLegion buys ad space inside a war-torn Combat Zone.',
      },
    ];
  }
  return [
    {
      speaker: 'ELECTRONIC BILLBOARD // TRAUMA TEAM',
      portrait: 'trauma_team',
      mode: 'narration',
      freq: 'STREET AD',
      text: 'Cyan-and-crimson holo lettering pulses against the wet asphalt: "DON’T LEAVE IT TO CHANCE. TRAUMA TEAM." Platinum coverage—armed medevac extraction in seconds, provided your check never bounces.',
    },
  ];
}

export function buildVagrantsDialogue(
  state: CampaignStateReader,
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  if (state.getFlag('combatZone.vagrantsHelped')) {
    return [
      {
        speaker: 'COMBAT ZONE VAGRANT',
        portrait: 'system',
        mode: 'npc',
        freq: 'ALCOVE',
        text: '“Stay off the main block if you hear shouting from that old hotel up north... Shelter Paris East. Scavengers in mismatched chrome moved in tonight.”',
      },
    ];
  }

  return [
    {
      speaker: 'HUDDLED VAGRANTS',
      portrait: 'system',
      mode: 'npc',
      freq: 'ALCOVE',
      text: 'Three soaked, shivering citizens crouch beneath a broken awning—dumped out here by city sweepers because the Combat Zone is the only place left in Paris where people are allowed to be homeless. One looks up weakly as you approach.',
      choices: [
        {
          label: 'Slip them €50 Eurocredits for dry shelter and clean rations',
          badge: '€50',
          condition: (s) => s.getCredits() >= 50,
          onSelect: () => cb.onHelpVagrants('credits'),
          next: [
            {
              speaker: 'COMBAT ZONE VAGRANT',
              portrait: 'system',
              mode: 'npc',
              freq: 'ALCOVE',
              text: '“Merci... god, merci. Listen—don’t walk blind past the hotel up north. Shelter Paris East, 117 Rue de Bagnolet. Outlands nomads hauled someone kicking and screaming through the doors an hour ago. There’s a garage door on the left side by the parking lot.”',
            },
          ],
        },
        {
          label: 'Spare a Stim-Injector for the shaking man in the corner',
          badge: '-1 STIM',
          condition: (s) => s.getStims() >= 1,
          onSelect: () => cb.onHelpVagrants('stim'),
          next: [
            {
              speaker: 'COMBAT ZONE VAGRANT',
              portrait: 'system',
              mode: 'npc',
              freq: 'ALCOVE',
              text: 'He steadies his breathing with a grateful nod. “Watch Shelter Paris East across the avenue—117 Rue de Bagnolet. Two chromed-out nomads are watching the front doors, and a purple light keeps pulsing in the second-floor far-right window.”',
            },
          ],
        },
        {
          label: '“Keep your heads down until curfew passes.”',
          badge: 'PASS',
          next: [
            {
              speaker: 'COMBAT ZONE VAGRANT',
              portrait: 'system',
              mode: 'npc',
              freq: 'ALCOVE',
              text: '“...You too, soldier. Stay away from Shelter Paris East up the block unless you’re looking for a firefight.”',
            },
          ],
        },
      ],
    },
  ];
}

export function buildAndroidKioskDialogue(state: CampaignStateReader): DialogueNode[] {
  const afterScream = Boolean(state.getFlag('combatZone.screamHeard'));
  return [
    {
      speaker: 'AUTOMATED KIOSK // ANDROID CLERK',
      portrait: 'android_clerk',
      mode: 'npc',
      freq: 'SECURITY BARS',
      text: 'Behind thick steel bars and automated turret sensors, a hyper-polished synthetic clerk blinks in rigid, unnatural intervals—smiling half a second too late in pure uncanny-valley stiffness.',
    },
    {
      speaker: 'ANDROID CLERK [UNIT 09]',
      portrait: 'android_clerk',
      mode: 'npc',
      freq: 'AUTOMATED MART',
      text: afterScream
        ? '“WE-ELCOME TO 24H AUTOMATED MART. ALL TRANSACTIONS ARE NON-REFUNDABLE. NOTE: AUDITORY DISTURBANCE LOGGED AT 117 RUE DE BAGNOLET. HAVE A PRODUCTIVE CURFEW.”'
        : '“WE-ELCOME TO 24H AUTOMATED MART. HUMAN PRESENCE IS UNUSUAL AT THIS HOUR. PLEASE DEPOSIT EUROCREDITS INTO THE SLOT. NO LOITERING UNDER STATE OF EMERGENCY DIRECTIVE.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'SIDEWALK',
      text: '“Ugh. Those early-gen androids always give me the creeps—like a mannequin trying to remember how faces work. Let’s keep moving.”',
    },
  ];
}

export function buildRooftopPsychoDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'alert',
      freq: 'ROOFTOP SPOTTING',
      text: '“WHOA—UP ON THE LEDGE! Some twitching cyberpsycho just vaulted across the roof trusses! Wait—he’s gone down the back alley!”',
    },
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'npc',
      freq: 'AVENUE',
      text: '“Just a stray spooked by the rain and gunshots. Keep moving—stay off the side roofs and watch the street level.”',
    },
  ];
}

export function buildHotelScreamDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'SHRILL SCREAM // 117 RUE DE BAGNOLET',
      portrait: 'jade_parker',
      mode: 'alert',
      freq: 'SHELTER PARIS EAST',
      text: 'You turn the corner and wince back as a shrill woman’s scream echoes straight through the dead silence of the block—cutting out sharply inside a decaying five-floor corner hotel: "SHELTER PARIS EAST".',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'RECON',
      text: 'Mouldy 1920s concrete patched over with abandoned modern renovations. Multicolor lights flicker behind shattered panes—and a prominent purple glow pulses steadily from the second-floor far-right window. Two scrappy, mismatched-chrome guards watch the front double doors, while a garage door sits beside a six-car parking lot on the left side.',
    },
  ];
}

export function buildGarageDoorDialogue(
  state: CampaignStateReader,
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  const hasScanner = Boolean(state.getFlag('grotto.techscannerLooted'));
  return [
    {
      speaker: 'SHELTER PARIS EAST // WEST GARAGE DOOR',
      portrait: 'system',
      mode: 'npc',
      freq: '117 RUE DE BAGNOLET',
      text: hasScanner
        ? 'An oxidized steel garage roll-up beside the 6-car parking lot. Your Techscanner from the Grizzly Grotto flags the weathered keypad’s bypass loop cleanly—you can slice straight into the West Garage Wing without alerting the front guards.'
        : 'An oxidized steel garage roll-up beside the 6-car parking lot. Its cheap magnetic keypad looks frayed enough to short-circuit and slip into the West Garage Wing unseen.',
      choices: [
        {
          label: hasScanner
            ? 'Slice the garage keylock silently with Techscanner'
            : 'Short the garage keypad and slip inside',
          badge: hasScanner ? 'TECHSCANNER STEALTH' : 'STEALTH ENTRY',
          onSelect: () => cb.onUnlockGarageDoor(),
        },
        {
          label: 'Leave the garage door shut for now',
        },
      ],
    },
  ];
}

export function buildNomadFrontConfrontationDialogue(
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'OUTLANDS GUARD [RED NVG]',
      portrait: 'nomad_guard',
      mode: 'alert',
      freq: 'FRONT DOUBLE DOORS',
      text: 'Two guards clad head-to-toe in clashing, mismatched chrome step out under the flickering hotel sign—one with protruding red night-vision cyberoptics bolted straight into his skull. "Hotel’s closed, flatfoot! Turn around before we harvest your optics too!"',
      choices: [
        {
          label: '“We heard a woman scream inside. Step aside or get dropped.”',
          badge: 'OPEN FIRE',
          onSelect: () => cb.onStartExteriorNomadFight(),
        },
        {
          label: '“Check your scanner—Trauma Team’s already circling this block.”',
          badge: 'PROVOKE',
          next: [
            {
              speaker: 'OUTLANDS GUARD [RED NVG]',
              portrait: 'nomad_guard',
              mode: 'alert',
              freq: 'HOSTILE',
              text: '“Bullshit! Our tech jammed her neck link—nobody’s coming! Waste these street rats!”',
              onDone: () => cb.onStartExteriorNomadFight(),
            },
          ],
        },
      ],
    },
  ];
}

export function buildNomadVisasDialogue(
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'EAST NOMAD QUARTERS // PASSPORTS & COMM LOGS',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'SHELTER INTEL',
      text: 'Scattered across a metal desk sit stacks of forged EU VISAs, counterfeit passports, and an unlocked instant-message terminal belonging to one of the Nomad gunmen.',
    },
    {
      speaker: 'ENCRYPTED MESSAGE LOG // OUTLANDS TRIBE',
      portrait: 'nomad_guard',
      mode: 'narration',
      freq: 'INSTANT MESSAGES',
      text: 'The message thread tells a grim story: Vercingetorix and the ENS drove these aug-obsessed Nomads straight out of their tribal outlands home and into a losing war. They took Shelter Paris East only to scrape together enough quick eurocredits from luxury nano-augs to buy fake papers and flee the country.',
      onDone: () => cb.onInspectNomadVisas(),
    },
  ];
}

export function buildJadeBlockerDialogue(
  state: CampaignStateReader,
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  const inCombat = state.getFlag('combatZone.shelterAlerted') && !state.getFlag('combatZone.shelterCleared');
  return [
    {
      speaker: 'MRI EXTRACTION CHAMBER // JADE PARKER',
      portrait: 'jade_parker',
      mode: 'alert',
      freq: 'PLATINUM BIOSIG LOCK',
      text: 'Bathed in pulsing purple magnetic light, a massive MRI machine hums violently over Jade Parker—A-list popstar and daughter of Petrochem CEO Trenton Parker. Luxury-grade nano-augmentations are suspended mid-air above her trembling skin, yanked outward by the magnets while a blinking red signal-blocking virus clamps onto her neck.',
      choices: [
        {
          label: inCombat
            ? '[URGENT] Rip the Trauma Team signal blocker off Jade’s neck NOW!'
            : 'Pull the Trauma Team signal blocker off Jade’s neck!',
          badge: 'TRIGGER BREACH',
          onSelect: () => cb.onPullJadeBlocker(),
        },
        {
          label: 'Hold off a second',
        },
      ],
    },
  ];
}

export function buildTraumaTeamBreachDialogue(
  hadLiveNomads: boolean,
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'TRAUMA TEAM // PLATINUM SQUAD LEAD',
      portrait: 'trauma_team',
      mode: 'alert',
      freq: 'AV-4 BREACH',
      text: hadLiveNomads
        ? 'The instant the blocker snaps free, emerald-white tactical strobes erupt through the shattered skylights! Four heavily armored Trauma Team Combat Medics rappel in behind roaring suppression beams, shredding the remaining Nomads in seconds before snapping weapons toward your crew: "STEP BACK FROM THE PLATINUM CLIENT! WEAPONS DOWN—THIS PERIMETER IS TRAUMA TEAM JURISDICTION!"'
        : 'The instant the blocker snaps free, emerald-white tactical strobes flare as four heavily armored Trauma Team Combat Medics storm the chamber behind raised rifles: "STEP BACK FROM THE PLATINUM CLIENT! WEAPONS DOWN, RENEGADES—THIS PERIMETER IS TRAUMA TEAM JURISDICTION!"',
    },
    {
      speaker: 'JADE PARKER',
      portrait: 'jade_parker',
      mode: 'npc',
      freq: 'MRI GURNEY',
      text: 'Gasping for air as medics stabilize her vitals, Jade locks eyes with Pliskin and discreetly presses a matte-black VIP contact card into his palm before the medevac stretcher lifts off.',
    },
    {
      speaker: 'JADE PARKER',
      portrait: 'jade_parker',
      mode: 'npc',
      freq: 'WHISPERED',
      text: '“Thank you—seriously, you saved my life. Take my backstage VIP card; if you ever make it out of Paris alive, call that number. And if you’re hunting the creeps who pushed those Nomads here... cut east past the barricade into Hammerhead Square. Keep your head down.”',
      onDone: () => cb.onFinalizeTraumaBreach(),
    },
  ];
}

export function buildHammerheadHologramDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'MR. DUNCAN HAMMERHEAD [HOLOGRAM]',
      portrait: 'hammerhead',
      mode: 'alert',
      freq: 'NANODIGITAL BROADCAST',
      text: '“You know, I remember the stories my grandpa told me. He’d tell tales of all the ‘scientists’, morality thinkers, professional exaggerators. They’d yell from the rooftops, ‘If we don’t stop our carbon emissions, they’d be a point of no return where we can’t avoid climate change.’ So, we scrambled, everyone, everywhere were looking for solutions. How do we stop climate change? Well, my granddad had a different idea. I don’t want to give up my mustang. I don’t want to give up my shiny iPhone, he said. He thought, a good solution doesn’t stop Climate Change. It solves the problems it creates. That’s the American way.”',
    },
    {
      speaker: 'MR. DUNCAN HAMMERHEAD [HOLOGRAM]',
      portrait: 'hammerhead',
      mode: 'alert',
      freq: 'NANODIGITAL BROADCAST',
      text: '“Rising sea levels? Build new homes inland. Mass crop failure? That’s fine, we’ll just manufacture them instead. Ecological collapse and Mass Extinction? Who cares? Do you miss the mosquitos? I don’t. The only trees I care about are the Christmas ones, and I buy those ones.\n\nBecause at NanoDigital we believe Technology can solve all our problems, actually.”',
    },
  ];
}

export function buildC208StandoffDialogue(
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'HAMMERHEAD SQUARE // DOWNPOUR',
      portrait: 'hammerhead',
      mode: 'narration',
      freq: 'PLAZA',
      text: 'The rain pours down like a cold shower. Directly in front of Mr. Duncan Hammerhead’s towering 3–4 story hologram stands a solitary woman with her back turned toward you—completely obscured beneath a full-body grey rain poncho, staring straight up at the glowing blue CEO.',
      choices: [
        {
          label: '[CALL OUT] “Hey—poncho. Turn around slowly.”',
          badge: 'CHALLENGE',
          next: [
            {
              speaker: 'GREY-PONCHO FIGURE',
              portrait: 'c208_poncho',
              mode: 'npc',
              freq: 'SILENCE',
              text: '...',
              onDone: () => cb.onStartC208Disarm('call_out'),
            },
          ],
        },
        {
          label: '[DRAW WEAPON] “Hands out of that poncho! Now!”',
          badge: 'AIM',
          next: [
            {
              speaker: 'GREY-PONCHO FIGURE',
              portrait: 'c208_poncho',
              mode: 'npc',
              freq: 'SILENCE',
              text: '...',
              onDone: () => cb.onStartC208Disarm('draw_weapon'),
            },
          ],
        },
        {
          label: '[STEP CLOSER] Approach quietly through the rain',
          badge: 'APPROACH',
          next: [
            {
              speaker: 'GREY-PONCHO FIGURE',
              portrait: 'c208_poncho',
              mode: 'npc',
              freq: 'SILENCE',
              text: '...',
              onDone: () => cb.onStartC208Disarm('step_closer'),
            },
          ],
        },
      ],
    },
  ];
}

export function buildC208SilentUploadDialogue(
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'GREY-PONCHO FIGURE',
      portrait: 'c208_poncho',
      mode: 'narration',
      freq: 'OPTIC LOCK',
      text: '...',
      onDone: () => cb.onContinueAfterC208Pause(),
    },
  ];
}

export function buildPostC208ReactionDialogue(
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'alert',
      freq: 'HAMMERHEAD SQUARE',
      text: '“WHAT THE HELL WAS THAT?! She moved like a blur, stripped your iron out of your hand, dumped encrypted map data straight into your optics, and vanished into the rain—without saying a single word!”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'OPTIC UPLOAD',
      text: 'You scoop your 9mm pistol off the wet asphalt where she kicked it back to your boots. Inside your HUD, a single cyan coordinate pin pulses: LA PITT — EAST SIDE COMBAT ZONE ALLEYWAY.',
    },
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'npc',
      freq: 'HAMMERHEAD SQUARE',
      text: '“Top-shelf stealth augs—military-grade reflexes, zero heat signature. Whoever she is, she wanted us pointed straight at Bituitus’s turf.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Pliskin, stay sharp—my telemetry just spiked when she touched your optics. You’ve got clean coordinates to La Pitt now. Regroup, check your gear, and get ready to move on Episode 5.”',
      onDone: () => cb.onCompleteChapter(),
    },
  ];
}

export function buildPartyBanterDialogue(
  id: 'marcus' | 'skye' | 'houston',
  state: CampaignStateReader,
): DialogueNode[] {
  if (id === 'marcus') {
    if (canEnterHammerheadSquare(state)) {
      return [
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          text: '“Trauma Team nearly blew our heads off, and Jade Parker slipped you a Platinum backstage card. Now that east gate to Hammerhead Square is wide open—let’s see what’s waiting past the billboards.”',
        },
      ];
    }
    return [
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        text: '“Shelter Paris East looks straight out of a 1920s horror holo. We can kick through the front guards or slice that left-side garage door by the parking lot.”',
      },
    ];
  }

  if (id === 'skye') {
    return [
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        text: canEnterHammerheadSquare(state)
          ? '“...Those Nomad messages about Vercingetorix pushing tribes out of the outlands—the ENS isn’t just hiding in alleys anymore. Stay alert in that east square.”'
          : '“...I can hear the rain hitting every tin awning for three blocks. If someone’s trapped inside that hotel, we don’t have long.”',
      },
    ];
  }

  const trust = state.getFlag<string>('oxxo.houstonTrust', 'cautious');
  if (trust === 'cooperative') {
    return [
      {
        speaker: 'HOUSTON [VERGE]',
        portrait: 'houston',
        mode: 'npc',
        text: canEnterHammerheadSquare(state)
          ? '“Look at the size of Hammerhead’s hologram east of the barrier. Classic NanoDigital—preaching climate tech solutions over a dead district.”'
          : '“Check the left parking lot beside Shelter Paris East if you want a clean flanking entry into the West Garage Wing.”',
      },
    ];
  }
  return [
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'npc',
      text: '“Keep your eyes on the mission, Pliskin. Curfew ticks down every minute we stand in the rain.”',
    },
  ];
}

export function buildContextualMitchCodec(
  state: CampaignStateReader,
  phase: LevelPhase,
  zoneId: string,
): DialogueNode[] {
  let text = 'Move east past the EU checkpoint into the Combat Zone and keep your eyes peeled.';

  if (phase === 'combat') {
    if (zoneId === 'shelter_paris_east') {
      text =
        'Use those industrial hall pillars for cover—or sprint straight into the North MRI Chamber and yank that neck signal blocker off Jade Parker!';
    } else {
      text =
        'Drop those Outlands Nomads outside the front doors! Watch the Scrapper’s shotgun spread and the NVG guard’s rifle line.';
    }
  } else if (state.getFlag('combatZone.completed')) {
    text =
      'The grey-poncho figure’s optic upload locked in La Pitt’s alleyway coordinates. Review your dossier or continue when ready.';
  } else if (canEnterHammerheadSquare(state)) {
    text =
      'Jade’s safe with Trauma Team and the east gate is open! Head into Hammerhead Square and check out that figure standing beneath Duncan Hammerhead’s hologram.';
  } else if (zoneId === 'shelter_paris_east') {
    text =
      'Follow that purple magnetic glow to the North MRI Chamber and pull the blocker off Jade’s neck—and check the East Nomad Quarters for intel if you get an opening.';
  } else if (state.getFlag('combatZone.screamHeard')) {
    text =
      'That scream came from Shelter Paris East—117 Rue de Bagnolet. Either hit the front double doors or sneak around the west parking lot to slice the left-side garage door.';
  }

  return [
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: 'FREQ 140.85',
      text,
    },
  ];
}
