import type { CampaignStateReader, DialogueNode } from '@/core/Types';
import {
  EIFFEL_ROUNDTABLE_TOPICS,
  ENORA_ADVANCE_CREDITS,
  ENORA_ADVANCE_STIMS,
  ENORA_KOSTIKA_STIMS,
  getDiscussedTopicCount,
  type EiffelTopicId,
} from '@/levels/eiffelTower/eiffelRules';

export interface EiffelDialogueCallbacks {
  onShowKostikaTablet: () => void;
  onHideKostikaTablet: () => void;
  onLogForeignLegionBounty: () => void;
  onChooseNanoDigitalDisclosure: (toldEnora: boolean) => void;
  onChooseDealTerms: (terms: 'mercenary_advance' | 'kostika_guarantee') => void;
  onEnoraDepart: () => void;
  onSelectRoundtableTopic: (topic: EiffelTopicId) => void;
  onSetC208Theory: (theory: 'threat' | 'wildcard_ally' | 'pawn_trap') => void;
  onReturnToRoundtableHub: () => void;
  onStartMitchDepartureCall: () => void;
  onCompleteEpisode: () => void;
}

// =========================================================================
// ACT I: GLASS LIFT ARRIVAL & DINNER STANDOFF WITH VP ENORA
// =========================================================================

export function buildEiffelAct1EnoraDialogue(
  callbacks: EiffelDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'EIFFEL TOWER // 10:30 PM',
      sfx: 'elevator_ding',
      text: 'The private glass lift glides past floodlit iron latticework and chimes open onto an almost empty luxury restaurant high above curfewed Paris. A couple of affluent business types glance up from distant tables, then look away fast as four rain-soaked, mud-streaked Renegades step out ahead of Rayner.',
    },
    {
      speaker: 'RAYNER [FOREIGNLEGION]',
      portrait: 'rayner',
      mode: 'npc',
      freq: 'FOREIGNLEGION',
      text: '“Center window table. Keep your hands where the ceiling optics can see them—Madame Vice President doesn’t like her dinner interrupted twice.”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'LE SOMMET // PRIVATE TABLE',
      sfx: 'lighter_flick',
      text: 'At the panoramic window sits a sharp-featured woman with blonde hair pulled back in a sleek ponytail, a black corporate blazer, and metallic cyberware seams framing icy blue optics. Directly beneath a gleaming NO SMOKING placard, she sparks a cigarette over a platter of real fresh seafood and taps her earpiece silent.',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“Sit. Or drip on the parquet—honestly, I’ve already billed housekeeping for the carpets. You have no idea how expensive tonight’s little riverfront fireworks just made my quarter.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Hey, nobody asked your three armored trucks to scoop us off the mud, lady—and you know that sign right behind your head says ‘No Smoking’, right?”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“When ForeignLegion buys out the floor, the signs become decorative. Now let’s skip the street bravado. We have been tracking Bituitus and the ENS for months.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Months? You’re telling me ForeignLegion knew where Bituitus was operating out of La Pitt this whole time—and sat on your hands while people died at the Grizzly Grotto?”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“Spare me the moral outrage. Making a move before tonight was simply uneconomical. We were waiting for Brussels and Mayor Delanoë to panic enough to raise the security bounty to a respectable margin—which they finally did at 8:30.”',
      onDone: () => callbacks.onLogForeignLegionBounty(),
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'alert',
      freq: 'FOREIGNLEGION VP',
      text: '“I thought we made it perfectly clear to all the Corporations in the country that the ENS was our contract to claim. Yet here you four vagrants come—blowing open Suites La Rosière, burning OXXO, and turning Bituitus’s penthouse into a crater right as the EU opened its checkbook.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'MILITARY INTELLIGENCE',
      text: '“Iroquois Pliskin. The soldier. War’s changed, you clearly haven’t caught up. There’s always much greater respect and benefits going the private route. More work too; we’re the soldiers of peace time, after all. Of course, you’d have to ditch being a fossil, pick up some augs.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'MILITARY INTELLIGENCE',
      text: '“Marcus—petty Neo-Jacobins tagger moonlighting at a 7-11. Skye—ambient club DJ with an awfully convenient knack for surviving ENS hit squads. My analysts pulled every breath you three ever took from EU military intelligence...”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'MILITARY INTELLIGENCE',
      text: '“...Except you.” She flicks ash toward Houston, narrowing her eyes. “Clean sheet. Scrubbed corporate billing. No EU military profile at all. Which tells me whoever is paying your retainer—NanoDigital? ZhengIO?—spent real money trying to undercut ForeignLegion behind my back.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“You’re flattering yourself, Madame Vice President. Neither NanoDigital nor ZhengIO signed my check tonight.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“Doesn’t matter who hired you—because as of ten minutes ago, you work for me. Or you leave this tower in body bags.”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'HOLO-TABLET FEED',
      sfx: 'holo_beep',
      onEnter: () => callbacks.onShowKostikaTablet(),
      text: 'Enora slides a matte-black ForeignLegion tablet across the white linen. A crimson live-cam feed flickers on—showing Kostika cuffed to a steel medical bench in a subterranean bay, a blinking bionic chip freshly seated beneath his collarbone.',
    },
    {
      speaker: 'KOSTIKA [LIVE FEED]',
      portrait: 'kostika',
      mode: 'alert',
      freq: 'FL HOLDING BAY // LIVE',
      text: '“Pliskin?! Marcus?! Don’t trust a word this corporate snake tells you! EU cops handed me over to ForeignLegion under ‘clerical errors’—and her rippers bolted a damned bionic leash into my neck!”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      onEnter: () => callbacks.onHideKostikaTablet(),
      text: 'She taps the glass, muting Kostika mid-curse. “One clerical error got your loud friend out of EU prison; one keystroke on my phone turns his nervous system off permanently. Now—Bituitus is dead, my timeline is wrecked, and Vercingetorix is moving tonight. Tell me what Bituitus gave you before his window blew out.”',
      choices: [
        {
          label: 'Tell Enora the truth: NanoDigital is funding the ENS and gave Vercingetorix PROJECT: Athena for Notre Dame at midnight.',
          badge: 'DISCLOSE INTEL',
          onSelect: () => callbacks.onChooseNanoDigitalDisclosure(true),
          next: [
            {
              speaker: 'PLISKIN',
              portrait: 'pliskin',
              mode: 'npc',
              freq: 'EIFFEL RESTAURANT',
              text: '“You want to know who undercut your precious contract? NanoDigital. They’ve been bankrolling the ENS from day one—and they handed Vercingetorix a super AI called PROJECT: Athena. He’s launching a terror attack from Notre Dame at midnight.”',
            },
            {
              speaker: 'ENORA [VP, FOREIGNLEGION]',
              portrait: 'enora_smoking',
              mode: 'alert',
              freq: 'FOREIGNLEGION VP',
              text: 'For half a heartbeat, Enora’s icy composure cracks—cigarette frozen halfway to her lips. “...NanoDigital? Funding psychic terrorists inside the European Union—with a black-budget AI?”',
            },
            {
              speaker: 'ENORA [VP, FOREIGNLEGION]',
              portrait: 'enora_smoking',
              mode: 'npc',
              freq: 'FOREIGNLEGION VP',
              text: 'She exhales slowly, already recalculating the quarterly windfall. “Fascinating. If American nanotech money is caught behind an attack on Notre Dame, Brussels will triple our defense budget by sunrise. And you four are going to hand me Vercingetorix’s head on a silver platter.”',
            },
            ...buildEnoraDealNegotiationNodes(callbacks),
          ],
        },
        {
          label: 'Withhold NanoDigital and Athena — give her only Vercingetorix’s midnight target at Notre Dame.',
          badge: 'WITHHOLD INTEL',
          onSelect: () => callbacks.onChooseNanoDigitalDisclosure(false),
          next: [
            {
              speaker: 'PLISKIN',
              portrait: 'pliskin',
              mode: 'npc',
              freq: 'EIFFEL RESTAURANT',
              text: '“Bituitus barely got two sentences out before an RPG blew his penthouse apart. All you need to know is Vercingetorix is staging his main attack at Cathédrale Notre-Dame at midnight—less than ninety minutes from now.”',
            },
            {
              speaker: 'ENORA [VP, FOREIGNLEGION]',
              portrait: 'enora_smoking',
              mode: 'npc',
              freq: 'FOREIGNLEGION VP',
              text: '“Holding cards close to your vest, fossil? Fine—I don’t pay subcontractors for full honesty, I pay them for bodies. Notre Dame is locked inside the EU Garrison’s 10 PM curfew cordon, which means you can’t get within three blocks without ForeignLegion clearance.”',
            },
            ...buildEnoraDealNegotiationNodes(callbacks),
          ],
        },
      ],
    },
  ];
}

function buildEnoraDealNegotiationNodes(
  callbacks: EiffelDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'CONTRACT TERMS',
      text: '“Here is the arrangement: ForeignLegion gets you past the military perimeter around Notre Dame. You go in off the books, neutralize Vercingetorix before midnight, and ForeignLegion claims the official EU contract victory. In return, you walk away alive—and Kostika keeps breathing. Any counter-offer before I lose patience?”',
      choices: [
        {
          label: `Haggle hard: “If you’re cashing the EU bounty off our blood, wire $${ENORA_ADVANCE_CREDITS} upfront and ${ENORA_ADVANCE_STIMS} combat stims right now.”`,
          badge: `+$${ENORA_ADVANCE_CREDITS} & ${ENORA_ADVANCE_STIMS} STIMS`,
          onSelect: () => callbacks.onChooseDealTerms('mercenary_advance'),
          next: [
            {
              speaker: 'ENORA [VP, FOREIGNLEGION]',
              portrait: 'enora_smoking',
              mode: 'npc',
              freq: 'CONTRACT SIGNED',
              sfx: 'cash_transfer',
              text: `“Hah. Maybe the old soldier *is* learning how peacetime works. Rayner—drop ${ENORA_ADVANCE_STIMS} trauma stims on the table and wire $${ENORA_ADVANCE_CREDITS} to Pliskin’s burner. Cheap insurance for a hundred-million-credit contract.”`,
            },
            ...buildEnoraDepartureBeatNodes(callbacks),
          ],
        },
        {
          label: `Prioritize Kostika: “Keep your blood money—put a signed, time-locked release order on Kostika’s chip right now, plus emergency meds.”`,
          badge: `KOSTIKA GUARANTEE + ${ENORA_KOSTIKA_STIMS} STIM`,
          onSelect: () => callbacks.onChooseDealTerms('kostika_guarantee'),
          next: [
            {
              speaker: 'ENORA [VP, FOREIGNLEGION]',
              portrait: 'enora_smoking',
              mode: 'npc',
              freq: 'CONTRACT SIGNED',
              sfx: 'holo_beep',
              text: '“Sentimentality. Adorable—and cheaper for my ledger. Done: once Notre Dame is neutralized, Kostika’s chip auto-deactivates and he walks out the back gate. Rayner, leave them a trauma stim and the cordon transponders.”',
            },
            ...buildEnoraDepartureBeatNodes(callbacks),
          ],
        },
      ],
    },
  ];
}

function buildEnoraDepartureBeatNodes(
  callbacks: EiffelDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: 'She crushes her cigarette directly into an untouched oyster shell beneath the NO SMOKING sign and rises smoothly as her phone chimes. “The armored convoy downstairs will drop you at the Notre Dame bridge cordon whenever you’re finished drying off. Don’t disappoint me, Pliskin—the clock strikes twelve in ninety minutes.”',
      onDone: () => callbacks.onEnoraDepart(),
    },
  ];
}

// =========================================================================
// ACT II: CONSPIRACY ROUNDTABLE (CREW + MITCH ON CODEC 140.85)
// =========================================================================

export function buildEiffelRoundtableIntroDialogue(
  callbacks: EiffelDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'LE SOMMET // PRIVATE TABLE',
      sfx: 'elevator_ding',
      text: 'The glass elevator doors slide shut behind Enora, Rayner, and her tactical detail. For the first time all night, the room falls quiet—just rain ticking softly against the observation glass and the neon sprawl of 2083 Paris stretching out beneath them.',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Man... screw her and her seafood. A bionic kill-switch in Kostika’s neck? And we’re walking straight into a psychic war zone at Notre Dame on ForeignLegion’s leash.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Before we step foot near Notre Dame, we need Mitch on the line—and we need to put every single piece of this mess on the table. Too many players moved tonight for any of this to be random.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      sfx: 'codec',
      text: '“Pliskin! Thank god—thought that RPG blast in La Pitt took you all out! Where the hell are you? Your signal’s bouncing five hundred feet in the air!”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“Top of the Eiffel Tower. ForeignLegion’s VP Enora just strong-armed us into hitting Vercingetorix at Notre Dame before midnight using Kostika as leverage. Grab a chair, Mitch—we need to talk through what we’re actually walking into.”',
      onDone: () => callbacks.onReturnToRoundtableHub(),
    },
  ];
}

export function buildEiffelRoundtableHubDialogue(
  state: CampaignStateReader,
  callbacks: EiffelDialogueCallbacks,
): DialogueNode[] {
  const discussed = getDiscussedTopicCount(state);
  const total = EIFFEL_ROUNDTABLE_TOPICS.length;

  const topicChoice = (
    id: EiffelTopicId,
    label: string,
    freshBadge: string,
  ) => {
    const done = Boolean(state.getFlag(`eiffel.topic.${id}`));
    return {
      label,
      badge: done ? 'DISCUSSED ✓' : freshBadge,
      onSelect: () => callbacks.onSelectRoundtableTopic(id),
      next: [],
    };
  };

  const choices: NonNullable<DialogueNode['choices']> = [
    topicChoice(
      'nanodigital_athena',
      'NanoDigital & PROJECT: Athena — Why is the world’s largest megacorp funding the ENS?',
      'MEGACORP',
    ),
    topicChoice(
      'foreignlegion_eu',
      'ForeignLegion & the EU — Why did Brussels let the ENS grow until tonight’s curfew?',
      'PMC PROFIT',
    ),
    topicChoice(
      'houston_verge',
      'Houston, Verge & the Clean Dossier — How did Enora’s military intel miss you?',
      'VERGE / EDEN',
    ),
    topicChoice(
      'c208_phantom',
      'The Grey-Poncho Cyborg Woman — Friend, enemy, or someone steering us to Notre Dame?',
      'THE PHANTOM',
    ),
  ];

  // Once the player has explored at least 2 threads (or all 4), allow advancing to Mitch's NY Flight wrap-up
  if (discussed >= 2) {
    choices.push({
      label:
        discussed >= total
          ? 'We’ve connected every thread — hear Mitch’s plan before heading to Notre Dame.'
          : `Wrap up the debrief (${discussed}/${total} threads discussed) — hear Mitch’s next move.`,
      badge: discussed >= total ? 'READY ▶' : 'PROCEED ▶',
      onSelect: () => callbacks.onStartMitchDepartureCall(),
      next: [],
    });
  }

  return [
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'narration',
      freq: `CONSPIRACY ROUNDTABLE // ${discussed}/${total} THREADS`,
      text:
        discussed === 0
          ? 'Rain streaks across the panoramic skyline as Mitch listens on 140.85. Pick which thread of the conspiracy to unpack with the crew:'
          : discussed < total
            ? `You’ve unpacked ${discussed} of ${total} conspiracy threads. Which angle do you want to press next?`
            : 'Every major piece of the Paris conspiracy is now on the table. Revisit any thread or turn to Mitch to finalize the plan for Notre Dame.',
      choices,
    },
  ];
}

export function buildRoundtableTopicDialogue(
  topic: EiffelTopicId,
  state: CampaignStateReader,
  callbacks: EiffelDialogueCallbacks,
): DialogueNode[] {
  if (topic === 'nanodigital_athena') {
    const toldEnora = Boolean(state.getFlag('eiffel.toldEnoraNanoDigital'));
    return [
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'npc',
        freq: 'THREAD 1 // NANODIGITAL',
        text: '“Start with the biggest bomb Bituitus dropped before he died: NanoDigital—the single largest megacorp on earth—is secretly funding the ENS and gave Vercingetorix access to PROJECT: Athena.”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“NanoDigital?! Wait—an American megacorp bankrolling French anti-EU psychic terrorists?! That explains how a cult of Combat Zone outcasts suddenly afforded black-budget rifles, safe houses, and an AI that got Maria killed back in New York!”',
      },
      {
        speaker: 'HOUSTON',
        portrait: 'houston',
        mode: 'npc',
        freq: 'THREAD 1 // NANODIGITAL',
        text: '“Think like a boardroom, Detective. Twenty years of global Stagnation means none of the Big Three can grow by inventing new tech anymore—so you grow by carving up rival markets. If the ENS fractures the European Union from inside, Brussels’s trade walls collapse and NanoDigital walks in as the only supplier left standing.”',
      },
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        freq: 'THREAD 1 // PROJECT: ATHENA',
        text: '“And it’s worse than weapons smuggling. Madame felt the virus Damian jammed into my skull—she called it a leash meant to strangle a waking god. Bituitus said Athena is a super AI tied to the Shroud. Maybe NanoDigital wasn’t just arming Vercingetorix... maybe Paris is their live-fire testing ground.”',
      },
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'THREAD 1 // NANODIGITAL',
        text: toldEnora
          ? '“Did you see Enora’s face when you dropped NanoDigital’s name? Even Ms. Ice-Cold ForeignLegion froze for a second. Whatever Vercingetorix is about to pull at Notre Dame, I bet he’s going off-script even for NanoDigital.”'
          : '“Good call keeping NanoDigital off Enora’s ledger, Pliskin. If ForeignLegion and NanoDigital go to shadow war over Athena, Paris is just the blast radius—and Vercingetorix sounds crazy enough to burn both megacorps with whatever he’s doing at Notre Dame.”',
        onDone: () => callbacks.onReturnToRoundtableHub(),
      },
    ];
  }

  if (topic === 'foreignlegion_eu') {
    return [
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'THREAD 2 // FOREIGNLEGION',
        text: '“Okay, so NanoDigital is feeding the fire—and meanwhile, Enora basically bragged to our faces that ForeignLegion watched the ENS grow for months and didn’t lift a finger because the bounty wasn’t juicy enough yet!”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“That’s the piece that was driving me insane back at OXXO! Remember how I told you the DGSI let the ENS expand way too fast without cracking down? Half the EU military relies on ForeignLegion logistics. If Enora’s PMC drags its feet and lobbies politicians to hold back, the threat snowballs—until Mayor Delanoë panics, declares a 10 PM State of Emergency, and signs a blank check!”',
      },
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'npc',
        freq: 'THREAD 2 // FOREIGNLEGION',
        text: '“‘Soldiers of peacetime.’ Back in Morocco and Scotland, wars started over territory or oil. Now megacorp PMCs farm terror cells like livestock—wait until the public is terrified enough, sweep in for the cameras, and lock in ten more years of EU defense contracts.”',
      },
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        freq: 'THREAD 2 // EU CURFEW',
        text: '“And Joy de Bolle’s arrest gave them the perfect spark to paint every psychic in France as an ENS fanatic. People like Louis and Madame get pushed underground while Enora eats real seafood five hundred feet above the curfew.”',
      },
      {
        speaker: 'HOUSTON',
        portrait: 'houston',
        mode: 'npc',
        freq: 'THREAD 2 // FOREIGNLEGION',
        text: '“Which makes tonight dangerous for Enora too. If Vercingetorix actually triggers Athena at midnight, she doesn’t get a tidy PR victory—she gets an international disaster. That’s the only reason she’s letting us walk past her military cordon.”',
        onDone: () => callbacks.onReturnToRoundtableHub(),
      },
    ];
  }

  if (topic === 'houston_verge') {
    const trust = state.getFlag<string>('oxxo.houstonTrust', 'cautious');
    const trustOpen =
      trust === 'suspicious'
        ? '“I told you back at OXXO I didn’t buy your story, Houston—and tonight just proved it.”'
        : trust === 'cooperative'
          ? '“I gave you the benefit of the doubt back at OXXO, Houston. You’ve earned straight answers—now give me one.”'
          : '“We’ve fought side by side since the Grizzly Grotto, Houston, so don’t feed me corporate spin right now.”';

    return [
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'npc',
        freq: 'THREAD 3 // VERGE & HOUSTON',
        text: `${trustOpen} “Enora’s military-intelligence analysts had files on my service record, Marcus’s 7-11 shifts, and Kostika’s arrest—yet came up totally blank on you.”`,
      },
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'THREAD 3 // VERGE & HOUSTON',
        text: '“Yeah! Think about it: ‘Greek’ guy with an American fake name, works for Verge, magically shows up at the Grizzly Grotto five seconds behind an ENS hit squad, AND Skye literally saw you at the Eden Club the night everything went down!”',
      },
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        freq: 'THREAD 3 // EDEN CLUB',
        text: '“You said there was no bombing at the Eden Club, Houston—and that the ENS wasn’t behind it. How is Verge tangled into NanoDigital, ForeignLegion, and the Eden Club all at once?”',
      },
      {
        speaker: 'HOUSTON',
        portrait: 'houston',
        mode: 'npc',
        freq: 'THREAD 3 // HOUSTON',
        text: 'Houston folds his hands calmly on the white linen, meeting every gaze around the table without flinching. “Fair questions. Here is what I can tell you without getting both of us erased before dawn.”',
      },
      {
        speaker: 'HOUSTON',
        portrait: 'houston',
        mode: 'npc',
        freq: 'THREAD 3 // VERGE',
        text: '“Verge isn’t NanoDigital and we aren’t ForeignLegion—we’re a smaller, quieter outfit that survives by spotting when one of the Big Three is about to tip the global board over. Months ago, Verge’s analysts caught off-ledger NanoDigital freight moving into Paris alongside Shroud-research leaks.”',
      },
      {
        speaker: 'HOUSTON',
        portrait: 'houston',
        mode: 'npc',
        freq: 'THREAD 3 // VERGE',
        text: '“My employer keeps operatives like me scrubbed out of EU military databases specifically so people like Enora can’t blackmail us with a tablet. I was at the Eden Club tracking a lead—what happened there was ugly, political, and convenient for whoever wanted a State of Emergency, not an ENS bombing. And I walked into the Grizzly Grotto because Damian’s trail led straight to the same monster.”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“Convenient answer, corpo. Still sounds like you’re keeping half the deck tucked up your sleeve—so what’s your call, Pliskin?”',
        choices: [
          {
            label: '“I still don’t trust Verge’s motives—one false move at Notre Dame and we’re done.”',
            badge: 'STAY GUARDED',
            next: [
              {
                speaker: 'HOUSTON',
                portrait: 'houston',
                mode: 'npc',
                freq: 'THREAD 3 // TRUCE',
                text: '“Keep your rifle pointed wherever makes you sleep better, Pliskin. Until midnight passes, stopping Vercingetorix and Athena is the only thing keeping any of us alive.”',
                onDone: () => callbacks.onReturnToRoundtableHub(),
              },
            ],
          },
          {
            label: '“You bled with us at OXXO and La Pitt. Keep your secrets for now—just watch our backs at Notre Dame.”',
            badge: 'TACTICAL TRUCE',
            next: [
              {
                speaker: 'HOUSTON',
                portrait: 'houston',
                mode: 'npc',
                freq: 'THREAD 3 // TRUCE',
                text: '“You have my word on that. Whatever Verge wants out of Paris, letting a psychic fanatic unleash an unchecked super AI isn’t on anyone’s agenda.”',
                onDone: () => callbacks.onReturnToRoundtableHub(),
              },
            ],
          },
        ],
      },
    ];
  }

  // Topic 4: c208_phantom — Speculation on the silent grey-poncho cyborg woman
  return [
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'THREAD 4 // THE PHANTOM',
      text: '“Okay... can we please talk about the elephant standing on the river? That woman in the grey rain poncho. First she disarms Pliskin in half a second without hurting him and beams La Pitt’s exact address into his optics...”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'THREAD 4 // THE PHANTOM',
      text: '“...and then an hour later she’s standing ON TOP OF THE SEINE WATER like some cyber-ghost, waiting until Bituitus finishes spilling his guts about NanoDigital and Notre Dame before blowing him into confetti with an RPG!”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Wait—hold on. She stood *on water*? Didn’t say a single word either time? Look, I’ve seen high-end black-ops chrome in DC, and even ZhengIO’s top rigs don’t pull stunts like that. Question is—is she trying to help you guys, or set you up?”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'THREAD 4 // THE PHANTOM',
      text: '“Look at the pattern, not the theatrics. She met you directly beneath Mr. Duncan Hammerhead’s hologram—NanoDigital’s CEO. She aimed you straight at Bituitus, let you do the dirty work of breaking his guards, waited until he leaked Notre Dame, and then silenced him permanently before he could name anyone higher up. Somebody with terrifying hardware is herding us straight toward Vercingetorix.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'THREAD 4 // ASSESSMENT',
      text: '“She had clean kill shots on all four of us twice tonight and never took them. Yet every move she makes pushes us deeper into the fire. So what’s our read on her before Notre Dame?”',
      choices: [
        {
          label: '“She’s a hostile cleaner—she only spared us to flush out Vercingetorix. Expect her to try killing us next.”',
          badge: 'HOSTILE THREAT',
          onSelect: () => callbacks.onSetC208Theory('threat'),
          next: [
            {
              speaker: 'MARCUS',
              portrait: 'marcus',
              mode: 'npc',
              freq: 'THREAD 4 // ASSESSMENT',
              text: '“Yeah—if she’s working for NanoDigital to clean up loose ends, then once Vercingetorix drops, *we’re* the last loose end left in Paris. Keep your head on a swivel.”',
              onDone: () => callbacks.onReturnToRoundtableHub(),
            },
          ],
        },
        {
          label: '“She’s a reluctant wildcard—maybe someone trapped inside the machine trying to point us toward the truth.”',
          badge: 'WILDCARD ALLY',
          onSelect: () => callbacks.onSetC208Theory('wildcard_ally'),
          next: [
            {
              speaker: 'SKYE',
              portrait: 'skye',
              mode: 'npc',
              freq: 'THREAD 4 // ASSESSMENT',
              text: '“I felt something strange when she stood in the rain at Place de l’Est... cold, hollow, almost sad. Still—don’t lower your guard if she shows up again.”',
              onDone: () => callbacks.onReturnToRoundtableHub(),
            },
          ],
        },
        {
          label: '“Doesn’t matter if she’s friend or foe—we’re pawns in a corporate trap unless we break Vercingetorix first.”',
          badge: 'PAWN IN A TRAP',
          onSelect: () => callbacks.onSetC208Theory('pawn_trap'),
          next: [
            {
              speaker: 'HOUSTON',
              portrait: 'houston',
              mode: 'npc',
              freq: 'THREAD 4 // ASSESSMENT',
              text: '“Exact right mindset, Pliskin. Never rely on a ghost whose paycheck you can’t read.”',
              onDone: () => callbacks.onReturnToRoundtableHub(),
            },
          ],
        },
      ],
    },
  ];
}

// =========================================================================
// ACT III: MITCH'S RED-EYE FLIGHT TO NEW YORK WITH DAMIAN'S SERVER DATA
// =========================================================================

export function buildEiffelAct3MitchDepartureDialogue(
  callbacks: EiffelDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      sfx: 'codec',
      text: '“Alright... listen to me, Pliskin. Hearing all of this laid out—NanoDigital bankrolling the ENS, super AI PROJECT: Athena, ForeignLegion gaming the bounty, and whatever’s going down at Notre Dame—it finally clicked.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Remember the encrypted server archive we pulled out of Damian’s terminal back at Suites La Rosière? I finished cross-referencing it with my NYPD case files an hour ago. Paired with Bituitus’s NanoDigital link, it’s ironclad—more than enough hard evidence to bring straight to the Commissioner back in New York.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“Wait—you’re heading to the airport right now?”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Caught the last red-eye boarding out of Charles de Gaulle before the midnight curfew locks the runways down. If I transmit Damian’s server files over the open Net, NanoDigital’s netrunners will scrub it before it hits Manhattan—I’m hand-carrying the drives straight to the Commissioner’s desk.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Don’t look so lonely, old man—I’m keeping 140.85 patched through the plane’s sat-uplink the whole flight. Call it my in-flight entertainment. We never really got a proper chance to catch up since you dropped into Paris, huh?”',
      choices: [
        {
          label: '“Watch your six on that plane, Mitch. Once we finish Vercingetorix, drinks in New York are on me.”',
          badge: 'OLD WAR BUDDIES',
          next: [
            {
              speaker: 'MITCH [CODEC]',
              portrait: 'mitch',
              mode: 'codec',
              freq: '140.85',
              text: '“Hah! Holding you to that, Iroquois—and none of that cheap Grizzly Grotto slop either. For Maria, for Damian, and for every poor bastard caught under these megacorps... go shut Vercingetorix down.”',
              onDone: () => callbacks.onCompleteEpisode(),
            },
          ],
        },
        {
          label: '“Get Damian’s server data to the Commissioner safely. Stay on 140.85—we’re moving on Notre Dame.”',
          badge: 'MISSION FOCUS',
          next: [
            {
              speaker: 'MITCH [CODEC]',
              portrait: 'mitch',
              mode: 'codec',
              freq: '140.85',
              text: '“Copy that, soldier. Boarding call’s lighting up now—I’ll ping you from cruising altitude the second you step inside the cathedral. Stay alive down there, all four of you.”',
              onDone: () => callbacks.onCompleteEpisode(),
            },
          ],
        },
      ],
    },
  ];
}

export function buildEiffelCodecHint(state: CampaignStateReader): DialogueNode[] {
  if (state.getFlag('eiffel.completed')) {
    return [
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        sfx: 'codec',
        text: '“Boarding the New York red-eye with Damian’s server drives secured. Head down to ForeignLegion’s convoy—next stop is Cathédrale Notre-Dame before midnight.”',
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
      text: '“Signal’s scrambled inside ForeignLegion’s private lift—finish up with Enora and call me once the room clears.”',
    },
  ];
}
