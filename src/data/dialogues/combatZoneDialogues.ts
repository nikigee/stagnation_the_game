import type { CampaignStateReader, DialogueNode, LevelPhase } from '@/core/Types';
import { canEnterHammerheadSquare } from '@/levels/combatZone/combatZoneRules';

export interface CombatZoneDialogueCallbacks {
  onLogStateOfEmergency: () => void;
  onHelpVagrants: (method: 'credits' | 'stim') => void;
  onUnlockGarageDoor: () => void;
  onStartExteriorNomadFight: () => void;
  onInspectNomadVisas: () => void;
  onHostageIdentified: () => void;
  onPullJadeBlocker: () => void;
  onBeginSurvivalWaves: () => void;
  onFinalizeTraumaBreach: () => void;
  onRevealHammerhead: () => void;
  onFocusAttentionOnC208: () => void;
  onFinishHologramIntro: () => void;
  onStartC208Disarm: (approach: 'call_out' | 'draw_weapon' | 'step_closer') => void;
  onContinueAfterC208Pause: () => void;
  onC208Vanish: () => void;
  onCompleteChapter: () => void;
}

export function buildArrivalBanterDialogue(state: CampaignStateReader): DialogueNode[] {
  const trust = state.getFlag<string>('oxxo.houstonTrust', 'cautious');
  let houstonLine =
    '“Great. Look at the size of this district, though—where the hell are we supposed to find ‘La Pitt’ out here? Marcus, you’re the French local and street-kid. You know this side of town?”';

  if (trust === 'cooperative') {
    houstonLine =
      '“Even Verge’s sector maps go dark past these concrete barriers, Pliskin. This district is massive—where the hell are we gonna find ‘La Pitt’? Marcus, you’re the local French street-kid here—ring any bells?”';
  } else if (trust === 'suspicious') {
    houstonLine =
      '“I’m still walking point with you until we hit Bituitus, soldier—but look at the size of this wasteland. Where the hell are we even gonna find ‘La Pitt’? Marcus, you’re the French local and street-kid here. Tell me you know a shortcut.”';
  }

  return [
    {
      speaker: 'PARIS, 2083 // TUESDAY, 8:53 PM',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'EU CHECKPOINT',
      text: 'The ZhengDrive taxi brakes hard beside concrete barricades and armored EU APCs. Beyond the checkpoint’s harsh floodlights, the Eastern Combat Zone stretches block after empty block into wet neon silence—more like a deserted warzone than a Paris avenue.',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: 'FREQ 140.85',
      text: '“Alright, listen up—eight-fifty-three, sixty-seven minutes until Delanoë’s 10 PM curfew slams shut. Your objective hasn’t changed: find La Pitt. Based on everything Zhan Ping gave up at OXXO, that’s where the ENS is operating out of and recruiting. Stay off the EU Garrison’s radar and keep this line open.”',
    },
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'npc',
      freq: 'CHECKPOINT',
      text: houstonLine,
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'CHECKPOINT',
      text: '“Me? Man, I’ve got no idea. Yeah, I grew up running Paris streets, but even I avoid going too deep into the Eastern Combat Zone—for pretty obvious reasons. Between the cyberpsychos, rogue security, and military sweeps, nobody wanders out here unless they’re desperate. We’re gonna have to wing it and look for a trail.”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'CHECKPOINT',
      text: '“...Quiet out here. Too quiet. Let’s start moving east down the avenue and keep our eyes on the rooftops.”',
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
        text: 'A towering holographic ForeignLegion recruitment screen flickers through the drizzle—glossy armored contractors grinning above burning ruins. Because of course ForeignLegion buys ad space deep inside a war-torn Combat Zone.',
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
        freq: 'UNDERPASS',
        text: '“Stay off Rue de Bagnolet a couple blocks northeast if you hear shouting from that old hotel... Shelter Paris East. Scavengers in mismatched chrome moved in tonight.”',
      },
    ];
  }

  return [
    {
      speaker: 'HUDDLED VAGRANTS',
      portrait: 'system',
      mode: 'npc',
      freq: 'UNDERPASS',
      text: 'Three soaked, shivering citizens crouch beneath a broken overpass alcove—dumped out here by city sweepers because the Combat Zone is the only place left in Paris where people are allowed to be homeless. One looks up weakly as you approach.',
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
              freq: 'UNDERPASS',
              text: '“Merci... god, merci. Listen—don’t walk blind up Rue de Bagnolet a couple blocks northeast. Shelter Paris East, number 117. Outlands nomads hauled someone kicking and screaming through the doors an hour ago. There’s a garage door on the left side by the parking lot.”',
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
              freq: 'UNDERPASS',
              text: 'He steadies his breathing with a grateful nod. “Watch Shelter Paris East northeast up the block—117 Rue de Bagnolet. Two chromed-out nomads are watching the front doors, and a purple light keeps pulsing in the second-floor far-right window.”',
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
              freq: 'UNDERPASS',
              text: '“...You too, soldier. Stay away from Shelter Paris East northeast up the avenue unless you’re looking for a firefight.”',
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
      text: '“Just a stray spooked by the rain and distant gunfire. Keep moving—stay off the side roofs and watch the street level.”',
    },
  ];
}

export function buildHotelScreamDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'SHRILL SCREAM // 117 RUE DE BAGNOLET',
      portrait: 'system',
      mode: 'alert',
      freq: 'DISTURBANCE',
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
  const inCombat =
    Boolean(state.getFlag('combatZone.shelterAlerted')) &&
    !state.getFlag('combatZone.shelterCleared');
  return [
    {
      speaker: 'MRI EXTRACTION CHAMBER // JADE PARKER',
      portrait: 'jade_parker',
      mode: 'alert',
      freq: 'DISCOVERY',
      onEnter: () => cb.onHostageIdentified(),
      text: 'Bathed in pulsing purple magnetic light, a massive MRI machine hums violently around a strapped-in woman—luxury-grade nano-augmentations suspended painfully in mid-air as magnets yank them from her skin. You recognize her immediately: Jade Parker, A-list popstar and daughter of Petrochem CEO Trenton Parker. A blinking red signal-blocking virus clamps onto her neck, choking off her Trauma Team biosig.',
      choices: [
        {
          label: inCombat
            ? '[URGENT] Rip the signal blocker off Jade’s neck NOW! (90s Trauma Team ETA)'
            : 'Rip the signal blocker off Jade’s neck to summon Trauma Team! (90s ETA)',
          badge: '90s HOLDOUT',
          onSelect: () => cb.onPullJadeBlocker(),
        },
        {
          label: 'Hold off a second',
        },
      ],
    },
  ];
}

export function buildTraumaSurvivalStartDialogue(
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'TRAUMA TEAM // AUTOMATED DISPATCH',
      portrait: 'trauma_team',
      mode: 'alert',
      freq: 'PLATINUM BIOSIG LOCK',
      text: '“PLATINUM CLIENT BIOSIGNAL RESTORED: JADE PARKER. AV-4 EXTRACTION SQUAD DISPATCHED TO 117 RUE DE BAGNOLET. ESTIMATED ARRIVAL: 90 SECONDS. MAINTAIN PERIMETER.”',
    },
    {
      speaker: 'OUTLANDS NOMAD RADIO',
      portrait: 'nomad_guard',
      mode: 'alert',
      freq: 'HOTEL COMMS',
      text: '“THE NECK BLOCKER’S DEAD! TRAUMA TEAM’S INBOUND! ALL CREWS FROM THE UPPER FLOORS, GARAGE, AND HALLS—SWARM THE MRI ROOM BEFORE THAT AV HITS THE ROOF!”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'MRI CHAMBER',
      text: '“Ninety seconds until Trauma Team crashes through! Grab cover behind those hall pillars and hold the Nomads off until the clock hits zero!”',
      onDone: () => cb.onBeginSurvivalWaves(),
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
        ? 'ZERO HOUR! Emerald-white tactical strobes shatter the ceiling skylights as four heavily armored Trauma Team Combat Medics rappel straight into the crossfire, shredding every remaining Nomad with surgical suppression beams before snapping rifles toward your crew: "STEP BACK FROM THE PLATINUM CLIENT! WEAPONS DOWN—THIS PERIMETER IS TRAUMA TEAM JURISDICTION!"'
        : 'ZERO HOUR! Emerald-white tactical strobes flare through the skylights as four heavily armored Trauma Team Combat Medics storm the chamber behind raised rifles: "STEP BACK FROM THE PLATINUM CLIENT! WEAPONS DOWN, RENEGADES—THIS PERIMETER IS TRAUMA TEAM JURISDICTION!"',
    },
    {
      speaker: 'JADE PARKER',
      portrait: 'jade_parker',
      mode: 'npc',
      freq: 'MRI GURNEY',
      text: 'Medics rush in with a pressurized stretcher, clamping stabilizers over the trembling, half-conscious popstar as they pull her free of the MRI ring. For a fleeting second before the oxygen mask seals over her face, Jade’s eyes meet Pliskin’s through the haze.',
    },
    {
      speaker: 'JADE PARKER',
      portrait: 'jade_parker',
      mode: 'npc',
      freq: 'BARELY AUDIBLE',
      text: '“...thank you...”',
    },
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'npc',
      freq: 'SHELTER PARIS EAST',
      text: '“Stand down and let them extract her—no sense catching Platinum-tier rounds over a rescue. Their AV sweep just tripped the automated lockdown relays down the avenue too; that eastern sector shutter should be open now.”',
      onDone: () => cb.onFinalizeTraumaBreach(),
    },
  ];
}

export function buildHammerheadEntranceCutsceneDialogue(
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'EASTERN COMBAT ZONE // EMPTY BLOCKS',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'RAIN',
      text: 'You walk through the combat zone for a few quiet blocks, the rain hitting your shoulders across a completely empty section of Paris. No traffic, no people. Just the rain, your thoughts, and the bright glow of electronic billboards: “Don’t leave it to chance. Trauma Team.” It’s been a crazy night. A man died right in front of your eyes, you’ve taken lives yourself, and now you’re hunting a full-blown terrorist organization. You wonder, how long until things go back to normal for you—will they?',
    },
    {
      speaker: 'PLACE DE L’EST // V-SHAPED FORK',
      portrait: 'system',
      mode: 'narration',
      freq: '3–4 STORY HOLOGRAM',
      onEnter: () => cb.onRevealHammerhead(),
      text: 'Ahead, towering three to four stories in the middle of the square before a V-shaped building fork, a massive translucent hologram flickers above the rooftops—a man dressed in a long blue trench coat, tailored suit, and slicked-back black hair: Mr. Duncan Hammerhead, CEO of NanoDigital. The moment you step into the square, his glowing eyes and head lock directly onto you below.',
    },
    {
      speaker: 'MR. DUNCAN HAMMERHEAD [HOLOGRAM]',
      portrait: 'hammerhead',
      mode: 'alert',
      freq: 'NANODIGITAL LECTURE',
      text: '“You know, I remember the stories my grandpa told me. He’d tell tales of all the ‘scientists’, morality thinkers, professional exaggerators. They’d yell from the rooftops, ‘If we don’t stop our carbon emissions, they’d be a point of no return where we can’t avoid climate change.’ So, we scrambled, everyone, everywhere were looking for solutions. How do we stop climate change? Well, my granddad had a different idea. I don’t want to give up my mustang. I don’t want to give up my shiny iPhone, he said. He thought, a good solution doesn’t stop Climate Change. It solves the problems it creates. That’s the American way.”',
    },
    {
      speaker: 'MR. DUNCAN HAMMERHEAD [HOLOGRAM]',
      portrait: 'hammerhead',
      mode: 'alert',
      freq: 'NANODIGITAL LECTURE',
      text: '“Rising sea levels? Build new homes inland. Mass crop failure? That’s fine, we’ll just manufacture them instead. Ecological collapse and Mass Extinction? Who cares? Do you miss the mosquitos? I don’t. The only trees I care about are the Christmas ones, and I buy those ones.\n\nBecause at NanoDigital we believe Technology can solve all our problems, actually.”',
    },
    {
      speaker: 'PLACE DE L’EST // DOWNPOUR',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'RAIN',
      onEnter: () => cb.onFocusAttentionOnC208(),
      text: 'The hologram resets and begins to repeat. Only then do you notice you aren’t alone in the square. Standing directly in front of the towering projection, with her back turned toward you, is a solitary woman staring straight up at the glowing giant. She’s draped in a full-body grey rain poncho, completely obscuring what she looks like. You aren’t sure if she even knows you’re there. The rain starts pouring in earnest now, like a cold shower.',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'SQUARE',
      text: '“...Hold up. Who the hell stands out in the middle of the Combat Zone alone staring at a NanoDigital ad? She hasn’t moved an inch since we walked in.”',
    },
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'npc',
      freq: 'SQUARE',
      text: '“Careful, Pliskin. Nobody lingers out here after curfew by accident. Walk up slowly and see who we’re dealing with—I’ve got your six.”',
      onDone: () => cb.onFinishHologramIntro(),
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
      speaker: 'PLACE DE L’EST // DOWNPOUR',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'STANDOFF',
      text: 'Rain pours down in cold sheets as you step closer behind the motionless figure. Mr. Hammerhead’s repeating voice booms overhead, blue light rippling across her charcoal-grey rain poncho as she keeps staring straight upward.',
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
            },
            {
              speaker: 'PLACE DE L’EST // STANDOFF',
              portrait: 'marcus',
              mode: 'narration',
              freq: 'TENSION',
              text: 'Unhurriedly, she turns in the pouring rain. Her deep charcoal hood leaves her eyes buried in shadow. Marcus and Houston tighten their fingers near their holsters as she steps forward without uttering a single syllable...',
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
            },
            {
              speaker: 'PLACE DE L’EST // STANDOFF',
              portrait: 'marcus',
              mode: 'narration',
              freq: 'TENSION',
              text: 'She doesn’t flinch at your barrel—merely pivots smoothly through the downpour, hood obscuring every trace of expression, and shifts her weight into an effortless stance...',
              onDone: () => cb.onStartC208Disarm('draw_weapon'),
            },
          ],
        },
        {
          label: '[STEP CLOSER] Reach cautiously toward her shoulder',
          badge: 'APPROACH',
          next: [
            {
              speaker: 'GREY-PONCHO FIGURE',
              portrait: 'c208_poncho',
              mode: 'npc',
              freq: 'SILENCE',
              text: '...',
            },
            {
              speaker: 'PLACE DE L’EST // STANDOFF',
              portrait: 'marcus',
              mode: 'narration',
              freq: 'TENSION',
              text: 'Half a step before your hand reaches her poncho, her silhouette blurs into motion—turning effortlessly inside your guard...',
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
      speaker: 'CQC DISARM // MILLISECONDS',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'DISARMED',
      text: 'Before your finger even clears the trigger guard, she’s already inside your reach—an effortless, surgical wrist-lock stripping your 9mm clean out of your hand. The pistol spins across the wet asphalt as Marcus and Houston freeze half a beat too late, completely outclassed.',
    },
    {
      speaker: 'GREY-PONCHO FIGURE',
      portrait: 'c208_poncho',
      mode: 'narration',
      freq: 'OPTIC LOCK',
      text: '...',
    },
    {
      speaker: 'DIRECT NEURAL LINK',
      portrait: 'pliskin',
      mode: 'alert',
      freq: 'INCOMING PACKET',
      text: 'Standing inches away in total silence, she raises two gloved fingers near your temple—not to strike, but establishing a sudden, ice-cold cybernetic ping directly into your optics...',
      onDone: () => cb.onContinueAfterC208Pause(),
    },
  ];
}

export function buildC208FinalSilenceDialogue(
  cb: CombatZoneDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'OPTIC OVERLAY // NAVIGATION SYNC',
      portrait: 'system',
      mode: 'alert',
      freq: 'DATA VERIFIED',
      text: 'ENCRYPTED PACKET RECEIVED — SOURCE: UNIDENTIFIED. Clean, uncorrupted coordinates burn straight onto your HUD navigation layer: a hidden alleyway entrance deep in the East Side Combat Zone—LA PITT.',
    },
    {
      speaker: 'GREY-PONCHO FIGURE',
      portrait: 'c208_poncho',
      mode: 'narration',
      freq: 'SILENCE',
      text: '...',
      onDone: () => cb.onC208Vanish(),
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
      freq: 'PLACE DE L’EST',
      text: '“WHAT THE HELL WAS THAT?! She moved like a blur, stripped your iron out of your hand, dumped encrypted map data straight into your optics, and vanished into the rain—without saying a single word!”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'narration',
      freq: 'OPTIC UPLOAD',
      text: 'You scoop your 9mm pistol off the wet asphalt where she kicked it back to your boots. Inside your HUD, a single cyan coordinate pin pulses steadily: LA PITT — EAST SIDE COMBAT ZONE ALLEYWAY.',
    },
    {
      speaker: 'HOUSTON [VERGE]',
      portrait: 'houston',
      mode: 'npc',
      freq: 'PLACE DE L’EST',
      text: '“Top-shelf stealth augs—military-grade reflexes, zero heat signature. Whoever she is, she wanted us pointed straight at Bituitus’s turf.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Pliskin, stay sharp—my telemetry just spiked the second she touched your optics. Whatever she uploaded, the coordinates check out clean—an alley network deep in the East Side. La Pitt. Regroup, check your mags, and move in before that 10 PM curfew seals the district shut.”',
      onDone: () => cb.onCompleteChapter(),
    },
  ];
}

export function buildPartyBanterDialogue(
  id: 'marcus' | 'skye' | 'houston',
  state: CampaignStateReader,
): DialogueNode[] {
  const hammerheadRevealed = Boolean(state.getFlag('combatZone.hammerheadRevealed'));

  if (id === 'marcus') {
    if (hammerheadRevealed) {
      return [
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          text: '“Still getting chills off that giant Hammerhead hologram—and that woman in the poncho hasn’t even blinked. Stay sharp, Pliskin.”',
        },
      ];
    }
    if (canEnterHammerheadSquare(state)) {
      return [
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          text: '“Trauma Team nearly blew our heads off after that ninety-second holdout—at least Jade Parker made it out alive. Now that east sector gate is open, let’s keep pushing east and find a lead on La Pitt.”',
        },
      ];
    }
    return [
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        text: '“This district feels like a ghost town straight out of an old horror holo. Keep your eyes on the billboards and side streets—there’s got to be a trail toward La Pitt somewhere ahead.”',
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
          ? '“...Those Nomad messages about Vercingetorix pushing tribes out of the outlands—the ENS isn’t just hiding in alleys anymore. Stay alert as we move east.”'
          : '“...I can hear the rain hitting every tin awning for three blocks. Let’s keep moving carefully.”',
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
        text: hammerheadRevealed
          ? '“Classic NanoDigital—projecting Duncan Hammerhead four stories tall over a dead Combat Zone square. Watch that figure in the poncho.”'
          : canEnterHammerheadSquare(state)
            ? '“That eastern sector shutter just cycled open. Push down the connector avenue toward the old town square and keep your sights up.”'
            : '“If we run into locked doors up Rue de Bagnolet, check the parking lots and alleys for flanking entries before going loud.”',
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
  const hostageKnown = Boolean(state.getFlag('combatZone.hostageIdentified'));
  const hammerheadRevealed = Boolean(state.getFlag('combatZone.hammerheadRevealed'));
  let text =
    'Move east past the EU checkpoint into the Combat Zone and keep your eyes peeled.';

  if (
    zoneId === 'shelter_paris_east' &&
    state.getFlag('combatZone.survivalActive') &&
    !state.getFlag('combatZone.jadeRescued')
  ) {
    text =
      'Hold out until that Trauma Team timer hits zero! Use the central concrete pillars for cover and watch all three doorways—the AV-4 will clear out whoever’s left when it lands!';
  } else if (phase === 'combat') {
    if (zoneId === 'shelter_paris_east') {
      text = hostageKnown
        ? 'Use those industrial hall pillars for cover—or sprint into the North MRI Chamber and yank that neck signal blocker off Jade Parker!'
        : 'Use those industrial hall pillars for cover and push north toward that purple light to find whoever was screaming!';
    } else {
      text =
        'Drop those Outlands Nomads outside the front doors! Watch the Scrapper’s shotgun spread and the NVG guard’s rifle line.';
    }
  } else if (state.getFlag('combatZone.completed')) {
    text =
      'The grey-poncho figure’s optic upload locked in La Pitt’s alleyway coordinates. Review your dossier or continue when ready.';
  } else if (hammerheadRevealed) {
    text =
      'A silent woman in a grey rain poncho standing straight beneath Duncan Hammerhead’s hologram? Approach carefully, Pliskin—something feels way off.';
  } else if (canEnterHammerheadSquare(state)) {
    text =
      'Jade Parker’s safe with Trauma Team and the east sector gate cycled open! Follow the avenue east past Shelter Paris East toward the old town square and La Pitt.';
  } else if (zoneId === 'shelter_paris_east') {
    text = hostageKnown
      ? 'Pull the neck signal blocker off Jade Parker in the North MRI Chamber to summon Trauma Team—and brace for a fight while the AV-4 comes in!'
      : 'Follow that purple glow to the North MRI Chamber and find out who they’ve got trapped inside—and check the East Nomad Quarters for intel if you get an opening.';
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
