import type { CampaignStateReader, DialogueNode, LevelPhase } from '@/core/Types';

export interface GrottoDialogueCallbacks {
  onBuyStim: () => void;
  onLootSmg: () => void;
  onUnlockHouse: () => void;
  onEatKibble: () => void;
  onLootTechscanner: () => void;
  onInspectCctv: () => void;
  onTakeWine: () => void;
  onLeaveWine: () => void;
  onStartAmbushCutscene: () => void;
  onBeginFirefight: () => void;
  onFinishChapter: () => void;
}

export function buildGrottoArrivalDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'PARIS, 2083 // TUESDAY, 6:21 PM',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'SEINE BRIDGE',
      text: 'Heavy rain needles the dark Seine behind you. Across the water, dizzying megatowers loom over nineteenth-century stone; beside the riverbank stairs, a rusted sign seals off the descent.',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: 'FREQ 140.85',
      text: 'Glad you made the drop in one piece, Pliskin. Welcome to The Grizzly Grotto. Come inside when you’re ready—Marcus is over by the vending machine, and I’m in the back corner booth with Kostika.',
    },
  ];
}

export function buildContextualMitchCodec(
  state: CampaignStateReader,
  phase: LevelPhase,
): DialogueNode[] {
  let text =
    'Take a look around the bar if you want, then come grab a seat at our corner booth when you’re ready to talk business.';

  if (phase === 'combat') {
    text =
      'Stay behind the tables and bar counter! Focus that ENS Psy-Mage before he charges another Shroud burst—and watch the lobby flanks!';
  } else if (phase === 'postcombat') {
    const damianDone = Boolean(state.getFlag('grotto.damianInspected'));
    const phoneDone = Boolean(state.getFlag('grotto.ensPhoneLooted'));
    if (!damianDone && !phoneDone) {
      text =
        'Bar’s clear. Check Damian’s body up on the DJ stage and examine Skye—and grab that ENS assassin’s burner phone off the lobby floor.';
    } else if (!damianDone) {
      text =
        'Good pull on that burner phone. Now get up to the DJ stage, check Damian’s corpse, and examine Skye—we need to know what hit them.';
    } else if (!phoneDone) {
      text =
        'Damian’s upload is lodged deep in Skye’s head... Grab the ENS assassin’s burner phone in the lobby so we know where these bastards are staging next.';
    } else {
      text =
        'We have everything we need. Come talk to me so we can ditch Damian’s body and move out to Suites La Rosière.';
    }
  } else if (!state.getFlag('grotto.briefingDone')) {
    text =
      'Feel free to nose around the bar, bathroom, or back rooms—just don’t take all night. Meet me and Kostika at the corner booth when you’re ready for the briefing.';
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

export function buildVendingGagDialogue(
  _state: CampaignStateReader,
  cb: GrottoDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'ZETATECH VENDING MACHINE',
      portrait: 'system',
      mode: 'npc',
      freq: 'LOBBY',
      text: 'A battered Zetatech vending unit stocked with cheap snacks, hot and cold drinks, phone chargers, and condoms. Its bruised payment screen glitches violently.\n\n*BEEP-KRZZT!* "Have a very safe day, Iroquois!"',
      choices: [
        {
          label: 'Insert €75 for a Stim-Injector (+1 Stim [Q])',
          badge: '€75',
          disabledReason: (s) => (s.getCredits() < 75 ? 'Need €75' : null),
          onSelect: () => cb.onBuyStim(),
          next: [
            {
              speaker: 'ZETATECH VENDING MACHINE',
              portrait: 'system',
              mode: 'npc',
              freq: 'LOBBY',
              text: '*CLUNK-HISSSS!* "Thank you for your patronage, valued citizen. Have a very safe day, Iroquois!"',
            },
          ],
        },
        {
          label: '"How the hell does it know my name?" (Step back)',
          badge: 'LEAVE',
        },
      ],
    },
  ];
}

export function buildBillboardDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'ZHENGIO SMART SCREEN AD',
      portrait: 'system',
      mode: 'narration',
      freq: 'ADVERTISEMENT',
      text: 'Right beside the Zetatech vending machine, a blinding crimson smart screen blasts an unnerving commercial for ZhengIO’s latest body-augmentation line—a grinning model peeling off his own skin beneath flashing block letters: "TIRED OF YOUR MEAT?"',
    },
  ];
}

export function buildBathroomSmgDialogue(
  state: CampaignStateReader,
  cb: GrottoDialogueCallbacks,
): DialogueNode[] {
  if (state.getFlag('grotto.smgLooted')) {
    return [
      {
        speaker: 'UNISEX BATHROOM',
        portrait: 'pliskin',
        mode: 'narration',
        freq: 'STALL 2',
        text: 'The cistern still dribbles weakly, though at least it isn’t rattling anymore—now that you’ve rescued the Tech Assault II from its watery grave.',
      },
    ];
  }

  return [
    {
      speaker: 'UNISEX BATHROOM',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'STALL 2',
      text: 'A strange smell hangs in the tiled air—an unmistakable mix of urine, shit, and gunpowder. One toilet struggles to refill and makes a loud metallic clatter inside the cistern tank.',
      choices: [
        {
          label: 'Lift the porcelain cistern lid and reach inside.',
          badge: 'LOOT SMG [4]',
          onSelect: () => cb.onLootSmg(),
          next: [
            {
              speaker: 'WEAPON RECOVERED // SLOT [4]',
              portrait: 'system',
              mode: 'narration',
              freq: 'LOOT',
              text: 'Wrapped in an oiled rag beside two 6mm magazines floats a Federated Arms Tech Assault II Light Submachine Gun.\n\nAn updated version of the venerable Tech Assault I: larger clip, better auto fire, no melting. Honest.',
            },
          ],
        },
        {
          label: 'Leave the rattling toilet alone.',
        },
      ],
    },
  ];
}

export function buildHouseLockDialogue(
  state: CampaignStateReader,
  cb: GrottoDialogueCallbacks,
): DialogueNode[] {
  const hasScanner = Boolean(state.getFlag('grotto.techscannerLooted'));
  return [
    {
      speaker: 'OWNER’S HOUSE DOOR',
      portrait: 'system',
      mode: 'npc',
      freq: 'LOW SECURITY KEYLOCK [DC 15]',
      text: 'A heavy interior door seals off Axel’s private living quarters behind the bar. A cheap digital keypad blinks amber: [LOW SECURITY KEYLOCK — DC 15].',
      choices: [
        {
          label: hasScanner
            ? 'Slice the keylock using military bypass pins.'
            : 'Bypass the low-security keylock manually.',
          badge: 'UNLOCK',
          onSelect: () => cb.onUnlockHouse(),
          next: [
            {
              speaker: 'KEYLOCK BYPASSED',
              portrait: 'pliskin',
              mode: 'narration',
              freq: 'ACCESS GRANTED',
              text: 'Click-chirp! Two pins bridged, zero alarm tripped. The door into the owner’s private living quarters slides open.',
            },
          ],
        },
        {
          label: 'Leave it locked.',
        },
      ],
    },
  ];
}

export function buildKibbleDialogue(
  state: CampaignStateReader,
  cb: GrottoDialogueCallbacks,
): DialogueNode[] {
  const alreadyAte = Boolean(state.getFlag('grotto.kibbleEaten'));
  return [
    {
      speaker: 'SMART FRIDGE & TV SETUP',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'OWNER’S HOUSE',
      text: 'Posters try desperately to make the cramped room feel homely. Inside the battered smart fridge sit three packs of Kibble, plus another single-meal pack resting beside the small TV.\n\nKibble: A mass-produced nutrient that satisfies most requirements for sustenance, but tends to look, smell and taste like the dry pet food it takes its name from.',
      choices: alreadyAte
        ? [{ label: 'One mouthful of Kibble per night is plenty.' }]
        : [
            {
              label: 'Choke down a pack of Kibble (+10 HP)',
              badge: '+10 HP',
              onSelect: () => cb.onEatKibble(),
              next: [
                {
                  speaker: 'PLISKIN',
                  portrait: 'pliskin',
                  mode: 'narration',
                  freq: 'OWNER’S HOUSE',
                  text: 'Crunchy, salty, and distressingly reminiscent of dog biscuits—but it settles your stomach.',
                },
              ],
            },
            {
              label: 'Leave the Kibble for the owner.',
            },
          ],
    },
  ];
}

export function buildTechscannerDialogue(
  state: CampaignStateReader,
  cb: GrottoDialogueCallbacks,
): DialogueNode[] {
  if (state.getFlag('grotto.techscannerLooted')) {
    return [
      {
        speaker: 'OWNER’S BEDROOM',
        portrait: 'pliskin',
        mode: 'narration',
        freq: 'BEDROOM',
        text: 'Cramped bed wedged between concrete nightstands. You’ve already pocketed the Techscanner tool kit off the desk.',
      },
    ];
  }

  return [
    {
      speaker: 'OWNER’S BEDROOM DESK',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'BEDROOM',
      text: 'Wedged between concrete nightstands and a cramped bed sits a cluttered desk. Among overdue receipts lies a compact Tech Tool Kit & Techscanner—a handheld microcomp with I/O connectors and probes for diagnosing malfunctioning electronics and displaying internal schematics.',
      choices: [
        {
          label: 'Pocket the Techscanner (Logs Evidence & Aids Future Bypasses)',
          badge: 'LOOT',
          onSelect: () => cb.onLootTechscanner(),
          next: [
            {
              speaker: 'GEAR LOGGED // TECHSCANNER',
              portrait: 'system',
              mode: 'narration',
              freq: 'INVENTORY',
              text: 'Techscanner secured. Its diagnostic probes will make short work of cheap Paris mag-locks later tonight.',
            },
          ],
        },
        {
          label: 'Leave it on the desk.',
        },
      ],
    },
  ];
}

export function buildCctvDialogue(
  state: CampaignStateReader,
  cb: GrottoDialogueCallbacks,
): DialogueNode[] {
  const already = state.hasEvidence('grotto_cctv');
  return [
    {
      speaker: 'OWNER’S OFFICE // CCTV MONITOR',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'SURVEILLANCE',
      text: 'Sticky notes and overdue bills plaster the wall beside a dual-monitor PC wired to the Grizzly Grotto’s exterior cameras. On the grainy bridge feed, unmarked black vans idle in the rain while hooded figures scan the front entrance.',
      onEnter: () => {
        if (!already) cb.onInspectCctv();
      },
    },
  ];
}

export function buildWineCabinetDialogue(
  state: CampaignStateReader,
  cb: GrottoDialogueCallbacks,
): DialogueNode[] {
  const outcome = state.getFlag<string>('grotto.wineOutcome', 'unopened');
  if (outcome === 'taken') {
    return [
      {
        speaker: 'OFFICE SECURITY CABINET',
        portrait: 'pliskin',
        mode: 'narration',
        freq: 'CARDLOCK',
        text: 'The cardlock cabinet sits empty save for the faded handwritten note: "For when we can afford to drink this ourselves. – Dad"',
      },
    ];
  }
  if (outcome === 'left') {
    return [
      {
        speaker: 'OFFICE SECURITY CABINET',
        portrait: 'pliskin',
        mode: 'narration',
        freq: 'CARDLOCK',
        text: 'The Château Montrose 2070 bottle rests undisturbed beside the old note: "For when we can afford to drink this ourselves. – Dad"',
      },
    ];
  }

  return [
    {
      speaker: 'CARDLOCK SECURITY CABINET [DC 15]',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'OWNER’S OFFICE',
      text: 'You bypass the passcard latch—Axel keeps the card on his belt behind the bar. Inside rests a dust-free vintage bottle of Château Montrose 2070—easily worth €475 Credits on the Paris black market.\n\nTucked beside the bottle is a worn, folded note: "For when we can afford to drink this ourselves. – Dad"',
      choices: [
        {
          label: 'Take the Château Montrose 2070 (+€475 Eurocredits)',
          badge: '+€475',
          onSelect: () => cb.onTakeWine(),
          next: [
            {
              speaker: 'PLISKIN',
              portrait: 'pliskin',
              mode: 'narration',
              freq: 'OWNER’S OFFICE',
              text: 'You tuck the vintage bottle into your pack. Sentiment doesn’t buy ammo in 2083—though the note still leaves a bitter taste.',
            },
          ],
        },
        {
          label: 'Close the cabinet and leave it out of respect.',
          badge: 'LEAVE',
          onSelect: () => cb.onLeaveWine(),
          next: [
            {
              speaker: 'PLISKIN',
              portrait: 'pliskin',
              mode: 'narration',
              freq: 'OWNER’S OFFICE',
              text: 'You shut the cabinet softly and leave the bottle beside the note. Some things aren’t yours to fence.',
            },
          ],
        },
      ],
    },
  ];
}

export function buildGrottoNpcDialogue(
  npcId: 'marcus' | 'bartender' | 'patron' | 'skye' | 'kostika' | 'houston',
  phase: LevelPhase,
): DialogueNode[] {
  if (npcId === 'marcus') {
    if (phase === 'postcombat') {
      return [
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          text: '“Jesus, that flashbang nearly blinded me—and then Damian slammed straight into the DJ before those psychos lit him up. You alright, Pliskin?”',
        },
      ];
    }
    return [
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        text: '“Ugh, thank god someone else showed up. This stupid Zetatech machine won’t take my credstick, the screen next to it won’t stop screaming about ripping your meat off, and the dispenser keeps calling me ‘Iroquois’. Mitch is in the corner booth.”',
      },
    ];
  }

  if (npcId === 'bartender') {
    if (phase === 'postcombat') {
      return [
        {
          speaker: 'AXEL ASSELINEAU [BARTENDER]',
          portrait: 'bartender',
          mode: 'npc',
          text: 'Axel peers shakily over the scarred bar counter, clutching his passcard lanyard. “Mon dieu... they shot up my entire floor! Tell me you’re getting that dead kid out of here before the Gendarmerie locks down the bridge!”',
        },
      ];
    }
    return [
      {
        speaker: 'AXEL ASSELINEAU [BARTENDER]',
        portrait: 'bartender',
        mode: 'npc',
        text: '“What can I get you? Don’t mind the bar, real empty tonight.”',
        choices: [
          {
            label: '“What are the specials tonight?”',
            badge: 'DRINKS',
            next: [
              {
                speaker: 'AXEL ASSELINEAU [BARTENDER]',
                portrait: 'bartender',
                mode: 'npc',
                text: '“Specials tonight? Beer, Rum, Vodka. Keep it simple, yeah? Your friend in the corner booth already opened a tab.”',
              },
            ],
          },
          {
            label: '“Just looking around for now.”',
            badge: 'PASS',
          },
        ],
      },
    ];
  }

  if (npcId === 'patron') {
    return [
      {
        speaker: 'JULES',
        portrait: 'system',
        mode: 'npc',
        freq: 'BAR STOOL',
        text: 'A ramshackle man in a cheap rumpled suit with a battered briefcase and heavy five o’clock shadow hunches over the bar, drinking his sorrows away.\n\n[in French] “Laisse-moi en paix... (Leave me in peace.)” *glug*',
      },
    ];
  }

  if (npcId === 'skye') {
    if (phase === 'postcombat') {
      return [
        {
          speaker: 'SKYE',
          portrait: 'skye',
          mode: 'npc',
          text: 'Pressing both palms against their temples, Skye stares straight ahead. “...A progress bar hit 100% right across my HUD before he died. Whatever Damian just forced into my skull, it’s burning hot inside my memory...”',
        },
      ];
    }
    return [
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        text: 'DJ Skye nods calmly over the turntables, spinning an atmospheric set into the near-empty room. “Not every night can be a winner. Sometimes, a dead bar is the best you can get. Mitch’s table is over in the corner.”',
      },
    ];
  }

  if (npcId === 'kostika') {
    if (phase === 'postcombat') {
      return [
        {
          speaker: 'KOSTIKA',
          portrait: 'kostika',
          mode: 'npc',
          text: 'Grinning wildly with fresh syringes tucked into his coat, Kostika laughs over the smoke. “HAHA! Did you see that?! A flashbang, six cultists, and a corporate suit crashing the party—now THAT’S a night in Paris!”',
        },
      ];
    }
    return [
      {
        speaker: 'KOSTIKA',
        portrait: 'kostika',
        mode: 'npc',
        text: 'Leaning way back in the booth, Kostika eyes you up. “Finally! Pliskin, right? Mitch says you used to drop out of planes for a living! Pull up a chair—he’s got my pay on him.”',
      },
    ];
  }

  // Houston
  if (phase === 'postcombat') {
    return [
      {
        speaker: 'HOUSTON [VERGE]',
        portrait: 'houston',
        mode: 'npc',
        text: 'Holstering his sidearm without a crease out of place, Houston scans the fallen shooters. “Equites Novi Saeculi—usually they stay buried in the Combat Zones where corporate eyes go blind. I’ve been following this cell since the Eden Club, and they just executed your only lead right in front of us.”',
      },
    ];
  }
  return [
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'npc',
      text: '“I’ve been following those ENS recruits closely since the Eden Club. Looks like our trails just collided.”',
    },
  ];
}

export function buildMitchBriefingDialogue(cb: GrottoDialogueCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'CORNER BOOTH',
      text: '“Cosy place, huh? Trust me, this isn’t my preference in bar, either. I’ll explain in a second, lemme make sure everyone else is here. That’s right, Pliskin, two old guys aren’t gonna cut it this time around. We’re outside the law on this one so I needed the extra stopping power, so I got these two. Kostika and Marcus here are our squad buddies this time around—not exactly like old times, I know. Let’s get some drinks first, I don’t like dumping information with a dry mouth.”',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'CORNER BOOTH',
      text: 'Mitch slides a row of syringes across the table to Kostika. “As promised, the first of your pay.” Then he turns to you. “And to you, Pliskin—I figured you’d have trouble getting a gun into Europe, so I got you something.”',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'SIDEARM HANDOFF',
      text: 'With a heavy thud, Mitch sets a massive 12mm Colt AMT Model 2000 on the table—a brutal U.S. Army officer’s sidearm from the Central American wars. He blinks, chuckles, and pulls it back. “Oh whoops, looks like that’s my gun from back in the day. Here’s yours.” He replaces it with a much smaller, modest-looking Federated Arms X-9mm. “Wanna know something exciting? That barrel is custom. Fits a silencer.”',
    },
    {
      speaker: 'CASE PHOTOS // DAMIAN JOHNSON',
      portrait: 'damian',
      mode: 'narration',
      freq: 'CORNER BOOTH',
      text: 'Mitch spreads a stack of photographs across the booth: a mid-twenties, nerdish, slightly chubby, genuinely happy-looking young guy—family dinners, house parties, smiling arm-in-arm with a girlfriend.',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'BRIEFING',
      text: '“Now here’s the thing. Two months ago, this hacker type—Damian Johnson—commits suicide in his New York flat with no history of mental illness or depression. According to his family, three months prior Damian boasts to everyone that he’s landed a job with a huge top-secret research project. Plot twist: no record of employment with any of the notable mega-corps that operate in New York, and an empty bank account.”',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'BRIEFING',
      text: '“Official story? He lied about landing such a lucrative job and only did so to not fall out of grace with his very strict parents. He finds no luck getting a real job in the meantime and soon the bills start coming. Soon he has to choose between moving back with his parents and admitting his lie, or moving to an early grave. He chooses the latter. Case closed.” Mitch slides a grainy CCTV still from last weekend across the table. “So let me ask—what’s a dead man doing in Paris?”',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'BRIEFING',
      text: '“I never liked the way this investigation took place—far too quick, no finer detail. I mean this guy had skill, perfectly fine education, and sure, automation is a problem in every industry, but I.T.? That’s probably the safest job there is. Yet I can’t seem to get anyone higher up than me to re-open the case—what’s one more dead person in New York? That’s why I’m taking this into my hands personally. I think this is some kind of cover-up. I mean, ‘Top Secret Research Project’? Come on.”',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'BRIEFING',
      text: '“Hence. This bar. Apparently, this guy’s a regular...” Mitch freezes, eyes snapping toward the front entrance. “Oh shit, look alive. Speak of the devil.”',
    },
    {
      speaker: 'THE GRIZZLY GROTTO // ENTRANCE',
      portrait: 'damian',
      mode: 'narration',
      freq: 'NEW ARRIVAL',
      text: 'A man shuffles into the bar—bloodshot eyes, oily hair, utilitarian clothes hanging loosely off a frame that’s lost a concerning amount of weight since his apparent suicide. Clearly he hasn’t been taking care of himself.',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'alert',
      freq: 'MAIN BAR',
      text: '“Damian, right? We saved you a seat!”',
    },
    {
      speaker: 'DAMIAN JOHNSON',
      portrait: 'damian',
      mode: 'alert',
      freq: 'FLASHBANG',
      text: 'Damian’s eyes widen in pure shock. Before Mitch can even clear the table, he turns into a muttering, spasming mess—fumbling inside his jacket to rip out an ad-hoc device cobbled from circuit boards and wires—BANG!! A blinding white flash detonates across the Grizzly Grotto!',
      onDone: () => cb.onStartAmbushCutscene(),
    },
  ];
}

export function buildPostSurgeAmbushDialogue(cb: GrottoDialogueCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'SKYE // NEURAL HUD OVERRIDE',
      portrait: 'skye',
      mode: 'alert',
      freq: 'FORCED UPLOAD',
      text: 'Damian slams full-weight into DJ Skye as gunfire erupts from the lobby, clamping both hands to the sides of their skull!\n\n[Request Accepted. Transferring data 51.3%=======------------->100%.]\n\nThe progress bar burns across Skye’s optics—then Damian collapses to the floor, rapidly bleeding out and dead within moments.',
    },
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'alert',
      freq: 'WEST ENTRANCE FLANK',
      text: 'A sharp-suited corporate operative steps through the smoke directly behind the ENS gunmen with a sleek sidearm raised! “Name’s Houston—Verge Corporate Investigations! I’ve been tailing this ENS cell since the Eden Club—keep their psy-mage off my flank!”',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'alert',
      freq: 'BARROOM AMBUSH',
      text: '“Damian’s down! ENS hit squad coming through the lobby—weapons hot, Pliskin!!”',
      onDone: () => cb.onBeginFirefight(),
    },
  ];
}

export function buildDamianBodyDialogue(
  canFinishNow: boolean,
  cb: GrottoDialogueCallbacks,
): DialogueNode[] {
  const nodes: DialogueNode[] = [
    {
      speaker: 'DAMIAN JOHNSON // DJ STAGE',
      portrait: 'damian',
      mode: 'narration',
      freq: 'EVIDENCE',
      text: 'Damian Johnson lies motionless in a widening pool beside the stage speakers, ad-hoc flashbang shell charred at his belt and neural cable still dangling from his wrist. Across Skye’s DJ console flashes an unpurgeable trace: UNFINISHED BIO-TECH VIRUS // DESIGNATION: [REDACTED] // TRANSFER COMPLETE (100%).',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'DJ STAGE',
      text: 'Skye clutches both temples, breathing ragged. “He slammed right into me when they started shooting, grabbed my head, and dumped something straight into my neural port. I can’t delete it—it’s eating through my local memory...”',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'alert',
      freq: 'DJ STAGE',
      text: 'Mitch steps right into Skye’s space, jaw clenched and hand hovering near his holster. “Listen to me closely, DJ. Don’t even think about bolting out that door. Whatever Damian Johnson just buried inside your skull makes you those fanatics’ top priority—and the only lead left on my case. You’re coming with us whether you like it or not. Try running and we’re gonna have a real problem. Got it?”',
    },
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'npc',
      freq: 'MAIN BAR',
      text: '“Easy, detective. Those shooters were Equites Novi Saeculi—ENS. Radical European psychic syndicate; normally they stay deep inside Combat Zones where corporate eyes can’t follow. I’ve been tracking a group of their new recruits since the Eden Club attack, and they led me right through that front door.”',
    },
  ];

  if (canFinishNow) {
    nodes.push(...buildMitchDebriefNodes(cb));
  } else {
    nodes.push({
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'MAIN BAR',
      text: '“Check the dead ENS gunmen in the lobby—one of them dropped a burner phone. Let’s see where these bastards came from before we clean up this mess.”',
    });
  }

  return nodes;
}

export function buildEnsPhoneDialogue(
  canFinishNow: boolean,
  cb: GrottoDialogueCallbacks,
): DialogueNode[] {
  const nodes: DialogueNode[] = [
    {
      speaker: 'ENS ASSASSIN’S BURNER PHONE',
      portrait: 'ens',
      mode: 'npc',
      freq: 'DECRYPTED SMS',
      text: 'ENCRYPTED ORDER FROM [BITUITUS]:\n"Confirm target Damian eliminated at The Grizzly Grotto. Cleanup squad moves on his apartment hideout at Suites La Rosière (opposite Arasake Noodle Soup) at 19:30."',
    },
  ];

  if (canFinishNow) {
    nodes.push(...buildMitchDebriefNodes(cb));
  } else {
    nodes.push({
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'LOBBY',
      text: '“Suites La Rosière at 19:30—that’s less than an hour away! Get up to the DJ stage, inspect Damian’s corpse, and check what he forced into Skye’s head.”',
    });
  }

  return nodes;
}

export function buildMitchDebriefDialogue(cb: GrottoDialogueCallbacks): DialogueNode[] {
  return buildMitchDebriefNodes(cb);
}

function buildMitchDebriefNodes(cb: GrottoDialogueCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'DEBRIEF',
      text: '“That settles it. Damian’s unfinished virus is riding inside Skye’s neuralware, and the ENS cleanup squad is rolling onto Damian’s hideout at Suites La Rosière at 19:30.”',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'DEBRIEF',
      text: '“Marcus, Kostika—grab Damian’s body and get him out of sight behind the dumpster before Axel loses his nerve and dials the Gendarmerie. Skye’s coming with you, and like it or not, Verge suit Houston is chasing the same ENS lead. Pile into the car and hit Suites La Rosière before 19:30—I’ll stay on Codec 140.85!”',
      onDone: () => cb.onFinishChapter(),
    },
  ];
}
