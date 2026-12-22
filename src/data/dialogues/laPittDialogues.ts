import type { CampaignStateReader, DialogueNode, LevelPhase } from '@/core/Types';
import {
  FN_RAL_PRICE,
  MARKET_AMMO_PRICE,
  MARKET_STIM_PRICE,
  SUBDERMAL_ARMOR_BONUS_HP,
  SUBDERMAL_ARMOR_PRICE,
  canOpenHideoutTunnel,
  hasHideoutCodeOrOverride,
  hasHideoutLocation,
} from '@/levels/laPitt/laPittRules';

export interface LaPittDialogueCallbacks {
  onBuyFnRal: () => void;
  onBuyArmor: () => void;
  onBuyStim: () => void;
  onBuyAmmo: () => void;
  onGamble: (stake: number) => void;
  onSupplyEavesdrop: () => void;
  onSupplyBribe: (cost: number) => void;
  onStartSupplyAmbush: () => void;
  onTriggerRaveTrap: () => void;
  onStartMetroShakedown: () => void;
  onPayMetroShakedown: () => void;
  onDonateMetroClinic: (method: 'credits' | 'stims') => void;
  onClinicPatchUp: () => void;
  onLouisTrustEarned: (method: 'shakedown' | 'clinic' | 'marcus') => void;
  onMadameTraceCode: () => void;
  onUnlockTunnel: () => void;
  onEnterPenthouse: () => void;
  onStartBituitusBossFight: () => void;
  onBituitusConfessionLogged: () => void;
  onStartC208RpgClimax: () => void;
  onFireC208Rpg: () => void;
}

// =========================================================================
// OPENING CONVERSATION (VERBATIM FROM examples/episode5_marcus_pliskin.md)
// Plays in-world outside La Pitt's rainy alleyway entrance!
// =========================================================================

export function buildLaPittOpeningDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'LA PITT APPROACH // 9:35 PM',
      text: 'The rain hammers down on corrugated sheet metal as the Renegades follow the coordinates into a narrow alley on the eastern fringe. Well-dressed tourists hurry past parked luxury sedans while sleek corporate AV thrusters hum somewhere above the rooftops.',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“So, you’re a local, huh?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“Huh? Yeah, that’s right. Accent give it away?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“Actually, your accent isn’t very strong.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“Hah. American.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“Hah... You look on the rougher side, really don’t come out into the combat zone?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“… Maybe I’ll poke my head in to tag some places, but I prefer tagging the places where the military police will see it.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“Heh.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“But me and my gang avoid the Combat Zone. Nothing really there for us. The only people who live here are the ones who have to. Dangerous Folk. Desperate folk.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“Your gang?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“…”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      sfx: 'codec',
      text: '“Neo-Jacobins, they’re called. Small time, mostly petty crime. Definitely no ENS...”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“Hng. That’s right. We’ll become bigger though, for sure.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“You’re young, kid. Why waste your time chasing a prison cell?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“Telling me to get a job? Give me a break.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Technically, he has one. I’m paying him to guide us through this strange, strange land. Give him a chance, he’s a good kid, I believe that.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“I have a ‘real’ job, corpo. I work at a 7-11.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“Forget it. I don’t care.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“And you... your accent. You American too?”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“No... I’m Greek, actually.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“Not a very Greek name...”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“I’m very unconventional. And privacy-conscious. Come on, we have a job to do...”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '“Hmm....”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'NEAR LA PITT',
      text: '(Takes it all in.)',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Alright, focus up. Beyond that corner guard is La Pitt—a tax-free black market where the poorest scavengers and richest corporate criminals rub shoulders. Word is the ENS took over running it recently. Find out where Bituitus is holed up, gear up if you need heavy iron, and watch your backs.”',
    },
  ];
}

// =========================================================================
// SURFACE BLACK MARKET DIALOGUES
// =========================================================================

export function buildCornerGuardDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'LA PITT GATE GUARD',
      portrait: 'pitt_guard',
      mode: 'npc',
      freq: 'ALLEY CHECKPOINT',
      text: '“Keep the safety on while you’re browsing, tourist. Doesn’t matter if you walked in from the Combat Zone or dropped off one of those shiny AV pads up north—nobody draws iron in the bazaar unless they want the ENS breathing down their neck.”',
      choices: [
        {
          label: '“The ENS runs La Pitt now? I thought this place belonged to local gangs.”',
          badge: 'INTEL',
          next: [
            {
              speaker: 'LA PITT GATE GUARD',
              portrait: 'pitt_guard',
              mode: 'npc',
              freq: 'ALLEY CHECKPOINT',
              text: '“Used to. Then the gangs bled out and the ENS walked in with crisp eurobills and heavy rifles. Keep your head down. If you’re looking for old ghosts who remember who really owns what, try the Metro stairs down south—just watch your pockets around Louis’s rats.”',
            },
          ],
        },
        {
          label: '“Luxury AVs parked next to sheet metal. Real subtle.”',
          badge: 'OBSERVE',
          next: [
            {
              speaker: 'LA PITT GATE GUARD',
              portrait: 'pitt_guard',
              mode: 'npc',
              freq: 'ALLEY CHECKPOINT',
              text: '“Zero EU tariffs, zero customs logs, zero questions asked. You’d be amazed how fast rich bastards forget they’re afraid of the Combat Zone when they’re saving thirty percent on illicit chrome.”',
            },
          ],
        },
        {
          label: '“Got it. Moving through.”',
          next: [],
        },
      ],
    },
  ];
}

export function buildArmsDealerDialogue(
  state: CampaignStateReader,
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  const credits = state.getCredits();
  const hasRifle = state.hasWeapon('rifle_fn_ral');
  const choices: NonNullable<DialogueNode['choices']> = [];

  if (!hasRifle) {
    if (credits >= FN_RAL_PRICE) {
      choices.push({
        label: `Buy FN-RAL Battle Rifle [Slot 5] + 40 Rounds (€${FN_RAL_PRICE})`,
        badge: 'HEAVY IRON',
        onSelect: () => callbacks.onBuyFnRal(),
        next: [
          {
            speaker: 'BLACK MARKET ARMS DEALER',
            portrait: 'black_market_dealer',
            mode: 'npc',
            freq: 'HARDWARE STALL',
            text: '“Fine taste, soldier. 7.62mm NATO battle rifle, zero serials, fresh off an EU customs ‘mishap’. Press [5] when you want to punch straight through corporate armor.”',
          },
        ],
      });
    } else {
      choices.push({
        label: `FN-RAL Battle Rifle [Slot 5] — Need €${FN_RAL_PRICE} (Have €${credits})`,
        badge: 'LOW FUNDS',
        next: [
          {
            speaker: 'BLACK MARKET ARMS DEALER',
            portrait: 'black_market_dealer',
            mode: 'npc',
            freq: 'HARDWARE STALL',
            text: `“No credit lines in La Pitt, friend. Scrape together €${FN_RAL_PRICE}—try the dice table at the Tourist Lounge or shake down an ENS patrol—and the FN-RAL is yours.”`,
          },
        ],
      });
    }
  }

  if (credits >= MARKET_STIM_PRICE) {
    choices.push({
      label: `Buy Combat Stimpack (+1 Stim) — €${MARKET_STIM_PRICE}`,
      badge: 'MEDS',
      onSelect: () => callbacks.onBuyStim(),
      next: [
        {
          speaker: 'BLACK MARKET ARMS DEALER',
          portrait: 'black_market_dealer',
          mode: 'npc',
          freq: 'HARDWARE STALL',
          text: '“Military-grade trauma cocktail. Don’t ask which hospital truck it fell off.”',
        },
      ],
    });
  }

  if (credits >= MARKET_AMMO_PRICE) {
    choices.push({
      label: `Buy Full Heavy Ammo Crate (Refills All Unlocked Guns) — €${MARKET_AMMO_PRICE}`,
      badge: 'AMMO',
      onSelect: () => callbacks.onBuyAmmo(),
      next: [
        {
          speaker: 'BLACK MARKET ARMS DEALER',
          portrait: 'black_market_dealer',
          mode: 'npc',
          freq: 'HARDWARE STALL',
          text: '“Magazines topped off across the board. Go make some noise somewhere that isn’t my awning.”',
        },
      ],
    });
  }

  choices.push({
    label: '“Who’s supplying all this corporate ordnance to the ENS?”',
    badge: 'LORE',
    next: [
      {
        speaker: 'BLACK MARKET ARMS DEALER',
        portrait: 'black_market_dealer',
        mode: 'npc',
        freq: 'HARDWARE STALL',
        text: '“Name everyone whispers is Bituitus. Doesn’t wear robes or preach revolution—walks in wearing a sharp black leather jacket with a comm-piece humming in his ear, buys half a shipping container of rifles in clean wire transfers, and vanishes behind the northeast service yard. Nobody knows who signs *his* checks.”',
      },
    ],
  });

  choices.push({
    label: '“Just browsing.”',
    next: [],
  });

  return [
    {
      speaker: 'BLACK MARKET ARMS DEALER',
      portrait: 'black_market_dealer',
      mode: 'npc',
      freq: `TAX-FREE ARMS // BAL: €${credits}`,
      text: hasRifle
        ? '“Back for more 7.62mm or stims? That FN-RAL eats corporate kevlar for breakfast.”'
        : '“Step under the tarp, friend—rain’s terrible for blued steel. Looking for serious stopping power? I’ve got a clean FN-RAL Battle Rifle under the counter, plus fresh stims and full ammo crates. Zero EU VAT.”',
      choices,
    },
  ];
}

export function buildArmorDealerDialogue(
  state: CampaignStateReader,
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  const credits = state.getCredits();
  const hasArmor = Boolean(state.getFlag('laPitt.armorBought'));
  const choices: NonNullable<DialogueNode['choices']> = [];

  if (!hasArmor) {
    if (credits >= SUBDERMAL_ARMOR_PRICE) {
      choices.push({
        label: `Install Subdermal Kevlar Weave (+${SUBDERMAL_ARMOR_BONUS_HP} Max HP Permanently) — €${SUBDERMAL_ARMOR_PRICE}`,
        badge: 'UPGRADE',
        onSelect: () => callbacks.onBuyArmor(),
        next: [
          {
            speaker: 'STREET RIPPER & ARMORER',
            portrait: 'black_market_dealer',
            mode: 'npc',
            freq: 'CHROME STALL',
            text: `“Hold still—quick dermal anesthetic and micro-stitch weave... Done. That’s +${SUBDERMAL_ARMOR_BONUS_HP} Max HP permanently grafted under the skin. Even heavy rifle rounds will bruise before they punch through.”`,
          },
        ],
      });
    } else {
      choices.push({
        label: `Subdermal Kevlar Weave (+${SUBDERMAL_ARMOR_BONUS_HP} Max HP) — Need €${SUBDERMAL_ARMOR_PRICE} (Have €${credits})`,
        badge: 'LOW FUNDS',
        next: [
          {
            speaker: 'STREET RIPPER & ARMORER',
            portrait: 'black_market_dealer',
            mode: 'npc',
            freq: 'CHROME STALL',
            text: `“Quality ballistic weave costs €${SUBDERMAL_ARMOR_PRICE} cash. Come back when your credstick is heavier.”`,
          },
        ],
      });
    }
  }

  choices.push({
    label: '“Heard anything about Bituitus or an ENS hideout around here?”',
    badge: 'INTEL',
    next: [
      {
        speaker: 'STREET RIPPER & ARMORER',
        portrait: 'black_market_dealer',
        mode: 'npc',
        freq: 'CHROME STALL',
        text: '“Bituitus doesn’t live in sheet metal like the rest of us. Word is he’s got a private luxury pad overlooking the river tucked behind a locked service tunnel up northeast. You’ll need both the tunnel location and the rotating keypad code—try Louis and Madame down in the Metro, or watch the ENS supply guards east of the market.”',
      },
    ],
  });

  choices.push({
    label: '“Maybe later.”',
    next: [],
  });

  return [
    {
      speaker: 'STREET RIPPER & ARMORER',
      portrait: 'black_market_dealer',
      mode: 'npc',
      freq: `RIPPER STALL // BAL: €${credits}`,
      text: hasArmor
        ? '“That subdermal weave’s holding up nicely, huh? Keep yourself in one piece out there.”'
        : '“Rich execs fly in on those AV pads for anti-aging cocktails, but you look like a man who takes bullets for a living. I can lace military-grade Subdermal Kevlar right under your jacket—permanent +35 Max HP, installed in ten seconds flat.”',
      choices,
    },
  ];
}

export function buildTouristBarDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'SURFACE LOUNGE BARTENDER',
      portrait: 'black_market_dealer',
      mode: 'npc',
      freq: 'TOURIST LOUNGE',
      text: '“Synth-absinthe or real Scotch smuggled past Marseille? Half my stools tonight are corporate tourists slumming it off the AV pads, and the other half are mercs waiting for the midnight shift.”',
      choices: [
        {
          label: '“What’s the loud bass coming from that club in the southeast corner?”',
          badge: 'THE RAVE',
          next: [
            {
              speaker: 'SURFACE LOUNGE BARTENDER',
              portrait: 'black_market_dealer',
              mode: 'npc',
              freq: 'TOURIST LOUNGE',
              text: '“That’s ‘The Rave’. Word on the street is Bituitus’s crew uses the backroom as a dead-drop—though personally, any VIP invite in La Pitt that sounds too easy usually ends with four guns pointed at your spine.”',
            },
          ],
        },
        {
          label: '“Who’s running things down those Metro stairs?”',
          badge: 'METRO',
          next: [
            {
              speaker: 'SURFACE LOUNGE BARTENDER',
              portrait: 'black_market_dealer',
              mode: 'npc',
              freq: 'TOURIST LOUNGE',
              text: '“Louis—calls himself the Emperor of the Rats. Don’t laugh at the crown unless you want twenty street-kids slashing your tires. And across the tracks sits Madame—an old psychic who reads burner codes and bad luck better than any decker.”',
            },
          ],
        },
        {
          label: '“Keep pouring.”',
          next: [],
        },
      ],
    },
  ];
}

export function buildGamblingTableDialogue(
  state: CampaignStateReader,
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  const credits = state.getCredits();
  const choices: NonNullable<DialogueNode['choices']> = [];

  if (credits >= 100) {
    choices.push({
      label: 'Roll High-Stakes Street Dice — Wager €100 (Win +€150)',
      badge: '€100 BET',
      onSelect: () => callbacks.onGamble(100),
      next: [],
    });
  }
  if (credits >= 250) {
    choices.push({
      label: 'High-Roller VIP Table — Wager €250 (Win +€375)',
      badge: '€250 BET',
      onSelect: () => callbacks.onGamble(250),
      next: [],
    });
  }
  choices.push({
    label: 'Step away from the table.',
    next: [],
  });

  return [
    {
      speaker: 'STREET DICE CROUPIER',
      portrait: 'pitt_guard',
      mode: 'npc',
      freq: `HIGH-STAKES DICE // BAL: €${credits}`,
      text: '“Loaded chrome dice? Never in La Pitt, friend—strictly honest probability and desperate wallets! Roll a 7 or higher on two dice and take home 150% profit. Care to fund your next rifle?”',
      choices,
    },
  ];
}

export function buildLuxuryAvDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'AV LANDING PAD',
      text: '“Matte-carbon twin-turbine corporate AV parked thirty feet from corrugated scrap shacks. Diplomatic transponders scrubbed clean. This whole market exists because the EU’s wealthiest citizens need somewhere off the ledger to shop.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'AV LANDING PAD',
      text: '“And the ENS charges them landing fees to fund their war. Whole city’s rotten from the clouds down to the sewer.”',
    },
  ];
}

export function buildSupplyGuardsDialogue(
  state: CampaignStateReader,
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  const credits = state.getCredits();
  const locKnown = Boolean(state.getFlag('laPitt.supplyLocationKnown'));
  const choices: NonNullable<DialogueNode['choices']> = [];

  if (!locKnown) {
    choices.push({
      label: 'Eavesdrop from behind the crates while they unload manifests',
      badge: 'STEALTH',
      onSelect: () => callbacks.onSupplyEavesdrop(),
      next: [
        {
          speaker: 'ENS SUPPLY QUARTERMASTER',
          portrait: 'pitt_guard',
          mode: 'npc',
          freq: 'OVERHEARD',
          text: '“—yeah, Bituitus wants the champagne crates and the encryption blades routed straight through the Northeast Service Tunnel before ten. Don’t punch the keypad wrong again or the shutter locks down for an hour.”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'narration',
          freq: 'LEAD LOGGED',
          text: 'Location confirmed: Bituitus’s hideout lies behind the Northeast Service Tunnel. You still need the rotating keypad code—unless you grab their manifest datapad or get Madame to trace his burner.',
        },
      ],
    });
  }

  if (credits >= 300) {
    choices.push({
      label: 'Have Houston flash corporate credentials & bribe the quartermaster (€300)',
      badge: 'CORPO BRIBE',
      onSelect: () => callbacks.onSupplyBribe(300),
      next: [
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'SUPPLY DEPOT',
          text: '“Three hundred clean eurocredits says we’re late with a private Nano-freight drop for Bituitus and your boss won’t appreciate a delay. Give us the tunnel bay and today’s keypad PIN.”',
        },
        {
          speaker: 'ENS SUPPLY QUARTERMASTER',
          portrait: 'pitt_guard',
          mode: 'npc',
          freq: 'SUPPLY DEPOT',
          text: '“...Tch. Fine. Northeast Service Yard, reinforced shutter. Code’s 419-808. If he shoots you for interrupting his drink, you never saw me.”',
        },
      ],
    });
  }

  choices.push({
    label: 'Ambush the ENS Supply Patrol and seize their encrypted manifest',
    badge: 'COMBAT',
    onSelect: () => callbacks.onStartSupplyAmbush(),
    next: [
      {
        speaker: 'ENS SUPPLY GUARD',
        portrait: 'pitt_guard',
        mode: 'alert',
        freq: 'COMBAT',
        text: '“Hey—who the hell are you?! Eyes on hostiles in the cargo lane! Drop ’em!”',
      },
    ],
  });

  choices.push({
    label: 'Keep walking for now.',
    next: [],
  });

  return [
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'ENS SUPPLY PATROL',
      text: 'Three armed ENS logistics guards are checking luxury liquor cases and military ammo crates against a glowing tablet marked “B. — RIVERFRONT DELIVERY”.',
      choices,
    },
  ];
}

export function buildRaveEntryDialogue(
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'RAVE DOORMAN',
      portrait: 'pitt_guard',
      mode: 'npc',
      freq: 'THE RAVE // VIP TRAP',
      text: '“Looking for the man in the black leather jacket? Bituitus left word for four outsiders asking too many questions. Step inside past the bass line—he’s waiting in the backroom.”',
      choices: [
        {
          label: 'Push into "The Rave" (Smells like a trap—weapons ready)',
          badge: 'AMBUSH RISK',
          onSelect: () => callbacks.onTriggerRaveTrap(),
          next: [
            {
              speaker: 'RAVE ENFORCER CAPTAIN',
              portrait: 'pitt_guard',
              mode: 'alert',
              freq: 'THE RAVE',
              sfx: 'rave_bass',
              text: '“Seal the doors! Bituitus says these rats aren’t leaving the dance floor alive! Light ’em up!”',
            },
          ],
        },
        {
          label: '“Hard pass. Let’s check other leads first.”',
          next: [],
        },
      ],
    },
  ];
}

export function buildRaveClearedDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'THE RAVE',
      text: '“Ugh—my ears are ringing. Look at what the enforcer captain dropped: a magnetic Master Override Keycard stamped ‘NE SERVICE TUNNEL — EXECUTIVE ACCESS’!”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'THE RAVE',
      text: '“Bituitus set a trap to wipe us out and accidentally handed us the skeleton key to his front door. Let’s head to the Northeast Service Yard.”',
    },
  ];
}

export function buildTunnelKeypadDialogue(
  state: CampaignStateReader,
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  if (state.getFlag('laPitt.tunnelUnlocked')) {
    return [
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'narration',
        freq: 'SERVICE TUNNEL',
        text: 'The reinforced blast shutter stands open, revealing a quiet marble-lined elevator shaft humming toward the Seine riverfront. Ready to confront Bituitus?',
        choices: [
          {
            label: 'Enter the Service Tunnel — Confront Bituitus',
            badge: 'BOSS ZONE',
            onSelect: () => callbacks.onEnterPenthouse(),
            next: [],
          },
          {
            label: 'Stay in La Pitt to finish shopping / exploring first',
            next: [],
          },
        ],
      },
    ];
  }

  if (canOpenHideoutTunnel(state)) {
    const hasOverride = Boolean(state.getFlag('laPitt.raveOverrideLooted'));
    return [
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'narration',
        freq: 'SERVICE KEYPAD',
        text: hasOverride
          ? 'The magnetic Master Override Keycard from The Rave matches the keypad’s executive slot.'
          : 'You have both the Northeast Service Tunnel location and Bituitus’s rotating keypad PIN (419-808).',
        choices: [
          {
            label: hasOverride
              ? 'Swipe Master Override Keycard & Unlock Tunnel'
              : 'Enter Keypad PIN 419-808 & Unlock Tunnel',
            badge: 'UNLOCK',
            onSelect: () => callbacks.onUnlockTunnel(),
            next: [
              {
                speaker: 'SKYE',
                portrait: 'skye',
                mode: 'npc',
                freq: 'SERVICE TUNNEL',
                text: '“Green light. The blast shutter’s rolling up. Check your magazines and stims—whoever’s waiting at the end of this tunnel won’t talk quietly.”',
              },
            ],
          },
          {
            label: 'Wait—not ready yet.',
            next: [],
          },
        ],
      },
    ];
  }

  const hasLoc = hasHideoutLocation(state);
  const hasCode = hasHideoutCodeOrOverride(state);
  let statusLine =
    'A military-grade keypad seals this unmarked service hatch. You don’t know where it leads or the rotating 6-digit PIN.';
  if (hasLoc && !hasCode) {
    statusLine =
      'This is definitely Bituitus’s Northeast Service Tunnel—but the keypad demands a rotating 6-digit PIN. Have Madame in the Metro trace Bituitus’s burner number, intercept the ENS Supply Patrol, or raid The Rave for an override card.';
  } else if (!hasLoc && hasCode) {
    statusLine =
      'You have keypad code 419-808, though you haven’t confirmed this unmarked hatch is Bituitus’s hideout yet. Speak with Louis in the Metro or check the ENS Supply Patrol to confirm.';
  }

  return [
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'LOCKED KEYPAD',
      text: statusLine,
    },
  ];
}

// =========================================================================
// METRO UNDERBELLY DIALOGUES (LOUIS, SHAKEDOWN, CLINIC, MADAME)
// =========================================================================

export function buildLouisDialogue(
  state: CampaignStateReader,
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  const alreadyTrusted = Boolean(state.getFlag('laPitt.louisLocationKnown'));

  if (alreadyTrusted) {
    return [
      {
        speaker: 'LOUIS // EMPEROR OF THE RATS',
        portrait: 'louis',
        mode: 'npc',
        freq: 'COURT OF THE RATS',
        text: '“Bituitus hides like a fat banker behind the Northeast Service Yard up top—marble floors, champagne, overlooking the Seine while the city starves. Take him down for Eric, for the rats, and for what’s left of Paris. And if you need the tunnel PIN, go see Madame across the tracks.”',
      },
    ];
  }

  const shakedownCleared = Boolean(state.getFlag('laPitt.metroShakedownCleared'));
  const clinicHelped = Boolean(state.getFlag('laPitt.metroClinicHelped'));
  const choices: NonNullable<DialogueNode['choices']> = [];

  if (shakedownCleared) {
    choices.push({
      label: '“We already ran the ENS tax collectors off your East Platform.”',
      badge: 'EARNED RESPECT',
      onSelect: () => callbacks.onLouisTrustEarned('shakedown'),
      next: buildLouisCanonLoreSpeech(),
    });
  } else if (clinicHelped) {
    choices.push({
      label: '“We stocked your Outcast Clinic down on the South Platform.”',
      badge: 'MERCY',
      onSelect: () => callbacks.onLouisTrustEarned('clinic'),
      next: buildLouisCanonLoreSpeech(),
    });
  } else {
    choices.push({
      label: 'Let Marcus vouch for the crew as a Paris street-kid (Neo-Jacobins)',
      badge: 'MARCUS VOUCH',
      onSelect: () => callbacks.onLouisTrustEarned('marcus'),
      next: [
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'COURT OF THE RATS',
          text: '“Yo, Your Majesty—Marcus, Neo-Jacobins, east side tags. We don’t work for EU badges and we sure as hell don’t work for the ENS. These folks bled at the Grizzly Grotto trying to stop whatever those psychic fanatics are cooking.”',
        },
        {
          speaker: 'LOUIS // EMPEROR OF THE RATS',
          portrait: 'louis',
          mode: 'npc',
          freq: 'COURT OF THE RATS',
          text: '“Heh... Neo-Jacobins? Little spray-paint kids tagging Garrison vans? Alright, kid—you’ve got guts walking down into my tunnel without an AV escort. Listen close, then.”',
        },
        ...buildLouisCanonLoreSpeech(),
      ],
    });
    choices.push({
      label: '“Tell me what your people need down here first.”',
      badge: 'HELP METRO',
      next: [
        {
          speaker: 'LOUIS // EMPEROR OF THE RATS',
          portrait: 'louis',
          mode: 'npc',
          freq: 'COURT OF THE RATS',
          text: '“Two things bleed my court dry: ENS thugs shaking down our ration depot on the East Platform, and an empty medicine cabinet at the Makeshift Clinic across the bridge. Fix either one—and Louis owes you a royal debt.”',
        },
      ],
    });
  }

  choices.push({
    label: '“We’ll be back.”',
    next: [],
  });

  return [
    {
      speaker: 'LOUIS // EMPEROR OF THE RATS',
      portrait: 'louis',
      mode: 'npc',
      freq: 'MÉTRO UNDERBELLY',
      text: '“Well, well... crisp American boots splashing through my damp kingdom. I am Louis, Emperor of the Rats. Everyone up on the street thinks the ENS built La Pitt—they don’t know a damn thing. Why should I share royal intelligence with armed strangers?”',
      choices,
    },
  ];
}

function buildLouisCanonLoreSpeech(): DialogueNode[] {
  return [
    {
      speaker: 'LOUIS // EMPEROR OF THE RATS',
      portrait: 'louis',
      mode: 'npc',
      freq: 'LA PITT HISTORY',
      text: '“Before the ENS ever showed their faces here, La Pitt was ours—a dozen street gangs trading tax-free out of sight of Brussels. Then the EU military started bombing the Combat Zone with air-strikes whenever the gangs got too loud.”',
    },
    {
      speaker: 'LOUIS // EMPEROR OF THE RATS',
      portrait: 'louis',
      mode: 'npc',
      freq: 'LA PITT HISTORY',
      text: '“Eric Dupond—the kingpin who tried to keep the peace—got tangled up in that whole Joy de Bolle disaster at the Eden Club. Once Dupond fell apart, the gangs tore each other to pieces.”',
    },
    {
      speaker: 'LOUIS // EMPEROR OF THE RATS',
      portrait: 'louis',
      mode: 'npc',
      freq: 'CAESAR’S EMPIRE',
      text: '“That’s when Vercingetorix’s fanatics rolled in. Talking about tearing down ‘Caesar’s Empire’—the whole EU federation—while their pragmatic fixer Bituitus quietly turned La Pitt into an off-the-books corporate war chest. Luxury AVs up top, starving rats down here.”',
    },
    {
      speaker: 'LOUIS // EMPEROR OF THE RATS',
      portrait: 'louis',
      mode: 'npc',
      freq: 'HIDEOUT LOCATION',
      text: '“You want Bituitus? Don’t bother with that trap club ‘The Rave’. His private elevator is disguised behind the reinforced service shutter in the Northeast Yard up on the surface. Get the rotating PIN from Madame across the bridge, and give the bastard my regards.”',
    },
  ];
}

export function buildMetroShakedownDialogue(
  state: CampaignStateReader,
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  const credits = state.getCredits();
  const choices: NonNullable<DialogueNode['choices']> = [
    {
      label: 'Draw weapons and drive the ENS collectors off the platform',
      badge: 'COMBAT',
      onSelect: () => callbacks.onStartMetroShakedown(),
      next: [
        {
          speaker: 'ENS TAX COLLECTOR',
          portrait: 'pitt_guard',
          mode: 'alert',
          freq: 'EAST PLATFORM',
          text: '“Outsiders interfering with ENS tithes?! Break their legs and take the rations anyway!”',
        },
      ],
    },
  ];

  if (credits >= 250) {
    choices.push({
      label: 'Pay off the Metro’s €250 extortion quota so they leave peacefully',
      badge: 'PAY €250',
      onSelect: () => callbacks.onPayMetroShakedown(),
      next: [
        {
          speaker: 'ENS TAX COLLECTOR',
          portrait: 'pitt_guard',
          mode: 'npc',
          freq: 'EAST PLATFORM',
          text: '“Heh... clean credstick. Smart move, stranger. Keep your rations for one more week, sewer rats. We’re moving out.”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'narration',
          freq: 'METRO PLATFORM',
          text: 'The ENS collectors clear out. Louis will definitely want to hear about this.',
        },
      ],
    });
  }

  choices.push({
    label: 'Step back for now.',
    next: [],
  });

  return [
    {
      speaker: 'ENS TAX COLLECTOR',
      portrait: 'pitt_guard',
      mode: 'npc',
      freq: 'RATION DEPOT',
      text: '“Ten percent of every crate goes to the revolution, old man! You think the ENS keeps EU patrol drones out of La Pitt for charity?!”',
      choices,
    },
  ];
}

export function buildMetroClinicDialogue(
  state: CampaignStateReader,
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  const credits = state.getCredits();
  const stims = state.getStims();
  const helped = Boolean(state.getFlag('laPitt.metroClinicHelped'));
  const choices: NonNullable<DialogueNode['choices']> = [];

  if (!helped) {
    if (credits >= 200) {
      choices.push({
        label: 'Donate €200 for antibiotics and trauma bandages (Earns Louis’s trust)',
        badge: 'MERCY €200',
        onSelect: () => callbacks.onDonateMetroClinic('credits'),
        next: [
          {
            speaker: 'OUTCAST CLINIC MEDIC',
            portrait: 'skye',
            mode: 'npc',
            freq: 'METRO CLINIC',
            text: '“Two hundred euros... that buys clean IV bags for a month down here. Thank you! I’ll send word straight to Louis—he never forgets a friend of the clinic.”',
          },
        ],
      });
    }
    if (stims >= 2) {
      choices.push({
        label: 'Donate 2 Combat Stims to the clinic (Earns Louis’s trust)',
        badge: '2 STIMS',
        onSelect: () => callbacks.onDonateMetroClinic('stims'),
        next: [
          {
            speaker: 'OUTCAST CLINIC MEDIC',
            portrait: 'skye',
            mode: 'npc',
            freq: 'METRO CLINIC',
            text: '“Real trauma stims?! You just saved three kids from septic shock. Tell Louis what you did—he’ll give you anything you ask.”',
          },
        ],
      });
    }
  } else {
    choices.push({
      label: 'Ask the medic to patch up your scrapes (Free Heal)',
      badge: 'HEAL',
      onSelect: () => callbacks.onClinicPatchUp(),
      next: [
        {
          speaker: 'OUTCAST CLINIC MEDIC',
          portrait: 'skye',
          mode: 'npc',
          freq: 'METRO CLINIC',
          text: '“Least I can do after what you gave us. Fresh gauze and antiseptic—stay alive up there.”',
        },
      ],
    });
  }

  choices.push({
    label: '“Take care of them.”',
    next: [],
  });

  return [
    {
      speaker: 'OUTCAST CLINIC MEDIC',
      portrait: 'skye',
      mode: 'npc',
      freq: 'OUTCAST WARD',
      text: helped
        ? '“The shelves are stocked thanks to you. Need a quick stitch-up before heading back to the surface?”'
        : '“We’re down to boiled rags and expired painkillers while Trauma Team AVs scream overhead for millionaires. If you can spare €200 or a pair of combat stims, Louis’s whole court will be in your debt.”',
      choices,
    },
  ];
}

export function buildMadameDialogue(
  state: CampaignStateReader,
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  const alreadyTraced = Boolean(state.getFlag('laPitt.madameCodeTraced'));

  if (alreadyTraced) {
    return [
      {
        speaker: 'MADAME',
        portrait: 'madame',
        mode: 'npc',
        freq: 'SHROUD SANCTUARY',
        text: '“The digits have not changed yet, soldier: 4-1-9-8-0-8. And keep the girl close—when the storm breaks over the river tonight, the Shroud will not forgive hesitation.”',
      },
    ];
  }

  return [
    {
      speaker: 'MADAME',
      portrait: 'madame',
      mode: 'npc',
      freq: 'SHROUD SANCTUARY',
      sfx: 'psy_charge',
      text: '“Sit still... do not reach for your holsters. The candles flicker because the girl behind you carries a screaming wire inside her skull.”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'SHROUD SANCTUARY',
      text: '“You can... feel Damian’s virus?”',
    },
    {
      speaker: 'MADAME',
      portrait: 'madame',
      mode: 'npc',
      freq: 'SHROUD SANCTUARY',
      text: '“Since the Incursion in ’60, the Shroud bleeds through silicon just as easily as bone. What sits in your wetware is not merely a virus, child—it is a leash meant to strangle a waking god. And the ENS knows it is here.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'SHROUD SANCTUARY',
      text: '“We’re tracking a fixer named Bituitus. We pulled his burner number out of an OXXO safe house, and we need into his hideout tonight.”',
    },
    {
      speaker: 'MADAME',
      portrait: 'madame',
      mode: 'npc',
      freq: 'SHROUD SANCTUARY',
      sfx: 'psy_blast',
      text: '“Give me the burner... ah. Cold marble. Tall windows over black water. A man who once scrubbed floors listening to rich men’s minds, now terrified of the corporate giants paying his rent... Six digits echo off his keypad: 4-1-9-8-0-8.”',
      onDone: () => callbacks.onMadameTraceCode(),
    },
    {
      speaker: 'MADAME',
      portrait: 'madame',
      mode: 'npc',
      freq: 'SHROUD SANCTUARY',
      text: '“Take his PIN, Iroquois Pliskin. And beware a pale shadow standing where no human foot should rest—the river is already waiting for you.”',
    },
  ];
}

// =========================================================================
// BITUITUS PENTHOUSE: PARLEY, PHASE 2, CONFESSION & C208 ON-WATER RPG CLIMAX
// =========================================================================

export function buildBituitusParleyDialogue(
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'BITUITUS',
      portrait: 'bituitus',
      mode: 'npc',
      freq: 'RIVERFRONT PENTHOUSE',
      text: '“Ah. Close the service door behind you—the rain ruins Italian marble. So you’re the four irritants who tore through Damian’s apartment and Zhan Ping’s shop. Care for champagne? The view of the Seine is magnificent before curfew.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'RIVERFRONT PENTHOUSE',
      text: '“Luxury penthouse right beside a Combat Zone slum. You’re Bituitus—the ENS’s financier.”',
    },
    {
      speaker: 'BITUITUS',
      portrait: 'bituitus',
      mode: 'npc',
      freq: 'RIVERFRONT PENTHOUSE',
      text: '“I prefer ‘pragmatist’. Vercingetorix supplies the sermons and the fire; I supply the rifles, the wire transfers, and the real estate. Funny story—years ago I worked as a janitor at a Manhattan hedge fund. Mopping floors while my psychic talent let me hear every sneering thought inside my boss Jack’s head. ‘Knock, knock...’ he’d joke while stepping over my bucket.”',
    },
    {
      speaker: 'BITUITUS',
      portrait: 'bituitus',
      mode: 'npc',
      freq: 'RIVERFRONT PENTHOUSE',
      text: '“Now I own the penthouse, and the world’s largest balance sheets pay *me* to keep the gears turning. Let’s be adults: hand over the DJ with Damian’s payload, walk out with ten thousand clean eurocredits each, and forget you ever heard the word Athena.”',
      choices: [
        {
          label: '“Keep your blood money. Who’s funding the ENS, and what is PROJECT: Athena?”',
          badge: 'REFUSE',
          onSelect: () => callbacks.onStartBituitusBossFight(),
          next: [
            {
              speaker: 'BITUITUS',
              portrait: 'bituitus',
              mode: 'alert',
              freq: 'BOSS ENGAGEMENT',
              text: '“Unprofessional to the bitter end! Security—clean these amateurs off my marble, and leave the girl’s head intact!”',
            },
          ],
        },
        {
          label: '“Knock, knock, Bituitus. Time’s up.”',
          badge: 'DRAW IRON',
          onSelect: () => callbacks.onStartBituitusBossFight(),
          next: [
            {
              speaker: 'BITUITUS',
              portrait: 'bituitus',
              mode: 'alert',
              freq: 'BOSS ENGAGEMENT',
              text: '“Hah! Cute! Let’s see how fast an American dinosaur dances against corporate firepower and the Shroud!”',
            },
          ],
        },
      ],
    },
  ];
}

export function buildBituitusPhase2Dialogue(): DialogueNode[] {
  return [
    {
      speaker: 'BITUITUS',
      portrait: 'bituitus',
      mode: 'alert',
      freq: 'PHASE 2 // SHROUD OVERLOAD',
      sfx: 'boss_phase',
      text: '“Enough of this! You want the ugly side of the balance sheet?! Ceiling turret ONLINE—breachers, flank the tunnel! Let’s see you breathe when the Shroud tears this room apart!”',
    },
  ];
}

export function buildBituitusConfessionDialogue(
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'BITUITUS',
      portrait: 'bituitus',
      mode: 'npc',
      freq: 'DEFEATED',
      text: '“Ghhk—! Hold fire! Hold your fire! Look at my jacket... ruined. Alright, soldier—you beat the fixer. You want the truth behind the ENS? Fine. Take it. Let it crush you instead of me.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'INTERROGATION',
      text: '“Talk fast. Who’s paying for your army, what is PROJECT: Athena, and where is Vercingetorix?”',
    },
    {
      speaker: 'BITUITUS',
      portrait: 'bituitus',
      mode: 'alert',
      freq: 'NANODIGITAL REVEAL',
      text: '“NanoDigital. Yeah—*the* NanoDigital. Largest megacorp on planet Earth. They’ve been quietly bankrolling the ENS from the very beginning—weapons, credits, black-budget freight, every drop of champagne on that bar.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'RIVERFRONT PENTHOUSE',
      text: '“Wait—an American megacorp is funding anti-EU psychic terrorists?! Why the hell would NanoDigital want Paris burning?!”',
    },
    {
      speaker: 'BITUITUS',
      portrait: 'bituitus',
      mode: 'npc',
      freq: 'PROJECT: ATHENA',
      text: '“Ask their boardroom, kid—I just cashed the checks! And they didn’t stop at guns. NanoDigital handed Vercingetorix access to PROJECT: Athena. It’s a super AI—real pre-Stagnation level, maybe beyond anything humanity’s built in twenty years. I don’t know the code under its hood, only that Damian died trying to kill it.”',
    },
    {
      speaker: 'BITUITUS',
      portrait: 'bituitus',
      mode: 'alert',
      freq: 'NOTRE DAME // MIDNIGHT',
      text: '“And if you’re thinking of stopping him, you’re already out of time. Vercingetorix is staging a massive attack with Athena tonight—at Cathédrale Notre-Dame. Midnight sharp. When the bells strike twelve, Paris—”',
      onDone: () => callbacks.onBituitusConfessionLogged(),
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'RIVERFRONT PENTHOUSE',
      text: '“Wait... Bituitus—what are you staring at?”',
    },
    {
      speaker: 'BITUITUS',
      portrait: 'bituitus',
      mode: 'alert',
      freq: 'PANORAMIC GLASS',
      text: '“Outside... look out over the Seine! Who the hell—HOW is someone standing ON THE WATER—?!”',
      onDone: () => callbacks.onStartC208RpgClimax(),
    },
  ];
}

export function buildC208RiverRpgDialogue(
  callbacks: LaPittDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: '???',
      portrait: 'c208_poncho',
      mode: 'alert',
      freq: 'SEINE RIVER SURFACE',
      text: '...',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'alert',
      freq: 'PANORAMIC GLASS',
      text: '“Grey rain poncho—from Place de l’Est! She’s standing right on top of the Seine—SHE’S GOT AN RPG! HIT THE DECK!!”',
      onDone: () => callbacks.onFireC208Rpg(),
    },
  ];
}

// =========================================================================
// PARTY BANTER & CONTEXTUAL MITCH CODEC (140.85)
// =========================================================================

export function buildPartyBanterDialogue(
  memberId: 'marcus' | 'skye' | 'houston',
  state: CampaignStateReader,
  zoneId: string,
): DialogueNode[] {
  const ready = canOpenHideoutTunnel(state);

  if (memberId === 'marcus') {
    if (zoneId === 'la_pitt_metro') {
      return [
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'MÉTRO UNDERBELLY',
          text: '“Man, smells like wet rust and twenty years of bad luck down here. Keep your cool with Louis—street respect goes further down here than flashing cash.”',
        },
      ];
    }
    if (zoneId === 'bituitus_penthouse') {
      return [
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'PENTHOUSE',
          text: '“Check out that glass wall overlooking the Seine... dude really lives like a billionaire fifty meters from a slum. Ready when you are, Pliskin.”',
        },
      ];
    }
    return [
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'LA PITT',
        text: ready
          ? '“We’ve got everything we need for that Northeast Service Tunnel. Hit the Arms Stall first if you want that FN-RAL before we kick Bituitus’s door in!”'
          : '“Sleek corporate AVs parked right next to rusty sheet metal... wild place. Let’s check out those Metro stairs down south or snoop around the ENS supply guards.”',
      },
    ];
  }

  if (memberId === 'skye') {
    if (zoneId === 'la_pitt_metro') {
      return [
        {
          speaker: 'SKYE',
          portrait: 'skye',
          mode: 'npc',
          freq: 'MÉTRO UNDERBELLY',
          text: state.getFlag('laPitt.madameCodeTraced')
            ? '“‘A leash meant to strangle a waking god’... Madame saw right into the code inside my head. Whatever Athena is, we have to get answers out of Bituitus.”'
            : '“There’s a strange hum coming from that candlelit alcove on the south platform... almost like the virus in my head is resonating with someone over there.”',
        },
      ];
    }
    return [
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        freq: 'LA PITT',
        text: ready
          ? '“Bituitus is right behind that northeast shutter. Stay close—I’ve got your back if his guards rush us.”'
          : '“The bass from that club southeast is making my temples throb, and there’s something heavy waiting down in the Metro. Let’s be thorough before we confront Bituitus.”',
      },
    ];
  }

  // Houston
  if (zoneId === 'la_pitt_metro') {
    return [
      {
        speaker: 'HOUSTON',
        portrait: 'houston',
        mode: 'npc',
        freq: 'MÉTRO UNDERBELLY',
        text: '“Underground courts and psychic readers... not exactly corporate protocol, Pliskin, yet half the intelligence in Paris still passes through tunnels like this.”',
      },
    ];
  }
  return [
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'LA PITT',
      text: ready
        ? '“Bituitus is a pragmatic man—which means he’ll have elite security and an automated fallback inside that penthouse. Make sure your armor and rifle magazines are topped off.”'
        : '“Look at the AV pads up north. Corporate executives flying straight into an ENS-run black market to dodge EU taxes. Follow the supply chain—either through the Metro or those ENS quartermasters.”',
    },
  ];
}

export function buildContextualMitchCodec(
  state: CampaignStateReader,
  phase: LevelPhase,
  zoneId: string,
): DialogueNode[] {
  if (phase === 'combat' && zoneId === 'bituitus_penthouse') {
    return [
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        sfx: 'codec',
        text: '“Use those marble pillars against Bituitus’s Shroud shockwaves, Pliskin! Watch the ceiling laser turret if he triggers his security override—keep moving and wear him down!”',
      },
    ];
  }

  if (phase === 'combat') {
    return [
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        sfx: 'codec',
        text: '“Stay behind cover and dash out of flanking lines! Drop those ENS enforcers and grab whatever keycards or manifests they’re carrying!”',
      },
    ];
  }

  if (zoneId === 'bituitus_penthouse') {
    return [
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        sfx: 'codec',
        text: '“Signal’s crystal clear near the riverfront glass. Bituitus is a businessman first—hear what he slips, then take him down and squeeze out who’s bankrolling the ENS!”',
      },
    ];
  }

  if (canOpenHideoutTunnel(state)) {
    return [
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        sfx: 'codec',
        text: '“You’ve got a live route into Bituitus’s Northeast Service Tunnel! Stop by the surface black-market stalls for that FN-RAL battle rifle or subdermal armor weave if you’ve got the euros, then breach the hatch.”',
      },
    ];
  }

  const hasLoc = hasHideoutLocation(state);
  const hasCode = hasHideoutCodeOrOverride(state);
  if (hasLoc && !hasCode) {
    return [
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        sfx: 'codec',
        text: '“Okay, we know Bituitus’s hideout is behind the Northeast Service Tunnel—now we need the rotating keypad PIN. Check Madame down on the South Metro platform, shake down the ENS Supply Patrol, or risk raiding The Rave.”',
      },
    ];
  }

  if (!hasLoc && hasCode) {
    return [
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        sfx: 'codec',
        text: '“Nice work getting the PIN—now confirm where Bituitus’s private entrance is hidden. Earn Louis’s trust down in the Metro or lean on the ENS supply guards east of the bazaar.”',
      },
    ];
  }

  return [
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      sfx: 'codec',
      text: '“La Pitt’s a miniature city of its own—shacks below, luxury AVs above. Head down the southern Metro stairs to talk to Louis and Madame, check out the ENS supply guards east of the market, or stock up on serious hardware at the stalls.”',
    },
  ];
}
