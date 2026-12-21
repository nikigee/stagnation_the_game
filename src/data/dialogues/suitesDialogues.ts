import type { CampaignStateReader, DialogueNode } from '@/core/Types';

export interface SuitesDialogueCallbacks {
  onUnlockFrontDoor: (route: 'sav_bluff' | 'sav_bribe') => void;
  onBuyStim: () => void;
  onTakeElevatorToFloor2: () => void;
  onEliseCalm: () => void;
  onEliseThreaten: () => void;
  onEliseFight: () => void;
  onFinishChapter: () => void;
}

export function buildIntroCodec(): DialogueNode[] {
  return [
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: 'FREQ 140.85',
      text: 'Pliskin, you read me? You’re outside Suites La Rosière—opposite Arasake Noodle Soup. Your crew’s waiting under the awning with you.',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: 'FREQ 140.85',
      text: 'Damian’s been hiding out on Floor 2 ever since he "died" back in the States. Talk or bribe your way past Sav at the security intercom, slip the side alley lock, or find a way onto the overpass bridge to hit his open balcony.',
    },
  ];
}

export function buildContextualMitchCodec(
  state: CampaignStateReader,
  zoneId: string,
  phase: string,
): DialogueNode[] {
  let text = 'Stay sharp, Pliskin. Pull whatever Damian left behind before the ENS cleans house.';

  if (phase === 'combat') {
    text =
      'Focus the ENS Psy-Mage! When his violet Shroud aura charges up, break line-of-sight behind a lobby pillar or Tactical Dash through the crossfire!';
  } else if (phase === 'postcombat') {
    text = state.getFlag('suites.leaderPhoneLooted')
      ? 'Bituitus and an OXXO Convenience Store safe house... Patch up Kostika and check the debrief when you’re ready.'
      : 'Grab the ENS squad leader’s burner phone off the lobby floor. We need to know who ordered this hit.';
  } else if (state.getFlag('suites.breachAlerted') && zoneId === 'floor2_apartment') {
    text =
      'Quit talking and get downstairs! Gunfire in the lobby—sounds like an ENS hit squad just stormed the building!';
  } else if (zoneId === 'floor1_street_lobby' && !state.getFlag('suites.lobbyEntered')) {
    text =
      'Three ways in, Pliskin: buzz Sav at the front security intercom, hack the west side-alley service lock, or slip through Arasake Noodle Soup’s back stairs to reach the overpass bridge and Damian’s balcony.';
  } else if (zoneId === 'floor1_street_lobby') {
    text =
      'Lobby’s open and the crew’s inside. Check the Zetatech machine if you need a stim, then take the elevator or stairs up to Floor 2.';
  } else {
    const count = state.getEvidenceCount('act1_suites_la_rosiere');
    const hasServer = state.hasEvidence('server');
    text = hasServer
      ? `You’ve logged ${count}/5 clues. Sweep the rest of Damian’s suite—just watch the bathroom doorway if you haven’t cleared that turret.`
      : `You’ve logged ${count}/5 clues. Prioritize Damian’s server rack in the bedroom—we need to know what he uploaded into Skye’s skull and who "Hades" is.`;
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

export function buildSavDialogue(
  state: CampaignStateReader,
  cb: SuitesDialogueCallbacks,
): DialogueNode[] {
  if (state.getFlag('suites.frontDoorUnlocked')) {
    return [
      {
        speaker: 'SAV (SECURITY)',
        portrait: 'sav',
        mode: 'npc',
        freq: 'INTERCOM',
        text: 'Sliding doors are already green, pal. Keep your crew quiet or I’ll toss all five of you back into the rain.',
      },
    ];
  }

  return [
    {
      speaker: 'SAV (SECURITY)',
      portrait: 'sav',
      mode: 'npc',
      freq: 'INTERCOM',
      text: 'Hold it right there. Suites La Rosière is residents only—no key-orb, no entry. State your business or take a walk back to the noodle shop.',
      choices: [
        {
          label: '"We’re checking on Damian—his sister hired us to drop off his No-Poz."',
          badge: 'BLUFF',
          onSelect: () => cb.onUnlockFrontDoor('sav_bluff'),
          next: [
            {
              speaker: 'SAV (SECURITY)',
              portrait: 'sav',
              mode: 'npc',
              freq: 'INTERCOM',
              text: '*Heavy metallic grunt* ...Fine. Paranoid kid hasn’t left Floor 2 in days anyway, and Elise was asking about him. Doors are unlocked—don’t make me regret it.',
            },
          ],
        },
        {
          label: 'Slide €50 Eurocredits through the intercom tray.',
          badge: 'BRIBE €50',
          disabledReason: (s) => (s.getCredits() < 50 ? 'Need €50' : null),
          onSelect: () => cb.onUnlockFrontDoor('sav_bribe'),
          next: [
            {
              speaker: 'SAV (SECURITY)',
              portrait: 'sav',
              mode: 'npc',
              freq: 'INTERCOM',
              text: 'Heh. Finally someone who speaks Parisian. Bulletproof doors are cycling open—keep it civil.',
            },
          ],
        },
        {
          label: '"Forget it. We’ll find another way."',
          badge: 'LEAVE',
        },
      ],
    },
  ];
}

export function buildElevatorDialogue(cb: SuitesDialogueCallbacks): DialogueNode[] {
  const ads = [
    'ELEVATOR AD SCREEN GLITCHES: "TIRED OF CHRONIC CYBER-RASH & LOW TESTOSTERONE? TRY NANO-LUBE EXTREME!"',
    'ELEVATOR AD SCREEN GLITCHES: "LONELY EX-SOLDIER? HOT SYNTH-SINGLES IN PARIS COMBAT ZONE WANT TO MEET NOW!"',
    'ELEVATOR AD SCREEN GLITCHES: "ARASAKE NOODLE SOUP: NOW WITH 14% LESS SYNTHETIC GRISTLE!"',
  ];
  const ad = ads[Math.floor(Math.random() * ads.length)];
  return [
    {
      speaker: 'ELEVATOR TERMINAL',
      portrait: 'system',
      mode: 'npc',
      freq: 'AD FAULT',
      text: `${ad}\n\nPersonalization algorithm seems wildly miscalibrated. Ride up to Floor 2 (Damian’s Apartment)?`,
      choices: [
        {
          label: 'Ride to Floor 2 — Damian’s Suite',
          badge: 'FLOOR 2',
          onSelect: () => cb.onTakeElevatorToFloor2(),
        },
        {
          label: 'Stay in Lobby',
        },
      ],
    },
  ];
}

export function buildVendingDialogue(
  _state: CampaignStateReader,
  cb: SuitesDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'ZETATECH VENDING',
      portrait: 'system',
      mode: 'npc',
      freq: 'KIOSK',
      text: 'ZETATECH AUTOMATED DISPENSER // "Have a very safe day!"\nStock available: Military-Grade Stim-Injector (€75).',
      choices: [
        {
          label: 'Purchase Stim-Injector (+1 Stim [Q])',
          badge: '€75',
          disabledReason: (s) => (s.getCredits() < 75 ? 'Need €75' : null),
          onSelect: () => cb.onBuyStim(),
          next: [
            {
              speaker: 'ZETATECH VENDING',
              portrait: 'system',
              mode: 'npc',
              freq: 'KIOSK',
              text: '*Clunk-hiss!* Stim-Injector dispensed. Thank you for trusting Zetatech.',
            },
          ],
        },
        {
          label: 'Step away',
        },
      ],
    },
  ];
}

export function buildEliseStandoffDialogue(
  enteredFromBalcony: boolean,
  cb: SuitesDialogueCallbacks,
): DialogueNode[] {
  const intro = enteredFromBalcony
    ? 'The glass balcony door slides open behind her. She whips around, cocking a heavy vintage magnum revolver straight at your chest. "Who the fuck are you?! Did you just climb off the bridge?!"'
    : 'You step into the red-lit bedroom and are greeted by the dry *click* of a hammer cocking. A woman with purple-black Techhair aims an old magnum revolver right at your sternum. "Who the fuck are you?!"';

  return [
    {
      speaker: 'ELISE (MAGNUM AIMED)',
      portrait: 'elise',
      mode: 'alert',
      freq: 'BEDROOM',
      text: intro,
      choices: [
        {
          label: 'Lower your iron. "Easy. We’re investigating Damian—he’s dead."',
          badge: 'CALM',
          onSelect: () => cb.onEliseCalm(),
          next: [
            {
              speaker: 'ELISE',
              portrait: 'elise',
              mode: 'npc',
              freq: 'BEDROOM',
              text: '"Dead...? Scheiße... no, no..." Her thick German accent trembles as the revolver dips. "Damian was the only friend I had in this dump. We both have Rejection Syndrome—mine started after I got this damn Techhair installed. He shared his No-Poz with me."',
            },
            {
              speaker: 'ELISE',
              portrait: 'elise',
              mode: 'narration',
              freq: 'BEDROOM',
              text: 'She scoops a handful of spare NanoDigital No-Poz vials off the nightstand, gives Damian’s desk one mournful glance, and slips quietly toward her apartment next door.',
            },
          ],
        },
        {
          label: '"Drop the antique before I drop you."',
          badge: 'THREATEN',
          onSelect: () => cb.onEliseThreaten(),
          next: [
            {
              speaker: 'ELISE',
              portrait: 'elise',
              mode: 'npc',
              freq: 'BEDROOM',
              text: '"Crazy merc bastard—fine! Keep his junk! I’m not dying over a dead hacker!" She grabs a single No-Poz vial and bolts out toward the hallway.',
            },
          ],
        },
        {
          label: 'Draw weapon and open fire!',
          badge: 'FIGHT',
          onSelect: () => cb.onEliseFight(),
        },
      ],
    },
  ];
}

export function buildPartyDialogue(
  memberId: 'marcus' | 'houston' | 'skye' | 'kostika',
  state: CampaignStateReader,
  phase: string,
): DialogueNode[] {
  const lobbyEntered = Boolean(state.getFlag('suites.lobbyEntered'));

  if (memberId === 'marcus') {
    if (phase === 'postcombat') {
      return [
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          text: 'Jesus, Pliskin! That Shroud mage dropped Kostika like a sack of bricks! Good thing you dropped back downstairs when you did—check their leader’s pockets.',
        },
      ];
    }
    if (!lobbyEntered) {
      return [
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          text: 'Sav’s got that front glass locked tight. If you don’t wanna sweet-talk or bribe him, check the west side alley—there’s a cheap mag-lock I bet we can bypass in two seconds.',
        },
      ];
    }
    return [
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        text: 'We’re in. That chromed-out guard still keeps eyeballing me through the chain-link. Head up to Damian’s place—I’ll watch the lobby terminals.',
      },
    ];
  }

  if (memberId === 'houston') {
    if (phase === 'postcombat') {
      return [
        {
          speaker: 'HOUSTON [VERGE]',
          portrait: 'houston',
          mode: 'npc',
          text: 'An ENS cleanup cell fielding a licensed Shroud psy-mage in central Paris? Verge is going to pay top Euro for this intelligence.',
        },
      ];
    }
    if (!lobbyEntered) {
      return [
        {
          speaker: 'HOUSTON [VERGE]',
          portrait: 'houston',
          mode: 'npc',
          text: 'Look up above Arasake Noodle Soup. That pedestrian overpass runs straight past Floor 2’s open balcony. If you slip through the ramen shop’s back door, you won’t even have to look at Sav.',
        },
      ];
    }
    return [
      {
        speaker: 'HOUSTON [VERGE]',
        portrait: 'houston',
        mode: 'npc',
        text: 'Sub-standard concrete, faulty ad algorithms, cheap security. Verge pays me to observe, not kick down doors—after you, Pliskin.',
      },
    ];
  }

  if (memberId === 'skye') {
    if (phase === 'postcombat') {
      return [
        {
          speaker: 'SKYE',
          portrait: 'skye',
          mode: 'npc',
          text: '... (Skye stands calmly beside the scorched vending machine, headphones draped around their neck, taking in the aftermath in total silence.)',
        },
      ];
    }
    if (!lobbyEntered) {
      return [
        {
          speaker: 'SKYE',
          portrait: 'skye',
          mode: 'npc',
          text: '... (Skye says nothing—just rubs their temple softly beneath the neon rain, feeling the faint memory-spike throb from whatever Damian uploaded at the Grizzly Grotto.)',
        },
      ];
    }
    return [
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        text: '... (Skye leans quietly against the Zetatech machine. If you find Damian’s server rack upstairs, their neural link might help decode what’s eating up their memory.)',
      },
    ];
  }

  // Kostika
  if (state.getPartyMember('kostika').status === 'ko') {
    return [
      {
        speaker: 'KOSTIKA',
        portrait: 'kostika',
        mode: 'npc',
        text: '*Low groan* ...Kostika is out cold on the hardwood, breathing steady. Taking a point-blank Shroud blast mid-SCON rush put even him to sleep.',
      },
    ];
  }
  if (!lobbyEntered) {
    return [
      {
        speaker: 'KOSTIKA',
        portrait: 'kostika',
        mode: 'npc',
        text: '*Taps SCON inhaler* "Rain sucks, Sav sucks—say the word and I’ll walk right up and headbutt that bulletproof glass, Pliskin!"',
      },
    ];
  }
  return [
    {
      speaker: 'KOSTIKA',
      portrait: 'kostika',
      mode: 'npc',
      text: '*Huffs SCON* "Waiting in lobbies is BORING! Hurry up and loot the nerd’s apartment before I start punching pillars!"',
    },
  ];
}

export function buildBurnerPhoneDialogue(cb: SuitesDialogueCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'ENS BURNER PHONE',
      portrait: 'ens',
      mode: 'npc',
      freq: 'DECRYPTED SMS',
      text: 'FROM [BITUITUS]: "Scrub Damian’s suite. Leave zero trace of PROJECT: Athena or Hades. Eliminate witnesses. Regroup at the OXXO Convenience Store safe house."',
    },
    {
      speaker: 'EVIDENCE RECOVERED',
      portrait: 'system',
      mode: 'narration',
      freq: 'LOOT',
      text: 'Tucked inside the burner’s rubber case: a stamped pink **OXXO Loyalty Card** good for free coffee—and a direct lead to the ENS’s Paris front.',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: 'FREQ 140.85',
      text: 'Bituitus... and an OXXO Convenience Store. That’s our next stop, Pliskin. Solid work tonight—patch up the crew and let’s get moving before the EU cops cordon this block.',
      onDone: () => cb.onFinishChapter(),
    },
  ];
}
