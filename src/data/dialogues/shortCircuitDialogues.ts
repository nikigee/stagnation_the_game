import type { DialogueNode } from '@/core/Types';
import type { NetrunnerId } from '@/levels/shortCircuit/shortCircuitRules';

export interface ShortCircuitCallbacks {
  onLivewireTalked: () => void;
  onNetrunnerTalked: (id: NetrunnerId) => void;
  onAmbushResolved: (tone: 'cooperative' | 'guarded') => void;
}

export function buildShortCircuitIntroDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'SYSTEM',
      portrait: 'dex',
      mode: 'codec',
      freq: 'SMS // D. DESHAWN',
      sfx: 'holo_beep',
      text: 'TEXT FROM DEXTER DESHAWN:\n“Put feelers out on your netrunner ghost. Try Short Circuit—rooftop bar above Argus Inc. in Medical Center. Ask for Livewire. Tell him Dex owes him a scotch. Stay sharp.”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      text: 'The service lift rattles up sixty floors and opens straight into cold air, synth-smoke, and the soft hum of cooling fans. Rain streaks sideways across the wrap-around glass overlooking Medical Center.',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      text: '“Well. Half the bar looks like they haven’t seen sunlight since the Incursion.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      text: '“No cameras over the door, decks left off the tables, and an ice-bath booth humming in the corner. Means the regulars actually work for a living.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      text: '“Hm. Let’s talk to the man behind the bar. Check the regulars too.”',
    },
  ];
}

export function buildLivewireDialogue(
  alreadyTalked: boolean,
  othersTalkedCount: number,
  callbacks: ShortCircuitCallbacks,
): DialogueNode[] {
  if (alreadyTalked) {
    return [
      {
        speaker: 'LIVEWIRE',
        portrait: 'livewire',
        mode: 'npc',
        text:
          othersTalkedCount >= 3
            ? '“Still quiet out there, my friend. You happen to lay eyes on her, tell her Livewire’s keeping a booth warm. Service lift’s to the west.”'
            : '“Go on and chat with the regulars by the ice-bath and booths. Fair warning—most of ’em never even met her face to face.”',
      },
    ];
  }

  return [
    {
      speaker: 'LIVEWIRE',
      portrait: 'livewire',
      mode: 'npc',
      text: 'Livewire slides a lowball glass down the wood like it’s skating on silk, low brass rolling from a corner speaker. He smiles easy. “Decks off the bar, friends. House keeps its music warm and its signals cold.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      text: '“Dexter DeShawn sent us. Said he owes you a scotch.”',
    },
    {
      speaker: 'LIVEWIRE',
      portrait: 'livewire',
      mode: 'npc',
      text: 'He chuckles—deep, unhurried. “Brother owes me half a bottle and a clean apology. Still, Dex don’t send cats like you up sixty floors for the atmosphere. Who we lookin’ for?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      text: '“A netrunner. Goes by Hades.”',
    },
    {
      speaker: 'LIVEWIRE',
      portrait: 'livewire',
      mode: 'npc',
      text: 'His smile softens a shade. He sets the bottle down. “Hades. Yeah... I know the kid. Plenty of times she’s sat right where you’re standing.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      text: '“Been in recently?”',
    },
    {
      speaker: 'LIVEWIRE',
      portrait: 'livewire',
      mode: 'npc',
      text: '“Nah, man. That’s the part that’s been bugging me. She’s sharp—real sharp for somebody that young. Got clean hands, knows how to swing in the deep end without drowning.”',
    },
    {
      speaker: 'LIVEWIRE',
      portrait: 'livewire',
      mode: 'npc',
      text: '“Thing is, she went dead quiet on the net-forums around the start of the year. Not a post, not a joke, not even a midnight ping. I reckon something’s weighing on her. Honestly... I’m a little worried.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      text: '“Think somebody finally got to her?”',
    },
    {
      speaker: 'LIVEWIRE',
      portrait: 'livewire',
      mode: 'npc',
      text: '“Man, I hope not. She’s got a knack for staying upright.” He taps the glass gently. “Ask around the booths if you want—just don’t expect much. Half these folks still think she’s a fella.”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      text: '“...Sounds like she’s been busy.”',
    },
    {
      speaker: 'LIVEWIRE',
      portrait: 'livewire',
      mode: 'npc',
      text: '“Busy or spooked. Either way, you find her? Tell her Livewire saved her corner stool.”',
      onDone: () => callbacks.onLivewireTalked(),
    },
  ];
}

export function buildNetrunnerVexDialogue(
  alreadyTalked: boolean,
  callbacks: ShortCircuitCallbacks,
): DialogueNode[] {
  if (alreadyTalked) {
    return [
      {
        speaker: 'VEX',
        portrait: 'netrunner_vex',
        mode: 'npc',
        text: '“Don’t stare at the tub too long. Makes the cold worse.”',
      },
    ];
  }

  return [
    {
      speaker: 'VEX',
      portrait: 'netrunner_vex',
      mode: 'npc',
      text: 'Vex shivers inside a heavy thermal jacket, hands wrapped around a sweating cup beside the humming ice-bath. “If you’re selling coolant patches, I’m buying.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      text: '“Looking for Hades. Ever run into them?”',
    },
    {
      speaker: 'VEX',
      portrait: 'netrunner_vex',
      mode: 'npc',
      text: '“Him? Nah, never met him in person. Solid guy on the boards, though—helped me patch an ice-filter scrub last winter when Argus Inc.’s firmware bricked my deck. Easy top ten on the NA Net right now.”',
    },
    {
      speaker: 'VEX',
      portrait: 'netrunner_vex',
      mode: 'npc',
      text: '“Still a newcomer next to the late greats, sure, so I’m kinda surprised you lot are hunting *him* down specifically. Most folks just ask him for script advice.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      text: '“You guys really sit in that tub while you work?”',
    },
    {
      speaker: 'VEX',
      portrait: 'netrunner_vex',
      mode: 'npc',
      text: '“You want your brain boiling out your nose on a cheap rig? Be my guest. Half the kids who brag about skipping the ice end up staring at walls for the rest of their lives.”',
      onDone: () => callbacks.onNetrunnerTalked('vex'),
    },
  ];
}

export function buildNetrunnerKestrelDialogue(
  alreadyTalked: boolean,
  callbacks: ShortCircuitCallbacks,
): DialogueNode[] {
  if (alreadyTalked) {
    return [
      {
        speaker: 'KESTREL',
        portrait: 'netrunner_kestrel',
        mode: 'npc',
        text: '“Stay off open corp subnets unless you want to smell ozone.”',
      },
    ];
  }

  return [
    {
      speaker: 'KESTREL',
      portrait: 'netrunner_kestrel',
      mode: 'npc',
      text: 'Kestrel taps a thin chrome stylus against a cracked glass slate. “You’re not runners. Too much shoulder, not enough posture damage.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      text: '“We’re looking for someone who stays off the street. Goes by Hades.”',
    },
    {
      speaker: 'KESTREL',
      portrait: 'netrunner_kestrel',
      mode: 'npc',
      text: '“Hades? Yeah, I know his handle. Definitely one of the best in America—top ten on the North American side of the Net, easy. Helpful too, if you ask a smart question.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      text: '“You sound surprised we’re asking.”',
    },
    {
      speaker: 'KESTREL',
      portrait: 'netrunner_kestrel',
      mode: 'npc',
      text: '“Kinda am. He’s capable, no doubt, just still a relative newcomer next to the legends who burned out building the old Net. Not really the guy people send heavy hitters after. Honestly, couldn’t tell you where he lives.”',
      onDone: () => callbacks.onNetrunnerTalked('kestrel'),
    },
  ];
}

export function buildNetrunnerNullDialogue(
  alreadyTalked: boolean,
  callbacks: ShortCircuitCallbacks,
): DialogueNode[] {
  if (alreadyTalked) {
    return [
      {
        speaker: 'NULL',
        portrait: 'netrunner_null',
        mode: 'npc',
        text: '“Nothing here but static and old bills.”',
      },
    ];
  }

  return [
    {
      speaker: 'NULL',
      portrait: 'netrunner_null',
      mode: 'npc',
      text: 'Null doesn’t look up from a tiny amber monitor. “If you’re buying a dump, price is $400 flat. No refunds if it’s scrambled.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      text: '“Just a name. Hades.”',
    },
    {
      speaker: 'NULL',
      portrait: 'netrunner_null',
      mode: 'npc',
      text: 'Null finally glances up. “Why Hades? Guy’s sharp—maybe top ten across NA, knows his way around a board—but he’s no legend. Just a newer face who actually answers forum threads instead of flexing.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      text: '“Nobody’s seen him around?”',
    },
    {
      speaker: 'NULL',
      portrait: 'netrunner_null',
      mode: 'npc',
      text: '“Never met him. Just noticed his account’s been dark since New Year’s. Welcome to Baystate City.”',
      onDone: () => callbacks.onNetrunnerTalked('null'),
    },
  ];
}

export function buildShortCircuitElevatorHintDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      text: '“Maybe talk to Livewire behind the bar first before we bail out.”',
    },
  ];
}

export function buildShortCircuitExitToStreetDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      text: '“Nothing up here. Let’s hit the street and figure our next move.”',
    },
  ];
}

export function buildPrincessSuvAmbushDialogue(
  callbacks: ShortCircuitCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      sfx: 'av_thrusters',
      text: 'The service door bangs shut behind you. Before you’ve cleared three steps into the rain-soaked alley beside Argus Inc., a pair of blinding headlights snaps on and seals off the curb.',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      text: 'A matte-black SUV slides sideways across the wet asphalt. Two doors crack open in sync. Three armed women step out—magenta trim under soaked trench coats, muzzles level, calm as clockwork.',
    },
    {
      speaker: 'PRINCESS ENFORCER',
      portrait: 'princess_soldier',
      mode: 'npc',
      text: '“Easy. Keep your hands where we can see ’em. We’re not here to shoot.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      text: '“Hng—funny way of saying hello.”',
    },
    {
      speaker: 'PRINCESS ENFORCER',
      portrait: 'princess_soldier',
      mode: 'npc',
      text: '“Been asking a lot of questions around Medical Center. You wanted an in with Princess? Congratulations—you got one. Get in the back.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      text: '“...Looks like we’re out of other leads anyway.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      text: 'You glance at the tinted rear door swinging open, then back to the enforcer’s cold eyes.',
      choices: [
        {
          label: '“Fine. Let’s hear what she wants.”',
          badge: 'CALM',
          onSelect: () => callbacks.onAmbushResolved('cooperative'),
          next: [
            {
              speaker: 'PRINCESS ENFORCER',
              portrait: 'princess_soldier',
              mode: 'npc',
              text: '“Smart. Step in. She doesn’t like being kept waiting.”',
            },
            {
              speaker: 'NARRATOR',
              portrait: 'system',
              mode: 'narration',
              text: 'The crew climbs into the warm, leather-scented darkness of the black SUV. The door thuds shut, locking out the rain as tires hiss away down Medical Center’s neon corridor.',
            },
          ],
        },
        {
          label: '“Keep the safety on. We’ll ride.”',
          badge: 'GUARDED',
          onSelect: () => callbacks.onAmbushResolved('guarded'),
          next: [
            {
              speaker: 'PRINCESS ENFORCER',
              portrait: 'princess_soldier',
              mode: 'npc',
              text: 'A thin smile flickers beneath her visor. “Noted. Now get in before traffic notices.”',
            },
            {
              speaker: 'NARRATOR',
              portrait: 'system',
              mode: 'narration',
              text: 'Hand resting close to your holster, you climb in last. The heavy door thuds shut, and the black SUV disappears into Baystate City’s rain-choked sprawl.',
            },
          ],
        },
      ],
    },
  ];
}
