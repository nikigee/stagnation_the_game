import type { CampaignStateReader, DialogueNode, LevelPhase } from '@/core/Types';
import {
  getCryptRelaysDestroyedCount,
  getHijackConsolesSeveredCount,
} from '@/levels/notreDame/notreDameRules';

export interface NotreDameDialogueCallbacks {
  onUnlockCloister: (withScanner: boolean) => void;
  onLootDropCrate: () => void;
  onInspectBanner: () => void;
  onLootNaveMeds: () => void;
  onUnlockCryptArmory: (withScanner: boolean) => void;
  onLootRailCarbine: () => void;
  onDestroyRelay: (which: 'alpha' | 'beta') => void;
  onStartVercingetorixFight: () => void;
  onSeverHijackConsole: (which: 'west' | 'east') => void;
  onVercStandUpGlowing: () => void;
  onC208PlasmaArrive: () => void;
  onC208ExecuteVercingetorix: () => void;
  onMitchPlaneExplode: () => void;
  onBeginC208Duel: () => void;
  onC208SkewerHouston: () => void;
  onPliskinStimHouston: () => void;
  onBeginHoustonDragEscape: () => void;
  onFinishBridgeEscape: () => void;
}

/**
 * Opening drop-off on Pont au Double right past the 10 PM EU curfew perimeter.
 * Reacts directly to Episode 6's ForeignLegion negotiation flags.
 */
export function buildPlazaArrivalDialogue(state: CampaignStateReader): DialogueNode[] {
  const dealTerms = state.getFlag<string>('eiffel.dealTerms');
  const toldEnora = Boolean(state.getFlag('eiffel.toldEnoraNanoDigital'));

  const raynerDealLine =
    dealTerms === 'kostika_guarantee'
      ? '“VP Enora logged your signed release order for Kostika. Stop Vercingetorix inside Notre Dame before midnight and he walks out a free man. Fail, and ForeignLegion never heard of any of you.”'
      : dealTerms === 'no_deal'
        ? '“VP Enora said you refused every favor on the table—‘an honourable fool,’ her words. Still, your cordon pass is live. Clean out Notre Dame before midnight and stay out of our cameras.”'
        : '“VP Enora cleared your advance payout and punched your cordon pass through the EU perimeter. Clean out Notre Dame before midnight—we’ll hold the bridge behind you and lock down the press.”';

  const nanoLine = toldEnora
    ? '“And yes—our analysts already verified the NanoDigital link you handed her upstairs. Makes tonight’s silence worth double.”'
    : '“Keep whatever corporate secrets you held back upstairs to yourselves—just shut down whatever Vercingetorix is spinning up behind those doors.”';

  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'PONT AU DOUBLE // 11:55 PM',
      text: 'Cold rain hammers the cobblestones of Pont au Double as three matte-black ForeignLegion trucks pull up short of the EU military blockade. Across the flooded Parvis, the scorched twin towers of ruined Cathédrale Notre-Dame loom against violet stormlight.',
    },
    {
      speaker: 'RAYNER [FOREIGNLEGION]',
      portrait: 'rayner',
      mode: 'npc',
      freq: 'FOREIGNLEGION',
      sfx: 'convoy_rumble',
      text: raynerDealLine,
    },
    {
      speaker: 'RAYNER [FOREIGNLEGION]',
      portrait: 'rayner',
      mode: 'npc',
      freq: 'FOREIGNLEGION',
      text: nanoLine,
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'PONT AU DOUBLE',
      text: '“Look at the Parvis—ENS barricades, ritual braziers, and a courtyard laser turret bolted right in front of the Grand Portal. There’s a maintenance cloister grate along the south wall if we don’t want to eat turret fire head-on.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'PONT AU DOUBLE',
      text: '“Five minutes to midnight. Take the Grand Portal straight through their teeth, or slice that South Cloister grate and flank into the Nave. Either way, check Rayner’s drop crate if you need fresh mags.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      sfx: 'codec',
      text: '“Pliskin, radio check from seat 14A—we just cleared French airspace climbing west toward New York. Satellite relay’s crisp. Get inside that cathedral and ring me once you punch through the outer line.”',
    },
  ];
}

export function buildDropCrateDialogue(
  state: CampaignStateReader,
  cb: NotreDameDialogueCallbacks,
): DialogueNode[] {
  if (state.getFlag('notreDame.dropCrateLooted')) {
    return [
      {
        speaker: 'FOREIGNLEGION DROP CRATE',
        portrait: 'system',
        mode: 'narration',
        freq: 'PONT AU DOUBLE',
        text: 'Empty polymer transit crate stamped with ForeignLegion logistics seals. Your magazines and injectors are topped off.',
      },
    ];
  }
  return [
    {
      speaker: 'FOREIGNLEGION DROP CRATE',
      portrait: 'system',
      mode: 'narration',
      freq: 'TACTICAL RESUPPLY',
      sfx: 'pickup',
      text: 'Rayner’s team left an unmarked ammo chest beside the bridge parapet: fresh magazines for every firearm and a combat nano-stim.',
      onEnter: () => cb.onLootDropCrate(),
    },
  ];
}

export function buildEuCordonDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'EU GARRISON TERMINAL',
      portrait: 'eu_soldier',
      mode: 'alert',
      freq: 'CURFEW CORDON',
      text: '“OVERRIDE ACCEPTED — FOREIGNLEGION PRIORITY PASS. EU Garrison units ordered to hold 200 meters west of Île de la Cité until private contractors clear the Notre Dame perimeter.”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'PARVIS PLAZA',
      text: '“Enora really did hold the EU military back just so ForeignLegion gets the exclusive headline. Everything in 2083 is a press release.”',
    },
  ];
}

export function buildEnsBannerDialogue(cb: NotreDameDialogueCallbacks): DialogueNode[] {
  return [
    {
      speaker: 'ENS SIEGE BANNER',
      portrait: 'system',
      mode: 'narration',
      freq: 'PARVIS PLAZA',
      text: 'Crimson and violet silk soaked with rain—a gilded Gallic chevron stitched above a Shroud-etched circuit sigil. Armored cable bundles snake from the courtyard braziers straight into the cathedral walls.',
      onEnter: () => cb.onInspectBanner(),
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'PARVIS PLAZA',
      text: '“Fiber-optic conduits running right alongside medieval stone. Whatever Vercingetorix wired up inside the Choir, he’s pulling power straight from the crypt vaults underneath.”',
    },
  ];
}

export function buildCloisterGrateDialogue(
  state: CampaignStateReader,
  cb: NotreDameDialogueCallbacks,
): DialogueNode[] {
  const hasScanner = Boolean(state.getFlag('grotto.techscannerLooted'));
  return [
    {
      speaker: 'SOUTH CLOISTER SERVICE GRATE',
      portrait: 'system',
      mode: 'narration',
      freq: 'ROUTE B // FLANK',
      text: hasScanner
        ? 'An iron service gate wired to an ENS mag-lock leads directly into Notre Dame’s South Side Chapel—bypassing the main portal turret. Your Grizzly Grotto Techscanner locks onto the relay pins instantly.'
        : 'An iron service gate wired to an ENS mag-lock leads directly into Notre Dame’s South Side Chapel—bypassing the courtyard turret. You can hot-wire the keypad manually.',
      choices: [
        {
          label: hasScanner
            ? 'Slice silently with Techscanner (+1 Stashed Stim)'
            : 'Hot-wire the Cloister Mag-Lock manually',
          badge: hasScanner ? 'TECHSCANNER' : 'BYPASS',
          onSelect: () => cb.onUnlockCloister(hasScanner),
          next: [
            {
              speaker: 'PLISKIN',
              portrait: 'pliskin',
              mode: 'npc',
              freq: 'SOUTH CLOISTER',
              sfx: 'hack',
              text: hasScanner
                ? '“Clean slice—not even a voltage spike. Grabbed an emergency stim out of the maintenance box too. Move in quiet through the South Chapel.”'
                : '“Lock’s popped. Keep low and slip into the South Chapel before their main courtyard turret tracks us.”',
            },
          ],
        },
        {
          label: 'Leave it for now',
          badge: 'BACK',
        },
      ],
    },
  ];
}

export function buildShrineDialogue(god: 'toutatis' | 'dis_pater'): DialogueNode[] {
  if (god === 'toutatis') {
    return [
      {
        speaker: 'SHRINE OF TOUTATIS',
        portrait: 'system',
        mode: 'narration',
        freq: 'NORTH CHAPEL',
        text: 'Rows of melted violet candles surround a shattered stone altar spray-painted with an iron boar emblem—Toutatis, the Gallic protector of the tribe. Spent Neuropozyne syringes litter the steps.',
      },
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'NORTH CHAPEL',
        text: '“Zhan Ping wasn’t kidding. Half these zealots were desperate kids from the outlands who burned through their own chrome chasing Vercingetorix’s promises.”',
      },
    ];
  }
  return [
    {
      speaker: 'SHRINE OF DIS PATER',
      portrait: 'system',
      mode: 'narration',
      freq: 'SOUTH CHAPEL',
      text: 'Black iron chains hang beneath a cracked stained-glass arch marked DIS PATER—lord of the underworld. Faint violet Shroud static hums through the stone floor from the crypt directly below.',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'SOUTH CHAPEL',
      text: '“My temples are throbbing... whatever Damian put in my head is reacting to something massive broadcasting right above the High Altar.”',
    },
  ];
}

export function buildNaveMedsDialogue(
  state: CampaignStateReader,
  cb: NotreDameDialogueCallbacks,
): DialogueNode[] {
  if (state.getFlag('notreDame.naveSupplyLooted')) {
    return [
      {
        speaker: 'FIELD MED CASE',
        portrait: 'system',
        mode: 'narration',
        freq: 'SOUTH CHAPEL',
        text: 'The ENS medical satchel is empty.',
      },
    ];
  }
  return [
    {
      speaker: 'FIELD MED CASE',
      portrait: 'system',
      mode: 'narration',
      freq: 'SOUTH CHAPEL',
      sfx: 'pickup',
      text: 'You recover two untouched combat Nano-Stims and spare ammunition packed behind the shattered pews.',
      onEnter: () => cb.onLootNaveMeds(),
    },
  ];
}

export function buildLockedChoirGateDialogue(state: CampaignStateReader): DialogueNode[] {
  const relaysDown = getCryptRelaysDestroyedCount(state);
  return [
    {
      speaker: 'SEALED CHOIR GATE',
      portrait: 'system',
      mode: 'alert',
      freq: 'HIGH ALTAR LOCK',
      sfx: 'alarm',
      text: `Heavy wrought-iron choir gates reinforced with glowing violet Shroud locks bar the eastern Sanctuary. Telemetry shows ${2 - relaysDown} active Shroud Signal Relay${2 - relaysDown === 1 ? '' : 's'} powering the seal from the Ossuary Crypt below the North Transept.`,
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'GRAND NAVE',
      text: '“No blasting through that without bringing the roof down on our heads. Head down the North Transept stairs into the Crypt and kill both Signal Relays.”',
    },
  ];
}

/**
 * Dedicated warm, heartfelt in-flight Codec catch-up between Pliskin and Mitch
 * right after the Nave battle clears — making Mitch's later cutoff devastating.
 */
export function buildMitchInFlightCatchupDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      sfx: 'codec',
      text: '“Pliskin? Heard the gunfire die down on your end. Sounded like you just fought half a medieval crusade inside a cathedral. Everybody still breathing?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'GRAND NAVE',
      text: '“Still standing. Nave’s clear, but Vercingetorix locked the Choir Gate from the crypt underneath. How’s the red-eye to New York?”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Turbulent, overpriced, and the coffee tastes like boiled radiator fluid. Still beats getting shot at in Paris rain. Got Damian’s server drives cuffed right inside my jacket—the second my boots hit JFK, I’m marching straight into the Commissioner’s office.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Hey... before you drop into those tunnels, I just wanted to say thanks, old man. Really. Since England, Morocco, DC—every time the world went sideways, you never hesitated when I called. After Maria... I didn’t think I’d ever see the end of this tunnel.”',
      choices: [
        {
          label: '“We finish this tonight, Mitch. First round in New York’s on you.”',
          badge: 'WAR BUDDY',
          next: [
            {
              speaker: 'MITCH [CODEC]',
              portrait: 'mitch',
              mode: 'codec',
              freq: '140.85',
              text: '“Hah—deal. None of that neon-lit synthetic Paris kibble-booze either. Real bourbon, clean glasses, no megacorps, no cults. Just keep your head down down there, Iroquois.”',
            },
          ],
        },
        {
          label: '“Watch your own back on that plane. NanoDigital has long arms.”',
          badge: 'CAUTIOUS',
          next: [
            {
              speaker: 'MITCH [CODEC]',
              portrait: 'mitch',
              mode: 'codec',
              freq: '140.85',
              text: '“Relax, Pliskin—I’m thirty-five thousand feet over the Atlantic on a crowded civilian flight. Even NanoDigital can’t pull an ambush out of thin air up here. Go shut down those relays and keep this line open—I wanna hear Vercingetorix go down.”',
            },
          ],
        },
      ],
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Leaving the channel hot on my ear so you don’t have to dial back in when you reach the High Altar. Give ’em hell, partner.”',
    },
  ];
}

export function buildCryptArmoryLockDialogue(
  state: CampaignStateReader,
  cb: NotreDameDialogueCallbacks,
): DialogueNode[] {
  const hasScanner = Boolean(state.getFlag('grotto.techscannerLooted'));
  return [
    {
      speaker: 'SEALED CRYPT ARMORY VAULT',
      portrait: 'system',
      mode: 'narration',
      freq: 'OSSUARY SUB-VAULT',
      text: hasScanner
        ? 'An unmarked ForeignLegion black-ops security door bolted into the medieval stone wall. Your Techscanner detects a military electromagnetic weapon signature behind the reinforced shutter.'
        : 'An unmarked ForeignLegion black-ops security door bolted into the medieval stone wall. A glowing maintenance keypad hums beside the lock.',
      choices: [
        {
          label: hasScanner
            ? 'Bypass Vault Lock with Techscanner'
            : 'Crack the ForeignLegion Keypad',
          badge: hasScanner ? 'TECHSCANNER' : 'HACK',
          onSelect: () => cb.onUnlockCryptArmory(hasScanner),
          next: [
            {
              speaker: 'PLISKIN',
              portrait: 'pliskin',
              mode: 'npc',
              freq: 'CRYPT ARMORY',
              sfx: 'door',
              text: '“Shutter’s up. Let’s see what ForeignLegion stashed down here before the ENS moved in.”',
            },
          ],
        },
        {
          label: 'Step back',
          badge: 'BACK',
        },
      ],
    },
  ];
}

export function buildRailCarbinePickupDialogue(
  state: CampaignStateReader,
  cb: NotreDameDialogueCallbacks,
): DialogueNode[] {
  if (state.getFlag('notreDame.railCarbineLooted')) {
    return [
      {
        speaker: 'ARMORY CASE',
        portrait: 'system',
        mode: 'narration',
        freq: 'CRYPT ARMORY',
        text: 'The padded weapon cradle is empty—the M-88 Rail-Carbine is already slung on Slot [6].',
      },
    ];
  }
  return [
    {
      speaker: 'FOREIGNLEGION M-88 RAIL-CARBINE',
      portrait: 'system',
      mode: 'alert',
      freq: 'WEAPON ACQUIRED // SLOT [6]',
      sfx: 'pickup',
      text: 'Inside the matte-black polymer case rests a gleaming ForeignLegion M-88 Electromagnetic Rail-Carbine beside two combat Nano-Stims and full reserve magazines. Piercing tungsten darts punch clean through multiple armored targets! Press [6] to equip.',
      onEnter: () => cb.onLootRailCarbine(),
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'CRYPT ARMORY',
      text: '“Whoa—an M-88 Rail-Carbine?! Enora really had black-ops hardware hidden right under Vercingetorix’s nose. Save a few slugs for the prophet upstairs!”',
    },
  ];
}

export function buildRelayDestructionDialogue(
  which: 'alpha' | 'beta',
  state: CampaignStateReader,
  cb: NotreDameDialogueCallbacks,
): DialogueNode[] {
  const alreadyDown = getCryptRelaysDestroyedCount(state);
  const label = which === 'alpha' ? 'SHROUD SIGNAL RELAY ALPHA' : 'SHROUD SIGNAL RELAY BETA';
  const willOpenGate = alreadyDown >= 1;

  return [
    {
      speaker: label,
      portrait: 'system',
      mode: 'alert',
      freq: 'RELAY OVERLOAD',
      sfx: 'console_hack',
      text: willOpenGate
        ? 'You sever the superconducting conduit and smash the violet core! Both Crypt Signal Relays collapse in blinding sparks—far overhead, the heavy iron Choir Gate groans open!'
        : 'You sever the superconducting conduit and overload the violet core! One Shroud Signal Relay down—destroy the second relay across the Crypt to break the Choir Gate seal.',
      onEnter: () => cb.onDestroyRelay(which),
    },
  ];
}

/**
 * COMPLETE VERBATIM CONFRONTATION SCRIPT FROM examples/episode7_talks.md!
 * Every single line preserved word-for-word, leading directly into the Vercingetorix boss fight.
 */
export function buildVercingetorixConfrontationDialogue(
  cb: NotreDameDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Well. I was expecting this.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“We're here to stop you.”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Pliskin, is it? The soldier out of time... itching for a fight, defeated by peacetime. Soldiers like you disgust me.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“… You're reading my mind, aren't you?”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Thoughts usually are louder than words for people like me.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“You think you're a rebel. You're just a killer.”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“And you're not? You've killed plenty -- I can feel how it weighs down your soul. The only difference between me and you is that I continue to defy the system, and you sweep for it. You've submitted to the same masters I intend to topple: the ones who sit upon the dark mountain.”",
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Hmph. Big talk. We already know NanoDigital lines your pockets.”',
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“You think I'm their puppet? I'm using them. They wanted our help to finish their machine; now I'll use it to destroy them. Even in its prototype form, it really is quite remarkable technology. With it I'll forge a new Gaul, one which rejects the idiosyncrasy and greed of materialism in favour of a spiritual existence. One in quiet harmony with the Shroud. A divine kingdom.”",
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“You're insane. And what the hell does your scrappy little organisation have to offer a megacorp? Why would they work with you?”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“We understand the Shroud better than anyone. For all the resources the megacorps have, they resent the fact they have never been able to control the Shroud. Let them have their way; they'd enslave it -- squeeze the Shroud dry for all its worth. Market it to consumers. It infuriates them, this pocket of reality that they cannot understand or own. More than that, it empowers us regular folk—gives us unfathomable powers that rival their own. Me most of all, for I am its Prophet. Its Scion.”",
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Scion?”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“What does the Shroud have to do with an AI?”',
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      sfx: 'psy_charge',
      text: "“Oh? You don't know? PROJECT: Athena isn't an ordinary AI. It harnesses the Shroud itself.”",
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      sfx: 'codec',
      text: '“What? Did I hear that right?”',
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Yes. Your friend on the comms did hear that right.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Damn mind-reader.”',
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“'Athena' is an abomination. Its very existence is an affront to everything which gives life meaning. Let me tell you why.”",
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“Let's just kill this guy already.”",
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: "“Wait. Let's hear him out... this could be important information for our investigation.”",
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“Yeah, kid. Let's.”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“Quite right. Do you ever consider where our consciousness lies? Inside our heads, true. But where? Philosophers have no answers; they seek the realm of logic. Scientists insist it's somewhere in our grey matter, yet they cannot point to where or what. They seek the realm of matter. What even makes something truly conscious? Questions. No answers.”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“None consider what the brain truly is. An organ. One which receives input. Spits out output. No different to a heart, no different to a lung. No different to a machine.”',
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“What gives a machine life? Can there ever be such a thing? There’s nothing natural about a vending machine; it spits out a drink based on the input of a keypad; it’s not making decisions. But if there are no decisions, why does it still dispense that pack of cigarettes? It received input. Input from an outside force. A conscious force. What if we were the true machines – biological bodies receiving input from the place all of our collective unconscious originates? The Shroud. I’m not a collection of atoms and chemical reactions. I act. I decide. I am aware. But I am not flesh.”',
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“What if we were searching in the wrong place? Our consciousness lies in the Shroud, behind a fogged vale one only perceives with a third eye. One you glimpse when you dream yet never remember. Unless. Unless you’re a psychic. Things are far clearer then. I seek the realm of the immaterial. I seek the realm we all visit when we dream, the place where our consciousness is emitted from. We were born to receive the signals of this dimension. And now we’re finally waking up. I understand your thoughts because I can tune into your consciousness. I can dominate others by amplifying my own – replacing their signal with mine.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“You can control people?”',
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“If I must. I only use this gift of the Shroud out of necessity. I value the free will of others greatly. Regardless, no scientist, no corporation has thus far been able to understand this. They focus too much on the material; they refuse to consider the spiritual. This building. There’s nothing spiritual about the place we stand. It’s a ruin of a very material organisation – the original Megacorporation. A stone cathedral for a stone mind.”',
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“PROJECT: Athena is hosted on a series of servers within the Shroud itself. With this, the material has become the immaterial. A symbiosis of the two. A spiritual computer, a calculation engine which obeys logic but is not restricted by it. Now the Shroud can flow within the same very packets which travel across our global connected network. They have a way to control our instruments of logic with the paranormal energy which flows through our minds, and I’m pretty sure they don’t even realise it. I’ll take full advantage of this little quirk – don’t you worry.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Are you getting any of this? Because I’m right the hell lost. Is this a computer inside another dimension? And it’s connected to the internet?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Enough talking. What are you actually planning here?”',
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      sfx: 'jet_flyby',
      text: "“I've used the machine to hijack a civilian airliner; with access to it, no technological structure is outside my reach. From there I will rain fire onto France's parliament. Caesar's empire can react however it wishes. They could scramble jets and bring it down. But it's a German craft carrying German passengers. French fighters bringing down a German civilian airliner -- A bad look for the empire. It could let it happen, and more people will die. Then the French would be upset that their empire did nothing to help them. Regardless of what happens, it'll be a declaration of war.”",
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“You're a monster. We're gonna stop you.”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      sfx: 'boss_phase',
      text: "“All kingdoms are forged in blood, soldier. You have plenty staining your hands yourself. You think it's easy to topple such a heavily entrenched social order? My will is unshakeable, and I will have my kingdom. No more will we psychics suffer under an oppressive system more concerned with profits than the purity of the soul. The old world is dying. But the Shroud heralds the new one.”",
      onDone: () => cb.onStartVercingetorixFight(),
    },
  ];
}

export function buildAirlinerSavedDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'GERMAN FLIGHT 714 [EMERGENCY]',
      portrait: 'pilot_radio',
      mode: 'codec',
      freq: '121.50 GUARD',
      sfx: 'jet_flyby',
      text: '“Mayday cancelled—fly-by-wire override just dropped! We have manual yoke control back! Pulling hard up and banking north clear of Palais Bourbon—whoever cut that lock, you just saved two hundred souls and Parliament!”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Both Athena uplink consoles are fried! The airliner’s climbing clear of central Paris—now finish Vercingetorix!”',
    },
  ];
}

/**
 * Revamped Post-Vercingetorix Climax (verbatim from examples/episode7_verc_talk.md):
 *   1) Vercingetorix's post-fight defeat monologue -> stands up with glowing violet eyes
 *   2) Plasma sphere builds -> unmasked C208 kneels -> Verc grabs her head -> Mitch recognizes her
 *   3) Cross-blade decapitation -> Mitch's "It's Ol—" cutoff fireball & crew grief reactions
 *   4) Standoff: Pliskin ("We don't have to fight.") -> C208's first words ("I know.") -> 30s unwinnable duel!
 */
export function buildPostVercingetorixClimaxDialogue(
  cb: NotreDameDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“*Cough* Ugh. You think... you think you've won here?”",
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Yeah. Now give up.”',
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“And NanoDigital, think they're just going to let you go after you found about their little conspiracy? They're going to cover you up and bury you. Even now, you're doing exactly what the powers that be want: Eliminating me because I threaten their power.”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“You may not realise it now, but I was the only one with a chance of changing the world. There is no changing it anymore. It's stuck. You doomed all of us.”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“I thought I'd be that Scion that could shift history. I suppose... we'll have to wait for the next one now.”",
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“You really enjoy listening to yourself speak, don't you?”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Puppet... do you enjoy your strings?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“NanoDigital is out of our hands now. My partner's got more than enough evidence to expose the megacorp for everything it's done -- including funding you. They're screwed.”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“Hah... you're such a fool. Relying on the system that *they* control to stop them... Hahahaha.. defeated. By such small-minded fools.”",
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“Well. It'll make it easier to control your minds, then. I really hoped it wouldn't have to come to this.”",
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'alert',
      freq: 'SHROUD SURGE',
      sfx: 'psy_charge',
      text: 'He stands up, his eyes glowing with a bright, purple energy.',
      onEnter: () => cb.onVercStandUpGlowing(),
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      sfx: 'alarm',
      text: "“Don't let him touch you!”",
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'alert',
      freq: 'ANOMALY DETECTED',
      sfx: 'plasma_teleport',
      text: 'A stream of plasma abruptly builds in the middle of the chamber. Forming a ball. And from it, a figure kneels on one knee. Purplish hair. Unnaturally pale skin. Black and grey bodysuit. Two mono-katanas form in her hands. Vercingetorix doesn’t let the process complete before he lunges, grabbing her head. Eyes glowing with psionic energy.',
      onEnter: () => cb.onC208PlasmaArrive(),
    },
    {
      speaker: 'VERCINGETORIX',
      portrait: 'vercingetorix',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“And you... who are you? Answer me!”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'HIGH ALTAR',
      text: 'He steps back, as an energy shifts in the room. The breeze hits the back of your neck.',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Wait. What in the hell… I – I know her…”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'HIGH ALTAR',
      text: 'She stands facing him directly in the eyes with a cold stare. Vercingetorix is speechless.',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      sfx: 'alarm',
      text: "“Listen, you gotta run, get the hell outta there. This ain't just terrorists anymore, megacorps don’t cut it. This is bigger, you hear?”",
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'alert',
      freq: 'HIGH ALTAR',
      sfx: 'katana_slash',
      text: 'She locks her blades between Vercingetorix’s neck in a cross shape. Decapitating him instantly.',
      onEnter: () => cb.onC208ExecuteVercingetorix(),
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Listen. I know what this is. It’s Ol—”',
    },
    {
      speaker: 'CODEC 140.85 // LOST CARRIER',
      portrait: 'system',
      mode: 'alert',
      freq: '140.85 // DEAD',
      sfx: 'explosion_massive',
      text: 'A blinding roar tears straight through Mitch’s open microphone—a fireball ripping through pressurized cabin steel at thirty-five thousand feet, shredding his last syllable into screaming wind before frequency 140.85 snaps into flat, lifeless static.',
      onEnter: () => cb.onMitchPlaneExplode(),
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      sfx: 'codec_static',
      text: '“Mitch...? Mitch! Come in—*goddamn it*, Mitch, talk to me!”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“Wait—did his plane just...? No... no *fucking* way. He was over the Atlantic—they took down an entire airliner just to shut him up?!”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“The carrier signal is completely flat... *nothing* coming back on 140.85. Pliskin... he’s gone...”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“...Eyes front. Grief can wait—she's not done.”",
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'HIGH ALTAR',
      text: 'The cyborg turns her attention towards you and your friends. Her face drops, her stare intense. Her intent... hostile. You shift on your feet. You raise your X-9mm...',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“We don't have to fight.”",
    },
    {
      speaker: 'C208',
      portrait: 'c208',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“I know.”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'alert',
      freq: 'HIGH ALTAR',
      text: 'She eyes you up, as if you were a plaything...',
      onDone: () => cb.onBeginC208Duel(),
    },
  ];
}

/**
 * Post-30s Unwinnable Duel Cutscene:
 * C208 skewers Houston, Marcus & Skye draw her attention, Pliskin stimpacks Houston
 * and drags him back out the exact way they entered Notre Dame!
 */
export function buildHoustonSkewerRescueDialogue(
  cb: NotreDameDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'alert',
      freq: 'CRITICAL WOUND',
      sfx: 'katana_slash',
      text: 'In a blinding cyan-magenta blur, C208 slips straight past your gunfire and skewers Houston clean through the torso—ripping her mono-katana free and leaving him bleeding out across the shattered mosaic.',
      onEnter: () => cb.onC208SkewerHouston(),
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      sfx: 'impact',
      text: '“Ghk—!*cough*”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: '“HOUSTON!”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      sfx: 'smg',
      text: '“HEY! OVER HERE, YOU CHROME PSYCHO! Pliskin, get to Houston—Skye and I will pull her off you!”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      sfx: 'psy_blast',
      text: '“Hit him with a stim—*NOW*, Pliskin! We can only hold her for a few seconds!”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'EMERGENCY STIM',
      sfx: 'stim',
      text: 'While Marcus lays down wild suppressive fire and Skye flashes optic interference across the altar, you slide onto your knees beside Houston and slam an emergency Nano-Stim straight into his chest. His vitals spike violently back from the edge of flatline—barely alive.',
      onEnter: () => cb.onPliskinStimHouston(),
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“*Gasp*—agh... almost went dark... can't... feel my legs...”",
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'HIGH ALTAR',
      text: "“Hold on to my shoulder—I'm dragging you out of here. Back through the Choir Gate, straight out the way we came! MOVE!”",
      onDone: () => cb.onBeginHoustonDragEscape(),
    },
  ];
}

export function buildBridgeEscapeDialogue(
  cb: NotreDameDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'PONT AU DOUBLE',
      sfx: 'explosion_massive',
      text: '“PONT AU DOUBLE! PLISKIN, HAUL HIM OVER THE PARAPET—BLOWING THE FLASH-SMOKE NOW!”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'SEINE CROSSING',
      text: 'Magnesium flash-smoke detonates across the bridge blockade in a blinding wall of fire and ash—breaking contact with C208 as you drag bleeding Houston across the Seine beneath the burning silhouette of Notre Dame.',
      onDone: () => cb.onFinishBridgeEscape(),
    },
  ];
}

export function buildPartyBanterDialogue(
  memberId: 'marcus' | 'skye' | 'houston',
  state: CampaignStateReader,
): DialogueNode[] {
  const mitchDead = Boolean(state.getFlag('notreDame.mitchLost'));
  if (memberId === 'marcus') {
    return [
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'NOTRE DAME',
        text: mitchDead
          ? '“Keep dragging Houston west! Skye and I have your back!”'
          : state.getFlag('notreDame.choirGateOpen')
            ? '“Choir Gate’s wide open. Whatever Vercingetorix is about to pull at midnight, let’s drop him before the bells strike.”'
            : '“I grew up staring at Notre Dame from the other side of the Seine. Never thought I’d be kicking down its doors to fight psychic cultists.”',
      },
    ];
  }
  if (memberId === 'skye') {
    return [
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        freq: 'NOTRE DAME',
        text: mitchDead
          ? '“She’s deflecting every bullet—keep moving west to Pont au Double!”'
          : state.getFlag('notreDame.choirGateOpen')
            ? '“The virus in my head is screaming now—Athena’s link is right on the other side of that Choir Gate.”'
            : '“Stay sharp. Every time a Psy-Mage fires up the Shroud in here, Damian’s code spikes across my vision.”',
      },
    ];
  }
  return [
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'NOTRE DAME',
      text: mitchDead
        ? '“*Cough*... keep moving... don’t stop...”'
        : state.getFlag('notreDame.choirGateOpen')
          ? '“Reload and check your stims before we step past the Choir Gate. Vercingetorix won’t be alone at the High Altar.”'
          : '“Two relays in the Crypt below, one prophet upstairs. Clean sweep—don’t leave our flanks exposed.”',
    },
  ];
}

export function buildContextualMitchCodec(
  state: CampaignStateReader,
  zoneId: string,
  phase: LevelPhase,
): DialogueNode[] {
  // After Mitch's plane explodes, Codec 140.85 returns ONLY dead static!
  if (state.getFlag('notreDame.mitchLost')) {
    return [
      {
        speaker: 'CODEC 140.85 // NO CARRIER',
        portrait: 'system',
        mode: 'alert',
        freq: '140.85 // STATIC',
        sfx: 'codec_static',
        text: 'Hissing white noise fills the line. Frequency 140.85 is dead.',
      },
    ];
  }

  if (zoneId === 'notre_dame_sanctuary' && state.getFlag('notreDame.bossActive')) {
    const consoles = getHijackConsolesSeveredCount(state);
    return [
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        sfx: 'codec',
        text:
          consoles < 2
            ? `“Pliskin, stay on those Altar Hijack Consoles (${consoles}/2 severed)! Cut Athena’s link to that German airliner first, then drop Vercingetorix!”`
            : '“Airliner’s clear of Parliament—you did it! Now put Vercingetorix down for good!”',
      },
    ];
  }

  if (zoneId === 'notre_dame_crypt') {
    const relays = getCryptRelaysDestroyedCount(state);
    return [
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        sfx: 'codec',
        text:
          relays < 2
            ? `“Signal’s a little grainy down in those catacombs—kill both Shroud Signal Relays (${relays}/2 down) to pop the Choir Gate upstairs. Keep an eye out for any ForeignLegion stash doors too.”`
            : '“Both Crypt relays flatlined on my scanner! Head back upstairs through the Choir Gate and end Vercingetorix’s show!”',
      },
    ];
  }

  if (zoneId === 'notre_dame_nave') {
    return [
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        sfx: 'codec',
        text:
          phase === 'combat'
            ? '“Use those stone nave pillars for cover against the Psy-Mages, Pliskin!”'
            : state.getFlag('notreDame.choirGateOpen')
              ? '“Choir Gate’s unlocked! Step through to the High Altar—I’m staying live on your ear for whatever Vercingetorix says.”'
              : '“Choir Gate’s sealed from below. Take the North Transept stairs down into the Ossuary Crypt and pull the plug on both Shroud Relays.”',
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
      text: '“Still riding smooth above the Atlantic, Pliskin. Either punch straight through the ENS siege line at Notre Dame’s Grand Portal, or slice that South Cloister grate to flank around their laser turret.”',
    },
  ];
}
