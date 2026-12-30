import type { DialogueNode } from '@/core/Types';
import type { JoytoyId } from '@/levels/interviewJoytoys/interviewJoytoysRules';

export interface InterviewJoytoysCallbacks {
  onJoytoyInterviewed: (id: JoytoyId) => void;
  onPrincessWarningResolved: (tone: 'direct' | 'calm') => void;
}

// =========================================================================
// OPENING — MEDICAL CENTER SKYSCRAPER CORE (NIGHT CITY VIBES)
// =========================================================================

export function buildMedicalCenterIntroDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'MEDICAL CENTER // 7:10 AM',
      text: 'Relentless rain turns Medical Center’s asphalt into rivers of magenta and cyan reflection. Skyscrapers stack into the smog on every side while flying cars glide silently through the upper transit lanes.',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'MEDICAL CENTER STRIP',
      text: '*(Marcus tilts his hood back, taking in the towering clinics and club marquees.)* “Man... every block here’s got more neon than half of Paris. Whole city never even sleeps.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'MEDICAL CENTER STRIP',
      text: '“Heart of Baystate City—solos, clinics, mid-tier corpos, and plenty of foot traffic. Princess’s workers operate all along this promenade. Talk to a few of them—keep it polite, see who knows how to reach their boss.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'MEDICAL CENTER STRIP',
      text: '“No weapons drawn. Just asking questions.”',
    },
  ];
}

// =========================================================================
// OPTIONAL LANDMARK FLAVOR — THE GRAND ILLUSION
// =========================================================================

export function buildGrandIllusionLandmarkDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'THE GRAND ILLUSION',
      portrait: 'system',
      mode: 'narration',
      freq: 'MEDICAL CENTER // ROCK CLUB',
      text: 'Faint bass leaks through reinforced velvet doors beneath a flickering magenta marquee. A brass placard beside the scanner reads: ALL WEAPONS CHECKED AT THE DOOR — NO EXCEPTIONS.',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'THE GRAND ILLUSION',
      text: '“Heard of this place back in Europe. Biggest live rock room on the East Coast.”',
    },
  ];
}

// =========================================================================
// 3 GROUNDED JOYTOY INTERVIEWS (HONORING 0 - PRINCESS TAKEOVER.MD)
// =========================================================================

export function buildJoytoy1Dialogue(
  cb: InterviewJoytoysCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'JOYTOY [CORNER STRIP]',
      portrait: 'joytoy_1',
      mode: 'npc',
      freq: 'MEDICAL CENTER STRIP',
      text: '*(She leans under a neon awning out of the rain, eyeing your coats warily.)* “Four of you? Looking for a date, or are you vice cops?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'MEDICAL CENTER STRIP',
      text: '“Neither. Looking for work—and an introduction to Princess.”',
    },
    {
      speaker: 'JOYTOY [CORNER STRIP]',
      portrait: 'joytoy_1',
      mode: 'npc',
      freq: 'MEDICAL CENTER STRIP',
      text: '*(She laughs shortly, zero amusement in it.)* “Yeah, sure. Let me just hand her private number to four armed strangers in the rain. Look—you’re clearly not from Boston, so here’s free advice: you don’t go hunting Princess. She finds who she wants.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'MEDICAL CENTER STRIP',
      text: '“Dataterm says her crew’s actually decent compared to the Tong. That true, or just good PR?”',
    },
    {
      speaker: 'JOYTOY [CORNER STRIP]',
      portrait: 'joytoy_1',
      mode: 'npc',
      freq: 'MEDICAL CENTER STRIP',
      text: '“Before Princess killed the old Back Alley Brawlers boss, working these streets meant getting carved up by Slaughterhouse or trafficked into Little China. Now we pay her protection tax and nobody lays a finger on us. Course... once you’re one of Princess’s, pulling out ain’t exactly easy either. Now move along before you scare off paying clients.”',
      onDone: () => cb.onJoytoyInterviewed('joytoy_1'),
    },
  ];
}

export function buildJoytoy2Dialogue(
  cb: InterviewJoytoysCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'JOYTOY [CLUB ALLEY]',
      portrait: 'joytoy_2',
      mode: 'npc',
      freq: 'NEAR THE GRAND ILLUSION',
      text: '*(Standing beneath a glowing cyan holo-ad, she drags on a slim synth-cig and clocks Houston’s tailored coat immediately.)* “Huh. Suit standing stiff as a board, quiet one in the back, and two guys walking like mercenaries. You’re definitely not here for a show at The Grand Illusion.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'NEAR THE GRAND ILLUSION',
      text: '“We heard Princess’s Gang has ears everywhere in Baystate City. We’re trying to locate a netrunner and pick up honest contract work.”',
    },
    {
      speaker: 'JOYTOY [CLUB ALLEY]',
      portrait: 'joytoy_2',
      mode: 'npc',
      freq: 'NEAR THE GRAND ILLUSION',
      text: '*(Her cyan optics flicker softly—a subtle silent ping pulsing across a private local net—while she keeps her voice smooth and bored.)* “A netrunner? Wrong side of the street, handsome. I work shifts, pay my cut, and stay out of gang politics. Keep walking down toward the Skyway if you want to waste more breath.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'NEAR THE GRAND ILLUSION',
      text: '“She just pinged someone on her optics.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'NEAR THE GRAND ILLUSION',
      text: '“Good. Means the right people are about to notice we’re looking.”',
      onDone: () => cb.onJoytoyInterviewed('joytoy_2'),
    },
  ];
}

export function buildJoytoy3Dialogue(
  cb: InterviewJoytoysCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'JOYTOY [SKYWAY PLAZA]',
      portrait: 'joytoy_3',
      mode: 'npc',
      freq: 'SKYWAY CORRIDOR',
      text: '*(He pulls a rain-slick collar tighter against the wind, watching a glowing Trauma Team AV cross the towers above.)* “If you’re asking about Princess too, word already beat you down the block. You’re making everybody nervous.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'SKYWAY CORRIDOR',
      text: '“We’re not here to start trouble. Just trying to understand who actually runs things down here.”',
    },
    {
      speaker: 'JOYTOY [SKYWAY PLAZA]',
      portrait: 'joytoy_3',
      mode: 'npc',
      freq: 'SKYWAY CORRIDOR',
      text: '“Homeless count tripled in two years while the corps built shinier clinics upstairs. Half of us are out here because it’s this or starving under the Skyway. Princess keeps the cops off our backs and the Tong out of Medical Center—that’s all you need to know. And... looks like you’re about to hear the rest straight from her security.”',
      onDone: () => cb.onJoytoyInterviewed('joytoy_3'),
    },
  ];
}

// =========================================================================
// CLOSING CONFRONTATION — PRINCESS'S GANG SOLDIERS (FORMER JOYTOYS)
// =========================================================================

export function buildPrincessSoldiersConfrontationDialogue(
  cb: InterviewJoytoysCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'MEDICAL CENTER STRIP',
      sfx: 'alarm',
      text: 'Three sharp-eyed women in violet-and-pink armored street jackets step out from behind the Skyway pylons, compact SMGs held low and steady. Former Joytoys who traded heels for combat boots—and look like they know how to use them.',
    },
    {
      speaker: 'PRINCESS ENFORCER',
      portrait: 'princess_soldier',
      mode: 'alert',
      freq: 'PRINCESS’S GANG SECURITY',
      text: '“Alright, tourists. Show’s over. You’ve been grilling our workers up and down 22nd Street for twenty minutes. Who sent you—the Tong? Some corporate fixer?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'MEDICAL CENTER STRIP',
      text: '“Nobody sent us—and we hate the corps as much as you do.”',
    },
    {
      speaker: 'PRINCESS ENFORCER',
      portrait: 'princess_soldier',
      mode: 'alert',
      freq: 'PRINCESS’S GANG SECURITY',
      text: '“Save the speech. You bother one more girl or guy on this strip asking about Princess, you won’t walk off Medical Center in one piece. Clear?”',
      choices: [
        {
          label: '“Pass a message up: we need contract work—and a lead on a netrunner.”',
          badge: 'DIRECT',
          next: [
            {
              speaker: 'PRINCESS ENFORCER',
              portrait: 'princess_soldier',
              mode: 'npc',
              freq: 'PRINCESS’S GANG SECURITY',
              text: '*(Her eyes narrow behind her pink visor, sizing Pliskin up for a cold beat.)* “Bold. Don’t hold your breath waiting on a callback. Now beat it.”',
              onDone: () => cb.onPrincessWarningResolved('direct'),
            },
          ],
        },
        {
          label: '“Relax. Hands are clear—we’re walking away.”',
          badge: 'CALM',
          next: [
            {
              speaker: 'PRINCESS ENFORCER',
              portrait: 'princess_soldier',
              mode: 'npc',
              freq: 'PRINCESS’S GANG SECURITY',
              text: '“Smart choice. Stay off our corners—we’ve got your faces logged now.”',
              onDone: () => cb.onPrincessWarningResolved('calm'),
            },
          ],
        },
      ],
    },
  ];
}

export function buildMedicalCenterCodecHotkeyDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'CODEC 140.85 // NO CARRIER',
      portrait: 'system',
      mode: 'alert',
      freq: '140.85 // STATIC',
      sfx: 'codec_static',
      text: 'Empty static on 140.85. The megacity’s rain fills the silence.',
    },
  ];
}
