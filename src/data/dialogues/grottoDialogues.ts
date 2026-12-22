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
      text: 'Heavy rain needles the dark Seine behind you. Across the water, dizzying towers tower over nineteenth-century stone; beside the riverbank stairs, a menacing sign seals off the descent.',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: 'FREQ 140.85',
      text: 'Glad you made the drop in one piece, Pliskin. Welcome to The Grizzly Grotto. Come inside when you’re ready—Marcus is by the vending machine, and I’m in the back corner booth with Kostika.',
    },
  ];
}

export function buildContextualMitchCodec(
  state: CampaignStateReader,
  phase: LevelPhase,
): DialogueNode[] {
  let text = 'Take a look around the bar if you want, then come grab a seat at our corner booth when you’re ready to talk business.';

  if (phase === 'combat') {
    text =
      'Stay behind the tables and bar counter! Focus that ENS Psy-Mage before he charges another Shroud burst—and watch the lobby flanks!';
  } else if (phase === 'postcombat') {
    const damianDone = Boolean(state.getFlag('grotto.damianInspected'));
    const phoneDone = Boolean(state.getFlag('grotto.ensPhoneLooted'));
    if (!damianDone && !phoneDone) {
      text =
        'Bar’s clear. Check Damian’s body up on the DJ stage to see what he dumped into Skye—and grab that ENS assassin’s burner phone off the lobby floor.';
    } else if (!damianDone) {
      text =
        'Good pull on that burner phone. Now get up to the DJ stage and inspect Damian’s corpse—we need to know what hit Skye.';
    } else if (!phoneDone) {
      text =
        'Damian’s upload is lodged deep in Skye’s head... Grab the ENS assassin’s burner phone in the lobby so we know where these bastards are staging next.';
    } else {
      text = 'We have everything we need. Come talk to me so we can move out to Suites La Rosière.';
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
      speaker: 'GLITCHY VENDING MACHINE',
      portrait: 'system',
      mode: 'npc',
      freq: 'LOBBY',
      text: 'The bruised payment screen flickers violently under the blinding red graffiti-paint billboard ad.\n\n*BEEP-KRZZT!* "Have a very safe day, Iroquois!"',
      choices: [
        {
          label: 'Insert €75 for a Stim-Injector (+1 Stim [Q])',
          badge: '€75',
          disabledReason: (s) => (s.getCredits() < 75 ? 'Need €75' : null),
          onSelect: () => cb.onBuyStim(),
          next: [
            {
              speaker: 'GLITCHY VENDING MACHINE',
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
      speaker: 'LOBBY AD BILLBOARD',
      portrait: 'system',
      mode: 'narration',
      freq: 'ADVERTISEMENT',
      text: 'A poster-sized holo-billboard blasts blinding crimson light across the dim lobby as it reconfigures into a frantic ad for discounted neon graffiti paints. Every corner of the bar feels lit more by ads than actual lamps.',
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
      text: 'A strange smell hangs in the tiled air—an unmistakable mix of urine, shit, and gunpowder. One toilet struggles to refill and makes a loud metallic *clatter* inside the cistern tank.',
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
              text: 'Wrapped in an oiled rag beside two 6mm magazines floats a **Federated Arms Tech Assault II** Light Submachine Gun.\n\n*An updated version of the venerable Tech Assault I: larger clip, better auto fire, no melting. Honest.*',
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
      text: 'A heavy interior door seals off the bar owner’s private quarters. A cheap digital keypad blinks amber: **[LOW SECURITY KEYLOCK — DC 15]**.',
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
              text: '*Click-chirp!* Two pins bridged, zero alarm tripped. The door into the owner’s private living quarters slides open.',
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
      text: 'Posters try desperately to make the cramped room feel homely. Inside the battered smart fridge sit three packs of **Kibble**, plus another single-meal pack resting beside the small TV.\n\n*Kibble: A mass-produced nutrient that satisfies most requirements for sustenance, but tends to look, smell and taste like the dry pet food it takes its name from.*',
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
        text: 'Cramped bed wedged between concrete nightstands. You’ve already pocketed the Techscanner off the desk.',
      },
    ];
  }

  return [
    {
      speaker: 'OWNER’S BEDROOM DESK',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'BEDROOM',
      text: 'Wedged between concrete nightstands and a cramped bed sits a cluttered desk. Among overdue receipts lies a **Techscanner**—a small handheld microcomp with various I/O connectors and probes for diagnosing malfunctioning electronics and displaying internal schematics.',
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
      text: 'Sticky notes and overdue bills plaster the wall beside a dual-monitor PC wired to the Grizzly Grotto’s exterior cameras. On the grainy bridge feed, two unmarked black vans idle in the rain while hooded figures scan the front entrance.',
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
        speaker: 'OFFICE STORAGE CABINET',
        portrait: 'pliskin',
        mode: 'narration',
        freq: 'CARDLOCK',
        text: 'The cardlock cabinet sits empty save for the faded handwritten note: *"For when we can afford to drink this ourselves. – Dad"*',
      },
    ];
  }
  if (outcome === 'left') {
    return [
      {
        speaker: 'OFFICE STORAGE CABINET',
        portrait: 'pliskin',
        mode: 'narration',
        freq: 'CARDLOCK',
        text: 'The **Château Montrose 2070** bottle rests undisturbed beside the old note: *"For when we can afford to drink this ourselves. – Dad"*',
      },
    ];
  }

  return [
    {
      speaker: 'CARDLOCK CABINET [DC 15]',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'OWNER’S OFFICE',
      text: 'You crack the simple cardlock latch. Inside rests a dust-free vintage bottle of **Château Montrose 2070**—easily worth **€475 Credits** on the Paris black market.\n\nTucked beside the bottle is a worn, folded note: *"For when we can afford to drink this ourselves. – Dad"*',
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
          text: 'Jesus, that guy didn’t even hesitate—jammed a cable straight into the DJ’s head before those cultists lit him up. You alright, Pliskin?',
        },
      ];
    }
    return [
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        text: 'Ugh, thank god someone else showed up. This stupid vending machine won’t take my credstick and it keeps calling me "Iroquois" whenever I hit confirm. Mitch is over in the corner booth.',
      },
    ];
  }

  if (npcId === 'bartender') {
    if (phase === 'postcombat') {
      return [
        {
          speaker: 'BARTENDER',
          portrait: 'bartender',
          mode: 'npc',
          text: '*Peers cautiously over the scarred bar counter* "They shot up my floor... Tell me you guys are cleaning up the bodies before the Gendarmerie sweeps the bridge."',
        },
      ];
    }
    return [
      {
        speaker: 'BARTENDER',
        portrait: 'bartender',
        mode: 'npc',
        text: '*Barely glances up from his phone* "Synth-beer, bad whiskey, or quiet. Take your pick, pal. Just don’t bleed on the bar."',
      },
    ];
  }

  if (npcId === 'patron') {
    return [
      {
        speaker: 'QUIET PATRON',
        portrait: 'system',
        mode: 'narration',
        freq: 'BAR STOOL',
        text: 'A slumped regular nurses a warm glass of amber synth, staring straight through the sticky counter in silence.',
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
          text: '*Pressing both palms against their temples* "...My optics are throwing memory errors. Whatever that dying kid jacked into my port, it’s burning hot inside my head..."',
        },
      ];
    }
    return [
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        text: '*Nods softly over the turntables, keeping a calm ambient beat rolling beneath the neon rain* "Evening. Drinks are at the bar; Mitch’s table is in the far corner."',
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
          text: '*Grinning wildly, knuckles white around a fresh SCON inhaler* "HAHA! Did you see that?! Four cultists walked into a bar and didn’t walk back out!"',
        },
      ];
    }
    return [
      {
        speaker: 'KOSTIKA',
        portrait: 'kostika',
        mode: 'npc',
        text: '*Leaning way back in the booth* "Finally! Pliskin, right? Mitch says you used to drop out of planes for a living! Pull up a chair—this place is dead anyway!"',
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
        text: '*Holsters his sidearm without a crease out of place* "ENS hit squads operating openly in central Paris, a dying courier, and a live neural payload. Verge will definitely want eyes on whatever comes next."',
      },
    ];
  }
  return [
    {
      speaker: 'SHARP-SUITED STRANGER',
      portrait: 'houston',
      mode: 'npc',
      text: '*A composed man in an immaculate dark coat watches the bar over an untouched glass* "Don’t mind me. Just enjoying the music and observing the evening’s... atmosphere."',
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
      text: 'Ten years, Pliskin. You haven’t lost that tired look in your eyes. Sit down—Marcus, pull up.',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'CORNER BOOTH',
      text: 'I didn’t call you, Marcus, and Kostika out here for nostalgia. I came to France off the books—NYPD won’t touch this. A hacker named **Damian** supposedly "died" back in the States, then popped right back up in Paris.',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'CORNER BOOTH',
      text: 'Whatever he stumbled onto, a European psychic syndicate called **Equites Novi Saeculi**—ENS—has been sniffing around his trail in America too. I brought us to The Grizzly Grotto because I know Damian frequents this place—',
      onDone: () => cb.onStartAmbushCutscene(),
    },
  ];
}

export function buildPostSurgeAmbushDialogue(cb: GrottoDialogueCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'alert',
      freq: 'CORNER BOOTH',
      text: '*Draws a sleek corporate sidearm with practiced calm* "Name’s Houston—Verge Corporate Investigations. Looks like my quiet evening just got noisy. Keep their psy-mage off my flank!"',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'alert',
      freq: 'BARROOM AMBUSH',
      text: 'Damian’s down! ENS hit squad coming through the lobby—weapons hot, Pliskin!!',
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
      speaker: 'DAMIAN’S CORPSE // DJ STAGE',
      portrait: 'damian',
      mode: 'narration',
      freq: 'EVIDENCE',
      text: 'Damian lies slumped in a dark pool beside the stage speakers, neural interface cable still dangling from his wrist. A frantic status read flashes across the DJ console: **UNFINISHED BIO-TECH VIRUS // DESIGNATION: [REDACTED] // HOST: SKYE_NEURAL_PORT**.',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'DJ STAGE',
      text: '*Winces sharply* "He grabbed my collar, screamed \'don’t let them bury it\', and forced the upload before they opened fire. I can’t purge it—it’s eating through my local memory..."',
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
      text: 'Whatever Damian was building, he just shoved an unstable piece of it straight into Skye’s skull... Check the dead ENS assassins in the lobby—one of them dropped a burner phone. Let’s see where they came from.',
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
      text: 'ENCRYPTED ORDER FROM [BITUITUS]:\n"Confirm target Damian eliminated at The Grizzly Grotto. Cleanup squad moves on his apartment hideout at **Suites La Rosière** (opposite Arasake Noodle Soup) at **19:30**."',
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
      text: 'Suites La Rosière at 19:30—that’s less than an hour away! Before we roll out, get up to the DJ stage and check Damian’s body and Skye’s neural port.',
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
      text: 'That settles it. Damian’s unfinished virus is riding inside Skye’s neuralware, and the ENS cleanup squad is heading to Damian’s hideout at **Suites La Rosière** at 19:30.',
    },
    {
      speaker: 'MITCH',
      portrait: 'mitch',
      mode: 'npc',
      freq: 'DEBRIEF',
      text: 'I hired you, Marcus, and Kostika—not the DJ or that Verge suit—but like it or not, Skye’s carrying whatever Damian uploaded and Houston’s chasing the same ENS lead. You’re rolling together to **Suites La Rosière**. I’ll keep Codec 140.85 open and clean up here before the EU cops lock down the bridge. Move out!',
      onDone: () => cb.onFinishChapter(),
    },
  ];
}
