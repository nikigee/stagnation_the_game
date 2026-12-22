import type { CampaignStateReader, DialogueNode, LevelPhase } from '@/core/Types';
import { isBarracksResolved, validateOxxoPassphrase } from '@/levels/oxxo/oxxoRules';

export interface OxxoDialogueCallbacks {
  onSetHoustonTrust: (stance: 'cooperative' | 'cautious' | 'suspicious') => void;
  onFreeCoffee: () => void;
  onPassphraseResult: (passed: boolean, choiceId: string) => void;
  onExtractPingIntel: () => void;
  onInspectVercingetorix: () => void;
  onInspectLaPittFlyers: () => void;
  onAmbushBarracks: () => void;
  onInspectPsychoChrome: () => void;
  onStartPsychoCombat: () => void;
  onLaunchMitchDiscovery: () => void;
}

export function buildHoustonInterrogationDialogue(
  cb: OxxoDialogueCallbacks,
): DialogueNode[] {
  const trustChoiceNode: DialogueNode = {
    speaker: 'PLISKIN',
    portrait: 'pliskin',
    mode: 'npc',
    freq: 'STREET CURB',
    text: 'Choose how to handle Houston going forward:',
    choices: [
      {
        label: '"Alright, Verge-boy. Share what you know and we’ll watch each other’s backs."',
        badge: 'COOPERATIVE (+1 STIM)',
        onSelect: () => cb.onSetHoustonTrust('cooperative'),
        next: [
          {
            speaker: 'HOUSTON [VERGE]',
            portrait: 'houston',
            mode: 'npc',
            freq: 'STREET CURB',
            text: 'Smart choice, Pliskin. Take this spare military stim—and check the east alley behind OXXO. My Verge recon pinged a mag-locked service door leading straight into the shop’s back room.',
          },
        ],
      },
      {
        label: '"Stay useful and keep your hands where I can see them. Nothing more."',
        badge: 'CAUTIOUS',
        onSelect: () => cb.onSetHoustonTrust('cautious'),
        next: [
          {
            speaker: 'HOUSTON [VERGE]',
            portrait: 'houston',
            mode: 'npc',
            freq: 'STREET CURB',
            text: 'Professional distance works for me. Just remember: we’re both chasing the same cult, whether you trust my badge or not.',
          },
        ],
      },
      {
        label: '"One more corporate stunt and I leave you for the EU cops like Kostika."',
        badge: 'SUSPICIOUS',
        onSelect: () => cb.onSetHoustonTrust('suspicious'),
        next: [
          {
            speaker: 'HOUSTON [VERGE]',
            portrait: 'houston',
            mode: 'npc',
            freq: 'STREET CURB',
            text: '*Cold exhale* Noted. Keep your safety off if it helps you sleep, soldier—just don’t get sloppy inside.',
          },
        ],
      },
    ],
  };

  return [
    {
      speaker: 'PARIS, 2083 // TUESDAY, 8:02 PM',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'OXXO CURB',
      text: 'Sirens fade behind you as the crew regroups beneath the wet neon wash of an OXXO Convenience Store. Kostika is gone—hauled off in cuffs by EU Police outside Suites La Rosière. Pliskin corners Houston before anyone steps inside.',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'INTERROGATION',
      text: '"Start talking, Houston. Kostika’s sitting in an EU holding cell right now, and you’ve been acting way too comfortable around corporate black-ops. What’s Verge really doing in Paris?"',
      choices: [
        {
          label: '"Why is Verge tracking a French street cult?"',
          badge: 'PRESS MOTIVES',
          next: [
            {
              speaker: 'HOUSTON [VERGE]',
              portrait: 'houston',
              mode: 'npc',
              freq: 'INTERROGATION',
              text: '"Because the ENS isn’t a street gang anymore. Their Shroud signatures, their hardware, their reach—Verge flagged anomalous funding spikes all over Île-de-France. I was sent to verify who’s bankrolling them."',
            },
            trustChoiceNode,
          ],
        },
        {
          label: '"Why didn’t your corporate clearance keep Kostika out of cuffs?"',
          badge: 'PRESS CUSTODY',
          next: [
            {
              speaker: 'HOUSTON [VERGE]',
              portrait: 'houston',
              mode: 'npc',
              freq: 'INTERROGATION',
              text: '"Verge is an American corp operating on thin EU permits. Flash my credentials at Paris riot police after a Shroud firefight and we all go in a van—including Skye. Pulling back saved the mission."',
            },
            trustChoiceNode,
          ],
        },
        {
          label: '"Skip the spin. Here’s where we stand."',
          badge: 'DECIDE TRUST',
          next: [trustChoiceNode],
        },
      ],
    },
  ];
}

export function buildOxxoPromoScreenDialogue(which: 'meat' | 'coffee'): DialogueNode[] {
  if (which === 'meat') {
    return [
      {
        speaker: 'OXXO WINDOW PROMO SCREEN',
        portrait: 'system',
        mode: 'narration',
        freq: 'STOREFRONT DISPLAY',
        text: 'A garish digital display flickers across the rain-streaked glass: **"HOT MEAL — 30% FRESH MEAT!!"** Next to it sits a steaming roller grill rotating grey protein cylinders of deeply questionable origin.',
      },
    ];
  }
  return [
    {
      speaker: 'OXXO WINDOW PROMO SCREEN',
      portrait: 'system',
      mode: 'narration',
      freq: 'STOREFRONT DISPLAY',
      text: 'The second window screen beams cyan neon into the quiet street: **"OXXO LOYALTY COFFEE — FREE REFILLS FOR CARDHOLDERS!"** The same loyalty card you pulled off the ENS squad leader at Suites La Rosière.',
    },
  ];
}

export function buildSoldiersCoffeeDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'EU MILITARY PATROL',
      portrait: 'eu_soldier',
      mode: 'npc',
      freq: 'COUNTER',
      text: 'Heavy boots clatter across the tile as a tank, six soldiers, and two patrol APCs rumble past the window. Two armored troopers step inside for coffee. "Two blacks, old man. Quiet sector tonight—keep the curfew clear."',
    },
    {
      speaker: 'ZHAN PING',
      portrait: 'zhan_ping',
      mode: 'npc',
      freq: 'COUNTER',
      text: '"Yes, officers. Safe patrol." Zhan Ping pours two paper cups with steady, practiced calm. Moments later, the troopers step back into the rain and march after the receding convoy.',
    },
  ];
}

export function buildCyberPsychoStickupDialogue(
  cb: OxxoDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'CYBER-PSYCHO',
      portrait: 'cyber_psycho',
      mode: 'alert',
      freq: 'ENTRANCE',
      text: 'The instant the EU convoy clears the intersection, the sliding door slams open. A shirtless man drenched in rain—spiked neon mohawk, cracked red cyberoptics, mismatched chrome twitching under his skin—stumbles in wild-eyed.',
    },
    {
      speaker: 'CYBER-PSYCHO',
      portrait: 'cyber_psycho',
      mode: 'alert',
      freq: 'STICKUP',
      text: '"EMPTY THE REGISTER, GRANDPA! NOW!!" With a wet metallic *SNIKT*, a pop-out gun telescopes straight out of his forearm chrome, sparks spitting from failing wrist servos. "NOBODY MOVES OR I PAINT THE SNACK AISLES RED!"',
      onDone: () => cb.onStartPsychoCombat(),
    },
  ];
}

export function buildPsychoChromeDialogue(
  state: CampaignStateReader,
  cb: OxxoDialogueCallbacks,
): DialogueNode[] {
  const hasScanner = Boolean(state.getFlag('grotto.techscannerLooted'));
  return [
    {
      speaker: 'PLISKIN // CHROME INSPECTION',
      portrait: 'pliskin',
      mode: 'narration',
      freq: hasScanner ? 'TECHSCANNER DIAGNOSTIC' : 'FIELD INSPECTION',
      text: 'You crouch beside the fallen Cyber-Psycho. His body is a patchwork wreck of mismatched augments barely held together: **Cyberarm, Cyberleg, Techhair, Cyberoptic Eyes, and a Pop-out wrist gun**.',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'CYBERWARE ASSESSMENT',
      text: 'Most of the components are already fried and in the middle of cascading failure—fused relays, burnt neural sockets, and severe **humanity loss**. Definitely not worth ripping out or sticking into anyone on your crew.',
      onDone: () => cb.onInspectPsychoChrome(),
    },
  ];
}

export function buildZhanPingDialogue(
  state: CampaignStateReader,
  cb: OxxoDialogueCallbacks,
): DialogueNode[] {
  if (!state.getFlag('oxxo.psychoDefeated')) {
    return [
      {
        speaker: 'ZHAN PING',
        portrait: 'zhan_ping',
        mode: 'npc',
        freq: 'REGISTER',
        text: 'Zhan Ping keeps both hands calm near the counter. "Welcome to OXXO. Hot food, loyalty coffee, safe place to wait for a ZhengDrive taxi—just keep your eyes on the street."',
      },
    ];
  }

  const pingIntelExtracted = Boolean(state.getFlag('oxxo.pingIntelExtracted'));
  const barracksUnlocked = Boolean(state.getFlag('oxxo.barracksUnlocked'));
  const barracksCleared = Boolean(state.getFlag('oxxo.barracksCleared'));
  const passphraseFailed = Boolean(state.getFlag('oxxo.passphraseFailed'));
  const coffeeClaimed = Boolean(state.getFlag('oxxo.coffeeClaimed'));

  if (pingIntelExtracted) {
    return [
      {
        speaker: 'ZHAN PING',
        portrait: 'zhan_ping',
        mode: 'npc',
        freq: 'REGISTER',
        text: '"I told you everything I know—Vercingetorix, the Shroud Old Gods, Bituitus recruiting at La Pitt. I’m just a shopkeeper caught in the middle. Leave my name out of it."',
      },
    ];
  }

  const intelChain: DialogueNode[] = [
    {
      speaker: 'ZHAN PING',
      portrait: 'zhan_ping',
      mode: 'npc',
      freq: 'CONFESSION',
      text: '"Alright—stop. Yes, I let the ENS use my back room as a safe house, and yes, I have psychic gifts. That doesn’t mean I approve of everything they do! I’m not even an initiate—I just keep the coffee hot."',
    },
    {
      speaker: 'ZHAN PING',
      portrait: 'zhan_ping',
      mode: 'npc',
      freq: 'ENS INTEL [1/2]',
      text: '"Their leader calls himself **Vercingetorix**. Within the ENS, psychics are treated with immense respect and privilege because of our connection to **The Shroud**. They worship things inside it called the **Old Gods**—the same pagan gods the ancient Gauls worshipped before Rome annexed them: **Toutatis** and **Dis Pater**."',
    },
    {
      speaker: 'ZHAN PING',
      portrait: 'zhan_ping',
      mode: 'npc',
      freq: 'ENS INTEL [2/2]',
      text: '"To them, the **European Union** is the **Roman Empire** reborn, and **France** is modern **Gaul**—suffering under a new Caesar. Most of the fresh recruits passing through here are desperate, economically disenfranchised kids pulled straight out of **La Pitt** in the **East Side Combat Zone**. A lieutenant named **Bituitus** does all the recruiting there."',
      onDone: () => cb.onExtractPingIntel(),
    },
  ];

  // If the player entered undercover OR forced open the barracks via alley breach & combat,
  // Zhan Ping can now be made to talk for all 5 ENS intel points.
  if (barracksUnlocked || barracksCleared) {
    const opener = barracksCleared
      ? '"Wait—hold your fire! You tore through the back room... Look, I’m no fan of their bloodbath! Don’t hand my ledger to the EU Patrol—I’ll tell you everything!"'
      : '"You know the crossing phrase, and you’ve seen the safe house behind the counter. Just keep your voice down—tell me what you’re really after before Bituitus’s runners come back."';

    const choices: DialogueNode['choices'] = [
      {
        label: '"Drop the act, Ping. Tell us everything about the ENS, Vercingetorix, and La Pitt."',
        badge: 'EXTRACT INTEL',
        next: intelChain,
      },
    ];
    if (!coffeeClaimed) {
      choices.push({
        label: 'Flash the stamped OXXO Loyalty Card for a free hot coffee (+5 HP)',
        badge: 'FREE COFFEE',
        onSelect: () => cb.onFreeCoffee(),
        next: [
          {
            speaker: 'ZHAN PING',
            portrait: 'zhan_ping',
            mode: 'npc',
            freq: 'REGISTER',
            text: '"Hmph. Loyalty card’s valid. Pouring you a fresh cup—keeps the Paris rain out of your bones."',
          },
        ],
      });
    }
    choices.push({ label: '"Hold on. I’ll check the back room first."' });

    return [
      {
        speaker: 'ZHAN PING',
        portrait: 'zhan_ping',
        mode: 'npc',
        freq: 'REGISTER',
        text: opener,
        choices,
      },
    ];
  }

  // If the player failed the passphrase earlier and hasn't breached the barracks yet:
  if (passphraseFailed) {
    return [
      {
        speaker: 'ZHAN PING',
        portrait: 'zhan_ping',
        mode: 'npc',
        freq: 'REGISTER',
        text: 'Zhan Ping narrows his eyes coldly and refuses to meet your gaze. "Store’s open for coffee and hot food only. You don’t belong behind that counter—take a hint and leave."',
      },
    ];
  }

  // Initial post-psycho encounter: Loyalty card coffee + "No-week Special" passphrase!
  const choices: DialogueNode['choices'] = [
    {
      label: '"Give me the No-week Special."',
      badge: 'PASSPHRASE',
      next: [
        {
          speaker: 'ZHAN PING',
          portrait: 'zhan_ping',
          mode: 'npc',
          freq: 'PASSPHRASE CHECK',
          text: 'Zhan Ping freezes over the register, studying your eyes beneath the pink neon hum.\n\n"It depends on who crosses."',
          choices: [
            {
              label: '"Then it must be Caesar."',
              badge: 'RESPOND',
              onSelect: () => cb.onPassphraseResult(validateOxxoPassphrase('caesar'), 'caesar'),
              next: [
                {
                  speaker: 'ZHAN PING',
                  portrait: 'zhan_ping',
                  mode: 'npc',
                  freq: 'ACCESS GRANTED',
                  text: 'A faint *click* echoes beneath the counter as the partition mag-lock disengages. "Alright, brother. Back room barracks are open—keep your head down and talk to me again once you’ve looked around."',
                },
              ],
            },
            {
              label: '"Then it must be Vercingetorix."',
              badge: 'RESPOND',
              onSelect: () =>
                cb.onPassphraseResult(validateOxxoPassphrase('vercingetorix'), 'vercingetorix'),
              next: [
                {
                  speaker: 'ZHAN PING',
                  portrait: 'zhan_ping',
                  mode: 'npc',
                  freq: 'SUSPICIOUS',
                  text: 'Zhan Ping’s expression hardens instantly. "Wrong river, wrong general. Take your coffee and get out of my shop."',
                },
              ],
            },
            {
              label: '"Then it must be Brutus."',
              badge: 'RESPOND',
              onSelect: () => cb.onPassphraseResult(validateOxxoPassphrase('brutus'), 'brutus'),
              next: [
                {
                  speaker: 'ZHAN PING',
                  portrait: 'zhan_ping',
                  mode: 'npc',
                  freq: 'SUSPICIOUS',
                  text: '"You’re fishing in the dark, friend. I don’t know what you’re talking about—and we’re done talking."',
                },
              ],
            },
            {
              label: '"Then it must be Bituitus."',
              badge: 'RESPOND',
              onSelect: () =>
                cb.onPassphraseResult(validateOxxoPassphrase('bituitus'), 'bituitus'),
              next: [
                {
                  speaker: 'ZHAN PING',
                  portrait: 'zhan_ping',
                  mode: 'npc',
                  freq: 'SUSPICIOUS',
                  text: 'Ping’s hand drops silently beneath the counter. "Do not throw names around in my store. Leave."',
                },
              ],
            },
          ],
        },
      ],
    },
  ];

  if (!coffeeClaimed) {
    choices.push({
      label: 'Show the stamped OXXO Loyalty Card for free coffee (+5 HP)',
      badge: 'FREE COFFEE',
      onSelect: () => cb.onFreeCoffee(),
      next: [
        {
          speaker: 'ZHAN PING',
          portrait: 'zhan_ping',
          mode: 'npc',
          freq: 'REGISTER',
          text: '"Hmph. Thanks for dropping that psycho before he shot up my shelves. Card’s good—coffee machine’s yours, on the house."',
        },
      ],
    });
  }

  choices.push({
    label: '"Just browsing the shelves."',
    badge: 'LEAVE',
  });

  return [
    {
      speaker: 'ZHAN PING',
      portrait: 'zhan_ping',
      mode: 'npc',
      freq: 'REGISTER',
      text: '"Good shooting—that lunatic would’ve blown the windows out. Look, I’m grateful, but I’ve got inventory to clean up. Need something?"',
      choices,
    },
  ];
}

export function buildEastAlleyDoorDialogue(
  state: CampaignStateReader,
  onUnlock: () => void,
): DialogueNode[] {
  const hasScanner = Boolean(state.getFlag('grotto.techscannerLooted'));
  const alreadyUndercover = Boolean(state.getFlag('oxxo.barracksUnlocked'));

  return [
    {
      speaker: 'EAST ALLEY SERVICE DOOR',
      portrait: 'system',
      mode: 'npc',
      freq: 'BACK ENTRANCE',
      text: hasScanner
        ? 'A reinforced service door seals off OXXO’s back room. Your **Techscanner** from the Grizzly Grotto lights up its cipher pins cleanly—you can slice this lock in seconds.'
        : 'A heavy mag-locked service door leads straight into the back room behind OXXO’s counter. Forcing it without Ping’s permission will almost certainly start a firefight inside.',
      choices: [
        {
          label: alreadyUndercover
            ? 'Cycle the alley service lock open'
            : hasScanner
              ? 'Slice the mag-lock with Techscanner & breach!'
              : 'Force the mag-lock & breach the barracks!',
          badge: alreadyUndercover ? 'UNLOCK' : hasScanner ? 'TECHSCANNER BREACH' : 'BREACH',
          onSelect: () => onUnlock(),
        },
        {
          label: 'Step back into the alley',
        },
      ],
    },
  ];
}

export function buildVercingetorixDialogue(cb: OxxoDialogueCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'BARRACKS // VERCINGETORIX PAINTING',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'ENS SAFE HOUSE',
      text: 'Flanked by crimson ENS banners above steel bunks hangs a dramatic oil painting of the ancient Gallic chieftain **Vercingetorix**—surrendering in defeat before Julius Caesar’s Roman legion.',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'DOSSIER',
      text: '"Now the \'Caesar\' crossing phrase makes sick sense. Whoever runs the ENS is styling himself as Vercingetorix reborn—and casting the whole European Union as Rome."',
      onDone: () => cb.onInspectVercingetorix(),
    },
  ];
}

export function buildLaPittFlyersDialogue(cb: OxxoDialogueCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'BARRACKS // LA PITT FLYERS',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'RECRUITMENT TABLE',
      text: 'Stacks of cheap printed flyers litter the table: *"FORGOTTEN BY PARIS? JOIN THE NEW GAUL. REPORT TO BITUITUS AT LA PITT — EAST SIDE COMBAT ZONE."*',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'DOSSIER',
      text: '"Bituitus isn’t just commanding hit squads—he’s farming fresh cannon fodder straight out of the East Side Combat Zone."',
      onDone: () => cb.onInspectLaPittFlyers(),
    },
  ];
}

export function buildBarracksRecruitDialogue(
  state: CampaignStateReader,
  cb: OxxoDialogueCallbacks,
): DialogueNode[] {
  const intelDone = Boolean(state.getFlag('oxxo.pingIntelExtracted'));
  return [
    {
      speaker: 'ENS RECRUIT',
      portrait: 'ens',
      mode: 'npc',
      freq: 'BARRACKS',
      text: '"You’ve got the Caesar word, so Ping cleared you—just keep your kit stowed. Bituitus pulled half of us out of La Pitt last week with promises of real credits and Shroud blessings. Place beats freezing in the East Side Combat Zone."',
      choices: [
        {
          label: '[AMBUSH ENS RECRUITS] Draw iron and clear the safe house!',
          badge: 'COMBAT',
          onSelect: () => cb.onAmbushBarracks(),
        },
        {
          label: intelDone
            ? '"Keep your head down, kid." (Keep cover)'
            : '"Right. Stay sharp." (Keep cover)',
          badge: 'UNDERCOVER',
        },
      ],
    },
  ];
}

export function buildPartyBanterDialogue(
  id: 'marcus' | 'skye' | 'houston',
  state: CampaignStateReader,
): DialogueNode[] {
  const trust = state.getFlag<string>('oxxo.houstonTrust', 'cautious');

  if (id === 'marcus') {
    if (!state.getFlag('oxxo.psychoDefeated')) {
      return [
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          text: 'Man, losing Kostika to the EU cops still burns—even if he practically begged for it. Let’s check inside OXXO and see if that loyalty card opens any doors.',
        },
      ];
    }
    return [
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        text: isBarracksResolved(state)
          ? 'Whole safe house tucked right behind a 30%-fresh-meat roller grill. Paris never stops surprising me. Looks like Mitch just pulled up outside.'
          : 'Ping’s hiding more than cheap coffee behind that partition wall. Either crack his "No-week Special" code or check the east alley door.',
      },
    ];
  }

  if (id === 'skye') {
    return [
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        text: state.getFlag('oxxo.pingIntelExtracted')
          ? '... (Skye’s fingers tighten on their headphones as the Shroud Old Gods are mentioned—feeling the faint pulse of Damian’s unfinished code beneath their temples.)'
          : '... (Skye watches the pink OXXO neon reflect in the wet glass, quiet as ever while keeping a subtle eye on Houston.)',
      },
    ];
  }

  // Houston
  if (trust === 'cooperative') {
    return [
      {
        speaker: 'HOUSTON [VERGE]',
        portrait: 'houston',
        mode: 'npc',
        text: 'East alley back door is right around the northeast corner if Ping stonewalls you. Keep me posted on what’s inside that back room.',
      },
    ];
  }
  if (trust === 'suspicious') {
    return [
      {
        speaker: 'HOUSTON [VERGE]',
        portrait: 'houston',
        mode: 'npc',
        text: 'Don’t worry, Pliskin—I’m keeping my distance just like you asked. Finish sweeping OXXO so we can get off this street.',
      },
    ];
  }
  return [
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'npc',
      text: 'Notice how that EU military convoy rolled right past an active ENS safe house without slowing down? Somebody high up wants them left alone.',
    },
  ];
}

export function buildMitchTaxiSpawnDialogue(
  cb: OxxoDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'ZHENGDRIVE TAXI',
      text: '"Pliskin—over here by the ZhengDrive. I just got off the wire with the last two contacts I trust at the DGSI. Come step aside with me... there’s something about the ENS—and why I’m really in Paris—you need to hear."',
      onDone: () => cb.onLaunchMitchDiscovery(),
    },
  ];
}

export function buildContextualMitchCodec(
  state: CampaignStateReader,
  phase: LevelPhase,
): DialogueNode[] {
  let text = 'Head inside OXXO and lean on Zhan Ping—that loyalty card should get his attention.';

  if (phase === 'combat') {
    if (state.getFlag<string>('oxxo.activeEncounter') === 'barracks') {
      text =
        'Use the metal bunks and partition doorway for cover! Sweep those ENS recruits clean out of the safe house.';
    } else {
      text =
        'Watch that Cyber-Psycho’s wrist gun! Keep the snack aisles between you and his three-round burst and drop him fast!';
    }
  } else if (!state.getFlag('oxxo.interrogationDone')) {
    text = 'Settle things with Houston on the curb first, then move into the OXXO storefront.';
  } else if (!state.getFlag('oxxo.psychoDefeated')) {
    text = 'Step into OXXO and see how Zhan Ping reacts to that loyalty card—stay sharp for trouble.';
  } else if (!state.getFlag('oxxo.barracksUnlocked') && !state.getFlag('oxxo.backDoorUnlocked')) {
    text =
      'Ask Ping for the "No-week Special" and read his Roman history hint carefully—or slip around to the east alley back door and breach.';
  } else if (!isBarracksResolved(state)) {
    text =
      'Search the hidden ENS barracks behind the store—check the painting on the north wall and any flyers on the table.';
  } else if (!state.getFlag('oxxo.pingIntelExtracted')) {
    text =
      'Go back to Zhan Ping at the counter and squeeze everything he knows about Vercingetorix, the Shroud, and Bituitus.';
  } else if (!state.getFlag('oxxo.completed')) {
    text =
      'I just pulled up outside by the ZhengDrive taxi. Come meet me on the curb—my DGSI contacts found something huge.';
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
