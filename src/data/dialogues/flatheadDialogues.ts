import type { DialogueNode } from '@/core/Types';

export interface FlatheadCallbacks {
  onStartRoyceBoss: () => void;
  onGrabFlathead: () => void;
  onCompleteDexMeeting: () => void;
}

// =========================================================================
// ZONE 1 — ALL-FOODS FACTORY (NORTHSIDE DISTRICT)
// =========================================================================

export function buildAllFoodsIntroDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'ALL-FOODS // NORTHSIDE',
      text: 'The shutter rolls up into freezing crimson strobe light and the sour smell of stale synth-meat. Heavy bass thumps somewhere deep inside the conveyor floor.',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'ALL-FOODS LOADING BAY',
      text: '“This is what Dex calls a *simple hardware pickup*? Place smells like rust and burnt chrome.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'ALL-FOODS LOADING BAY',
      text: '“In, drop the borgs, grab the Flathead, out. Stay tight on cover.”',
    },
  ];
}

export function buildRoyceConfrontationDialogue(
  cb: FlatheadCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'ROYCE',
      portrait: 'maelstrom_royce',
      mode: 'alert',
      freq: 'MAELSTROM CHOP-VAULT',
      sfx: 'boss_phase',
      text: '*(A hulking chrome-plated borg stomps out beside the armored Flathead crate, six crimson optics flaring blinding red.)* “Dexter’s little errand dogs! Tell that fat fixer his money bought dirt—and you’re leaving your implants on my floor!”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'MAELSTROM CHOP-VAULT',
      text: '“Heavy exo-frame. Focus fire and don’t let him pin you in the doorway!”',
      onDone: () => cb.onStartRoyceBoss(),
    },
  ];
}

export function buildRoyceDefeatedDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'MAELSTROM CHOP-VAULT',
      text: '*(Royce’s chassis crashes to the grating in a shower of crimson sparks.)* “Jesus... guy was more forklift than human.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'MAELSTROM CHOP-VAULT',
      text: '“Flathead crate’s right there. Grab it and let’s collect from Dex.”',
    },
  ];
}

export function buildFlatheadPickupDialogue(
  cb: FlatheadCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'MAELSTROM CHOP-VAULT',
      sfx: 'pickup',
      text: 'Inside the foam-lined military case sits a sleek, four-legged spider-bot—its single cyan optic blinking awake before Pliskin snaps the latches shut.',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'MAELSTROM CHOP-VAULT',
      text: '“Compact subnet-breacher. Expensive hardware.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'MAELSTROM CHOP-VAULT',
      text: '“Time to see what Dex’s credits look like. Medical Center penthouse—let’s move.”',
      onDone: () => cb.onGrabFlathead(),
    },
  ];
}

// =========================================================================
// ZONE 2 — DEXTER DESHAWN'S MEDICAL CENTER PENTHOUSE SUITE
// =========================================================================

export function buildDexPenthouseArrivalDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'FLOOR 58 // MEDICAL CENTER',
      sfx: 'elevator_ding',
      text: 'The private lift opens onto hushed gold-veined marble fifty-eight stories above the rain. A pair of quiet associates lounge across a wide velvet couch while Dexter DeShawn stands silhouetted against panoramic glass overlooking Baystate City’s neon towers.',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'DEX PENTHOUSE',
      text: '*(Marcus whistles low, eyeing the sprawling skyline glass.)* “Alright. Now I see where the fixer cut goes.”',
    },
  ];
}

export function buildPenthouseGuestDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'DEX’S ASSOCIATE',
      portrait: 'bartender',
      mode: 'npc',
      freq: 'DEX PENTHOUSE',
      text: '*(One of DeShawn’s associates barely lifts a lowball glass, eyeing the Flathead case with zero interest in small talk.)* “Big man’s by the window.”',
    },
  ];
}

export function buildPenthouseWindowDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'PENTHOUSE SKYLINE',
      portrait: 'system',
      mode: 'narration',
      freq: 'FLOOR 58 // MEDICAL CENTER',
      text: 'Fifty-eight stories down, neon billboards and elevated Skyways blur into glowing veins through the rain. Up here, the street noise barely reaches the glass.',
    },
  ];
}

export function buildDexPenthouseSpeechDialogue(
  cb: FlatheadCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'DEX PENTHOUSE',
      text: 'You set the armored Flathead case beside the glass. Dexter DeShawn doesn’t even look down at the hardware right away—hands clasped behind his back, staring out over Baystate City.',
    },
    {
      speaker: 'DEXTER DESHAWN',
      portrait: 'dex',
      mode: 'npc',
      freq: 'DEX PENTHOUSE',
      text: '“Gang violence, crazies living on the street, no jobs worth a damn. You ain’t see none of that from up here.”',
    },
    {
      speaker: 'DEXTER DESHAWN',
      portrait: 'dex',
      mode: 'npc',
      freq: 'DEX PENTHOUSE',
      text: '“All that neon, all those skyscrapers; None of that reaches down there in their shadow. No sense highlighting the broken parts.”',
    },
    {
      speaker: 'DEXTER DESHAWN',
      portrait: 'dex',
      mode: 'npc',
      freq: 'DEX PENTHOUSE',
      text: '*(Dex turns with a wide, gold-tinted grin and finally taps the Flathead crate.)* “Me and y’all, we’re gonna have some good fuckin’ business, I can see it. I give you jobs, you give me bodies. We get rich and rise above all that smog. Wanna shake on it?”',
      choices: [
        {
          label: '“Just keep the credits flowing—and find that netrunner.”',
          badge: 'PRAGMATIC',
          next: [
            {
              speaker: 'DEXTER DESHAWN',
              portrait: 'dex',
              mode: 'npc',
              freq: 'DEX PENTHOUSE',
              text: '“Hah—strictly business, Mr. Pliskin. I respect that.”',
            },
          ],
        },
        {
          label: '“You owe us fifteen hundred and a lead on Hades.”',
          badge: 'BLUNT',
          next: [
            {
              speaker: 'DEXTER DESHAWN',
              portrait: 'dex',
              mode: 'npc',
              freq: 'DEX PENTHOUSE',
              text: '“Sharp edge on ya—good. You’re gonna need it where we’re headed next.”',
            },
          ],
        },
      ],
    },
    {
      speaker: 'DEXTER DESHAWN',
      portrait: 'dex',
      mode: 'npc',
      freq: 'DEX PENTHOUSE',
      sfx: 'cash_transfer',
      text: '“I haven’t been here for a while ya know—off the grid kinda thing, now I’m back and lemme tell y’all, I missed this city. And we’re staging a hell of a comeback, me and you. Thanks for that bot—fifteen hundred wired straight to your credchip.”',
    },
    {
      speaker: 'DEXTER DESHAWN',
      portrait: 'dex',
      mode: 'npc',
      freq: 'DEX PENTHOUSE',
      text: '“I’ll set up that big-boy mission and keep my feelers digging on your ‘Hades’ girl. Till my ping hits your burner, you chill, enjoy the sights and sounds, spend some of that fuckin’ cash. Plenty more where that came from.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'DEX PENTHOUSE',
      text: '“We’ll be waiting on that ping, Dex.”',
      onDone: () => cb.onCompleteDexMeeting(),
    },
  ];
}

export function buildFlatheadCodecHotkeyDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'CODEC 140.85 // NO CARRIER',
      portrait: 'system',
      mode: 'alert',
      freq: '140.85 // STATIC',
      sfx: 'codec_static',
      text: 'Static hisses softly on frequency 140.85. Nothing on the line.',
    },
  ];
}
