import type { CampaignStateReader, DialogueNode } from '@/core/Types';
import {
  EIFFEL_ROUNDTABLE_TOPICS,
  ENORA_ADVANCE_CREDITS,
  ENORA_ADVANCE_STIMS,
  ENORA_KOSTIKA_STIMS,
  getDiscussedTopicCount,
  type EiffelDealTerms,
  type EiffelTopicId,
} from '@/levels/eiffelTower/eiffelRules';

export interface EiffelDialogueCallbacks {
  onShowKostikaTablet: () => void;
  onHideKostikaTablet: () => void;
  onLogForeignLegionBounty: () => void;
  onChooseNanoDigitalDisclosure: (toldEnora: boolean) => void;
  onChooseDealTerms: (terms: EiffelDealTerms) => void;
  onEnoraDepart: () => void;
  onHoustonStepAway: () => void;
  onHoustonReturn: () => void;
  onSelectRoundtableTopic: (topic: EiffelTopicId) => void;
  onSetHoustonTrust: (trusts: boolean) => void;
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
      text: 'The private glass lift glides past floodlit iron latticework and chimes open onto an almost empty luxury restaurant high above Paris. A couple of affluent business types glance up from distant tables, then look away fast as you and your allies step out. The Eiffel Tower.\n\nIt appears as if ForeignLegion has booked out the entire restaurant just to have this meeting. How *ostentatious*.',
    },
    {
      speaker: 'RAYNER [FOREIGNLEGION]',
      portrait: 'rayner',
      mode: 'npc',
      freq: 'FOREIGNLEGION',
      text: '“Center window table. Keep your hands where I can see them.”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'LE SOMMET // PRIVATE TABLE',
      sfx: 'lighter_flick',
      text: 'Sitting by the panoramic window is a sharp-featured woman with blonde hair, pulled back into a sleek ponytail. She puffs a cigarette as she enjoys a platter of fresh seafood. You can’t help but notice the ‘no smoking’ sign resting above her. You sit at the table.',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“So good to finally put a face on you. Sounds like you’ve had quite the night, hm?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“You can say that.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“Go ahead and eat something. Might as well since it’s my treat.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“I’m not hungry.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Is this... real seafood?”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“Yes, it is.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“There’s so much of it. Hah, it doesn’t smell like the synthetic stuff at all...”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'LE SOMMET // PRIVATE TABLE',
      text: 'Marcus eyes it cautiously, but also hungrily.\n\nHouston doesn’t hesitate—he scoops up a lobster tail and dips it into the sauce.',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Your loss, kid.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Careful, it might leave a bad taste in the mouth.”',
    },
    buildEnoraRecruitmentPitchNode(callbacks, false),
  ];
}

function buildEnoraRecruitmentPitchNode(
  callbacks: EiffelDialogueCallbacks,
  askedSoldier: boolean,
): DialogueNode {
  const choices: NonNullable<DialogueNode['choices']> = [];

  if (!askedSoldier) {
    choices.push({
      label: '“You’re a soldier?”',
      badge: 'ASK',
      next: [
        {
          speaker: 'ENORA [VP, FOREIGNLEGION]',
          portrait: 'enora_smoking',
          mode: 'npc',
          freq: 'FOREIGNLEGION VP',
          text: '“I was, once upon a time. I fought in North Africa for a while, did a brief stint in Scotland, too.”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'EIFFEL RESTAURANT',
          text: '“Hmmm, so did I...”',
        },
        {
          speaker: 'ENORA [VP, FOREIGNLEGION]',
          portrait: 'enora_smoking',
          mode: 'npc',
          freq: 'FOREIGNLEGION VP',
          text: '“I imagine we were on opposite sides in that conflict. But that’s no reason to hate someone. I imagine we fought for the same reasons.”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'EIFFEL RESTAURANT',
          text: '“I doubt it. PMCs fight for their hip-pockets. I fought for duty.”',
        },
        {
          speaker: 'ENORA [VP, FOREIGNLEGION]',
          portrait: 'enora_smoking',
          mode: 'npc',
          freq: 'FOREIGNLEGION VP',
          text: '“Regardless. My talents were better suited to management and leadership than it ever was racking rifles. Apparently, the Board agreed because here I am some years later as the Vice President of the company.”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'EIFFEL RESTAURANT',
          text: '“Congratulations.”',
        },
        {
          speaker: 'ENORA [VP, FOREIGNLEGION]',
          portrait: 'enora_smoking',
          mode: 'npc',
          freq: 'FOREIGNLEGION VP',
          text: '“Merci.”',
        },
        {
          speaker: 'NARRATOR',
          portrait: 'system',
          mode: 'narration',
          freq: 'LE SOMMET // PRIVATE TABLE',
          text: 'Marcus eyes her suspiciously.',
        },
        buildEnoraRecruitmentPitchNode(callbacks, true),
      ],
    });
  }

  choices.push(
    {
      label: '“Hm. More work would be good...”',
      badge: 'CONSIDER',
      next: [
        {
          speaker: 'ENORA [VP, FOREIGNLEGION]',
          portrait: 'enora_smoking',
          mode: 'npc',
          freq: 'FOREIGNLEGION VP',
          text: '*She smiles.* “Of course it would be. We’ll treat you far better than any government in the world will. There’s no sense sitting in a lonely apartment being abandoned while living off a meagre pension. In my eyes, that’s no way a soldier should be treated. A soldier needs a war, and we offer both the supply and the demand.”',
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'EIFFEL RESTAURANT',
          text: '“You seem to know a lot about me.”',
        },
        {
          speaker: 'ENORA [VP, FOREIGNLEGION]',
          portrait: 'enora_smoking',
          mode: 'npc',
          freq: 'FOREIGNLEGION VP',
          text: '“Does that surprise you?”',
        },
        ...buildEnoraJurisdictionAndKostikaNodes(callbacks),
      ],
    },
    {
      label: '“Not interested, lady.”',
      badge: 'REFUSE',
      next: [
        {
          speaker: 'ENORA [VP, FOREIGNLEGION]',
          portrait: 'enora_smoking',
          mode: 'npc',
          freq: 'FOREIGNLEGION VP',
          text: '“What a shame. Here I thought you were sensible.”',
        },
        ...buildEnoraJurisdictionAndKostikaNodes(callbacks),
      ],
    },
  );

  return {
    speaker: 'ENORA [VP, FOREIGNLEGION]',
    portrait: 'enora_smoking',
    mode: 'npc',
    freq: 'FOREIGNLEGION VP',
    text: askedSoldier
      ? '“So, fossil—what do you say to going the private route?”'
      : '“Iroquois Pliskin. The soldier. War’s changed, you clearly haven’t caught up. You know, there’s always far greater rewards and benefits going the private route. More work too; *we’re the soldiers of peace time*, after all. Of course, you’d have to ditch being a fossil, pick up some augs.”',
    choices,
  };
}

function buildEnoraJurisdictionAndKostikaNodes(
  callbacks: EiffelDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'alert',
      freq: 'FOREIGNLEGION VP',
      text: '“Anyway, I thought I made it clear to every corporation in this city that the ENS was *our* jurisdiction. We’ve been tracking Bituitus and the ENS for months now, and yet here you are coming in like a rapid-onset roach infestation. Bituitus was not *yours* to kill.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Months? You’re telling me ForeignLegion knew where Bituitus was operating out of this whole time—and sat on your hands while people died?”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“Get off your high horse. Making a move before tonight was simply uneconomical. We were waiting for Brussels to panic enough to raise the security bounty to a respectable margin.”',
      onDone: () => callbacks.onLogForeignLegionBounty(),
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“I have a duty myself; my soldiers rely on me delivering a steady, clean pace of predictable growth. It’s just good business. Like it or not, but the largest PMC in the world can’t just swoop in whenever a stray child litters in the park or a certain hooligan vandalises a billboard... There’s no money in that.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Hmpf.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“So which corp hired you?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“We don’t work for the corps.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“Well, that’s not a good thing to admit. Murder is illegal, you know.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“And him?” *She makes a quick gesture toward Houston with her cigarette.*',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '*(He glances nervously toward you, then the others. Then finally back at Enora.)* “Verge...”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“Ha! The Social Media company? What could they possibly want with the ENS?”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“It didn’t start off like that... I was just investigating psychic activity... I kind of got caught up in this.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      text: '“Obviously. If your bosses had any sense, they’d think twice about crossing one of the big-three.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'alert',
      freq: 'FOREIGNLEGION VP',
      text: '“Oh well, doesn’t matter—because as of ten minutes ago, you work for me now. Unless you’d like to leave this tower in body bags?”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'HOLO-TABLET FEED',
      sfx: 'holo_beep',
      onEnter: () => callbacks.onShowKostikaTablet(),
      text: 'Enora slides a matte-black tablet across the white linen. A crimson live-cam feed flickers on—showing Kostika sitting in a lonely cell by himself.',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'FOREIGNLEGION VP',
      onEnter: () => callbacks.onHideKostikaTablet(),
      text: '“Picked this one up from an EU prison cell. You’ll find I have many connections with the government. Knowing that, care to disclose what Bituitus gave you before you killed him?”',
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
              text: '*(For half a heartbeat, Enora’s icy composure cracks.)* “...NanoDigital? Funding terrorists inside the European Union?”',
            },
            {
              speaker: 'ENORA [VP, FOREIGNLEGION]',
              portrait: 'enora_smoking',
              mode: 'npc',
              freq: 'FOREIGNLEGION VP',
              text: '“Fascinating. If American money is caught behind an attack on Notre Dame, Brussels will triple our budget by sunrise. And you four are going to hand me Vercingetorix’s head on a silver platter.”',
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
              text: '“Holding cards close to your chest? Fine—I don’t really care. Notre Dame is locked inside the EU Garrison’s 10 PM curfew cordon, which means you can’t get within three blocks without ForeignLegion clearance.”',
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
      text: '“Here’s what I’m offering you. I’ll let you keep doing whatever it is you’re doing. You get to stop Vercingetorix and whatever he is planning, and we’ll slip you past the curfew. All I ask in exchange is that you let ForeignLegion claim responsibility for having stopped the attack. I think it’s a win-win situation for the both of us.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'CONTRACT TERMS',
      text: '“And if we fail, you get to wash your hands of the affair without any hit to ForeignLegion’s reputation.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'CONTRACT TERMS',
      text: '“Right. In addition, if you do manage to stop him, it’ll be a lot cheaper than if I had to send in my own high-security guys.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'CONTRACT TERMS',
      text: '“Smart.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'CONTRACT TERMS',
      text: '“Still seems riskier to trust us amateurs than your own professionals.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'CONTRACT TERMS',
      text: '“There is no risk. She still makes out the winner here. A successful terror attack just means more public funding toward the military-industrial complex.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'CONTRACT TERMS',
      text: '“So no matter what, you win here?”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'CONTRACT TERMS',
      text: '“Right again.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'CONTRACT TERMS',
      text: '“But I should add, if we can avoid senseless civilian deaths, I would prefer that. Contrary to expectations, I do prioritize less pain and suffering in this world if I can help it. So do try your best.”',
    },
    {
      speaker: 'ENORA [VP, FOREIGNLEGION]',
      portrait: 'enora_smoking',
      mode: 'npc',
      freq: 'CONTRACT TERMS',
      text: '“I’m not unreasonable. I assume you have some terms on your end? I could free Kostika just like that, for instance...”',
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
              text: `“Hah. Maybe the old soldier *is* learning how the new world works. Rayner—drop ${ENORA_ADVANCE_STIMS} trauma stims on the table and wire $${ENORA_ADVANCE_CREDITS} to Pliskin’s burner. Cheap insurance for a hundred-million-credit contract.”`,
            },
            ...buildEnoraDepartureBeatNodes(callbacks),
          ],
        },
        {
          label: `Prioritize Kostika: “Keep your blood money—put a signed, time-locked release order on Kostika right now, plus emergency meds.”`,
          badge: `KOSTIKA GUARANTEE + ${ENORA_KOSTIKA_STIMS} STIM`,
          onSelect: () => callbacks.onChooseDealTerms('kostika_guarantee'),
          next: [
            {
              speaker: 'ENORA [VP, FOREIGNLEGION]',
              portrait: 'enora_smoking',
              mode: 'npc',
              freq: 'CONTRACT SIGNED',
              sfx: 'holo_beep',
              text: '“Sentimentality. Adorable—and cheaper for my ledger. Done: once Notre Dame is neutralized, Kostika’s release order clears and he walks out a free man. Rayner, leave them a trauma stim and the cordon transponders.”',
            },
            ...buildEnoraDepartureBeatNodes(callbacks),
          ],
        },
        {
          label: 'Prioritize your principles: “We don’t want anything from you. Just let us do what needs to be done, and then *we’re* done. A deal with the devil is no deal at all.”',
          badge: 'NOTHING',
          onSelect: () => callbacks.onChooseDealTerms('no_deal'),
          next: [
            {
              speaker: 'ENORA [VP, FOREIGNLEGION]',
              portrait: 'enora_smoking',
              mode: 'npc',
              freq: 'NO TERMS',
              text: '“An honourable fool. But I respect it. Cheaper for me, anyway.”',
            },
            {
              speaker: 'NARRATOR',
              portrait: 'system',
              mode: 'narration',
              freq: 'LE SOMMET // PRIVATE TABLE',
              text: 'Houston glances in your direction, annoyed by your decision.\n\nMarcus and Skye seem to respect it, however.',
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
      text: '*(She crushes her cigarette directly into an untouched oyster shell and rises smoothly as her phone chimes.)* “The armored convoy downstairs will drop you at the Notre Dame bridge cordon whenever you’re finished drying off. Don’t disappoint me, boys. The clock strikes twelve in ninety minutes.”',
      onDone: () => callbacks.onEnoraDepart(),
    },
  ];
}

// =========================================================================
// ACT II: CONSPIRACY ROUNDTABLE (CREW + MITCH ON CODEC 140.85, HOUSTON AWAY)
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
      text: 'Enora, Rayner, and the ForeignLegion guards walk back into the glass elevator and depart.',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'LE SOMMET // PRIVATE TABLE',
      text: 'For the first time all night, the room falls quiet—just rain ticking softly against the observation glass and the sprawl of Paris stretching out around you.',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“I don’t like her.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“We can tell.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Before we go any further, we need to call Mitch. Too many damn pieces but the board is too small right now.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      sfx: 'codec',
      text: '“Pliskin! Am I reading this right? You guys are in the Eiffel Tower right now? The hell you doing there? Sightseeing?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“It’s complicated. We got picked up by ForeignLegion.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“*The* ForeignLegion? One of the big-three?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Is there any other? They’ve strong-armed us into working for them.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Shit...”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      sfx: 'holo_beep',
      text: '“Wait, hold on... I’m getting a call from my boss.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“What?”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“It’s important. I can’t decline. I’ll be back, promise, okay?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Hm...”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'LE SOMMET // PRIVATE TABLE',
      onEnter: () => callbacks.onHoustonStepAway(),
      text: 'He gets up, leaves the table, and heads toward a quiet corner of the nearly-empty restaurant.',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“As of right now, their objectives are the same as our own; stopping Vercingetorix and the ENS. Grab a chair, Mitch—we need to talk through what we’re actually walking into.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“This whole thing is getting far more complicated than I would like. I’m just hoping we still have a clean exit.”',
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
      'ForeignLegion & the EU — Why did Brussels wait while the ENS grew?',
      'PMC PROFIT',
    ),
    topicChoice(
      'houston_verge',
      'Houston & Verge — While he’s on his phone call, where does he really fit in?',
      'VERGE',
    ),
    topicChoice(
      'c208_phantom',
      'The Grey-Poncho Cyborg Woman — Who is she, and what did Marcus spot on her arm?',
      'THE PHANTOM',
    ),
  ];

  // Once the player has explored at least 2 threads (or all 4), allow advancing to Houston's return & Mitch's flight
  if (discussed >= 2) {
    choices.push({
      label:
        discussed >= total
          ? 'We’ve covered every angle — wrap up as Houston heads back to the table.'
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
          ? 'Houston paces in the far corner on his private call while Mitch listens on 140.85. Pick which thread of the conspiracy to unpack:'
          : discussed < total
            ? `You’ve unpacked ${discussed} of ${total} conspiracy threads while Houston is away. Which angle do you want to press next?`
            : 'Every major piece of the Paris conspiracy is now on the table. Revisit any thread or wrap up as Houston heads back from his phone call.',
      choices,
    },
  ];
}

export function buildRoundtableTopicDialogue(
  topic: EiffelTopicId,
  state: CampaignStateReader,
  callbacks: EiffelDialogueCallbacks,
): DialogueNode[] {
  // ---- THREAD 1: NanoDigital & PROJECT: Athena ----
  if (topic === 'nanodigital_athena') {
    const toldEnora = Boolean(state.getFlag('eiffel.toldEnoraNanoDigital'));
    const tailNodes: DialogueNode[] = [
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'THREAD 1 // NANODIGITAL',
        text: '“Like any corp, the reasons inevitably always just become either money or control. That’s what I bet.”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“I just realised something else, too. Maria... I already told you she was an AI researcher... it means NanoDigital are probably the ones who killed her, Pliskin.”',
      },
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'codec',
        freq: '140.85',
        text: '“...You’re probably right.”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“I’m gonna destroy them, Pliskin. You hear!? I’ll ruin ’em.”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“A corporation... murdering US citizens... what has the world come to?”',
      },
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        freq: 'THREAD 1 // NANODIGITAL',
        text: '“Might be good we have ForeignLegion on our side, then.”',
      },
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'THREAD 1 // NANODIGITAL',
        text: '“What did you say?”',
      },
      {
        speaker: 'SKYE',
        portrait: 'skye',
        mode: 'npc',
        freq: 'THREAD 1 // NANODIGITAL',
        text: '“...Well, they’re basically just as big as NanoDigital, right? They’d do a lot more to hurt them than we ever could, is all I’m saying.”',
        onDone: () => callbacks.onReturnToRoundtableHub(),
      },
    ];

    return [
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'npc',
        freq: 'THREAD 1 // NANODIGITAL',
        text: '“Let’s start with the elephant in the room: NanoDigital—the largest megacorp in the world—is secretly funding the ENS and gave Vercingetorix the AI. Why?”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“NanoDigital!? ForeignLegion... NanoDigital... that’s two out of three big-three megacorps... Seriously, what the hell is going on?”',
      },
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'THREAD 1 // NANODIGITAL',
        text: toldEnora
          ? '“Well, ForeignLegion *had* no idea about the AI—until Pliskin dropped it right in Enora’s lap five minutes ago.”'
          : '“As far as we can tell, ForeignLegion is just interested in the ENS, they had no idea about the AI.”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: toldEnora
          ? '“Wait—you told Enora about Athena? Well, hell, maybe putting ForeignLegion on NanoDigital’s scent isn’t the worst play we’ve made tonight.”'
          : '“Well thank god for that.”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“...Thinking about it though, it does explain a lot. The ENS suddenly becoming the largest terror organisation in the country through *their* funding. But what the hell could the ENS possibly offer NanoDigital? And what does an AI have to do with it all? How do these terrorists know about PROJECT: Athena?”',
        choices: [
          {
            label: '“A power-play against the EU or ForeignLegion?”',
            badge: 'GEOPOLITICS',
            next: [
              {
                speaker: 'MITCH [CODEC]',
                portrait: 'mitch',
                mode: 'codec',
                freq: '140.85',
                text: '“Could be. Nothing shakes loose a rival superpower’s markets faster than a manufactured crisis right in its capital.”',
              },
              ...tailNodes,
            ],
          },
          {
            label: '“Something to do with the Shroud? The ENS are psychics.”',
            badge: 'THE SHROUD',
            next: [
              {
                speaker: 'SKYE',
                portrait: 'skye',
                mode: 'npc',
                freq: 'THREAD 1 // PROJECT: ATHENA',
                text: '“Madame sensed the virus in my head and said it felt tied straight to the Shroud... whatever Athena is, it isn’t ordinary code.”',
              },
              ...tailNodes,
            ],
          },
          {
            label: '“I have no damn idea. Something else entirely, I bet.”',
            badge: 'UNKNOWN',
            next: [
              {
                speaker: 'MITCH [CODEC]',
                portrait: 'mitch',
                mode: 'codec',
                freq: '140.85',
                text: '“Honestly? Same here. And that’s what makes me nervous.”',
              },
              ...tailNodes,
            ],
          },
        ],
      },
    ];
  }

  // ---- THREAD 2: ForeignLegion & the EU ----
  if (topic === 'foreignlegion_eu') {
    return [
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'THREAD 2 // FOREIGNLEGION',
        text: '“Okay, so Enora basically bragged to our faces that ForeignLegion stood by and watched the ENS grow for months without doing anything. All because the bounty wasn’t juicy enough for them yet.”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“Well, there you have it. Exactly what was driving me insane back at the gas station! Remember how I told you it made no sense the EU military was doing nothing about the ENS? Well, now we know why; they were waiting for the private PMC to do it for them—and they were only going to do it after they got a blank check for it. Corruption from head-to-toe.”',
      },
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'npc',
        freq: 'THREAD 2 // FOREIGNLEGION',
        text: '“Ironic, the EU is all about rules and regulation. Out of all the superpowers, you’d expect them to have the greatest leash on its corps.”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“Apparently, it’s more of a symbiosis. Both beating organs bound in a cohesive ‘will of the nation’. Slaves to a geopolitical reality. But that doesn’t mean certain people can’t profit from the arrangement.”',
      },
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'npc',
        freq: 'THREAD 2 // FOREIGNLEGION',
        text: '“Meanwhile in America, it’s more like the corps run the country.”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“Ain’t that the truth.”',
      },
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'THREAD 2 // FOREIGNLEGION',
        text: '“You all talk fancy, I don’t see the difference, though. The whole world is a slave to capital.”',
      },
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'npc',
        freq: 'THREAD 2 // FOREIGNLEGION',
        text: '“Soldiers of peacetime... Once upon a time, wars were fought for territory or oil. Now these PMCs farm terror cells like livestock.”',
      },
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'THREAD 2 // EU CURFEW',
        text: '“And the EU now has an excuse to go after the psychics—paint them all as ENS fanatics...”',
        onDone: () => callbacks.onReturnToRoundtableHub(),
      },
    ];
  }

  // ---- THREAD 3: Houston & Verge ----
  if (topic === 'houston_verge') {
    const closeNode: DialogueNode = {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Either way, for now... The ENS is our top-priority.”',
      onDone: () => callbacks.onReturnToRoundtableHub(),
    };

    return [
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'codec',
        freq: 'THREAD 3 // VERGE & HOUSTON',
        text: '“Hey, Mitch. How do you think Verge fits into all of this?”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“Referring to our corpo friend? Truth is, I have no damn idea. Biggest mystery on the table thus far, I reckon. All I can say is that the guy is probably more useful right now as an ally rather than as an enemy, and Verge itself is small-time compared to the big boys.”',
      },
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'codec',
        freq: '140.85',
        text: '“I think there’s plenty bigger mysteries at the moment.”',
      },
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'THREAD 3 // VERGE & HOUSTON',
        text: '“Telling me the social media platform we all use is small time?”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“Yeah, kid—that’s exactly what I’m saying. If I had to put money on it, I bet Verge has even less of an idea of what’s going on right now compared to us. That’s our biggest advantage at the moment.”',
      },
      {
        speaker: 'MARCUS',
        portrait: 'marcus',
        mode: 'npc',
        freq: 'THREAD 3 // VERGE & HOUSTON',
        text: '“I don’t like him—or his corp. I think he knows more than he lets on.”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“Actually, I don’t know about that... call it a gut intuition, but I think even if the people behind him are sinister, the man himself is just a poor, confused pawn. More so one of us than one of them, if you catch my drift.”',
      },
      {
        speaker: 'PLISKIN',
        portrait: 'pliskin',
        mode: 'codec',
        freq: '140.85',
        text: '“Hmmm...”',
      },
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: '140.85',
        text: '“What do you think, Pliskin? Do you trust him?”',
        choices: [
          {
            label: '“Yeah, I trust him.”',
            badge: 'TRUST',
            onSelect: () => callbacks.onSetHoustonTrust(true),
            next: [
              {
                speaker: 'MITCH [CODEC]',
                portrait: 'mitch',
                mode: 'codec',
                freq: '140.85',
                text: '“Good enough for me. If you’ve got his back, I’ll trust your read.”',
              },
              closeNode,
            ],
          },
          {
            label: '“No, I don’t.”',
            badge: 'DISTRUST',
            onSelect: () => callbacks.onSetHoustonTrust(false),
            next: [
              {
                speaker: 'MITCH [CODEC]',
                portrait: 'mitch',
                mode: 'codec',
                freq: '140.85',
                text: '“Smart to stay sharp. Keep an eye on him once the shooting starts.”',
              },
              closeNode,
            ],
          },
        ],
      },
    ];
  }

  // ---- THREAD 4: The Grey-Poncho Cyborg Woman (C208) ----
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'THREAD 4 // CYBORG WOMAN',
      text: '“Okay, how has no one mentioned the cyborg ninja yet?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'THREAD 4 // CYBORG WOMAN',
      text: '“Cyborg ninja?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'THREAD 4 // CYBORG WOMAN',
      text: '“The woman with the poncho...”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'THREAD 4 // CYBORG WOMAN',
      text: '“Hah, I know. Cyborg ninja.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Any clues?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“Nope.”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'THREAD 4 // CYBORG WOMAN',
      text: '“None here.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Well, she was helpful at first. She gave us the location of La Pitt.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“After disarming me. That kinda CQC, Mitch... the speed, the technique, the strength. It’s like nothing I’d ever seen before.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Don’t tell me you admire her.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“I do. I’m not easy to disarm, either. I’ve never met someone who could rival me like that. She’s enhanced, clearly, but not just that. She has serious training.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Interesting... NanoDigital?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“Maybe... but... her tech—it just seems too advanced, even for the corps, if that makes any sense. She was standing *on top* of the river, that kinda tech—straight out of a sci-fi movie, I wouldn’t even believe it if I didn’t see it myself.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'THREAD 4 // CYBORG WOMAN',
      text: '“Well, not to be rude but, technology has come a long way since you were in the army, old man...”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'THREAD 4 // CYBORG WOMAN',
      text: '“Not that far!”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“And then she killed Bituitus right in front of you all, almost taking you out with him.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'THREAD 4 // CYBORG WOMAN',
      text: '“There is one clue... did anyone else see it?”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“See what?”',
    },
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'LE SOMMET // PRIVATE TABLE',
      text: 'Marcus glances awkwardly before exhaling.',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'THREAD 4 // C208',
      text: '“On her bodysuit... on the arm... there was a barcode, and above it were the words ‘C208’...”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'THREAD 4 // C208',
      text: '“C208? You sure?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'THREAD 4 // C208',
      text: '“Really? I was the only one who saw it? Well, yes. I’m certain of it.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“In fairness, I’m doing this over Wi-Fi. So what is that then? A name? Unit designation? Is she an android, maybe?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'THREAD 4 // C208',
      text: '“I don’t know... she seemed human enough. Hard to tell though with the poncho and rain.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“Well, ‘C208’ is something. Better than nothing.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Friend or foe... 2 be C’een...”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“That was awful.”',
      onDone: () => callbacks.onReturnToRoundtableHub(),
    },
  ];
}

// =========================================================================
// ACT III: HOUSTON RETURNS PALE & MITCH’S RED-EYE FLIGHT TO NEW YORK
// =========================================================================

export function buildEiffelAct3MitchDepartureDialogue(
  callbacks: EiffelDialogueCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'LE SOMMET // PRIVATE TABLE',
      onEnter: () => callbacks.onHoustonReturn(),
      text: 'Houston wanders back to the table and sits down, slightly shaky. His face is pale and white, like he had seen a ghost.',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“What’s wrong?”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Nothing... it’s just. Bad work call.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Bad work call?”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Hah... yeah. That’s what I said. Let’s just say I’m not going to be clocking off any time soon. I just got officially assigned to you guys on this investigation full time. That’s all.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Great... you’re really welcome here...”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Welcome back, Houston.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Hi Mitch...”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“So Verge wants this Vercingetorix guy taken out too?”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“That’s right. I’m uh, something of a journalist at Verge—that’s actually what most of my career is. My higher-ups have taken a great interest in this conspiracy theory. Guess we’ll just have to see how deep the rabbit hole goes, right?”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Well, we take out Vercingetorix, that’s the job over, right?”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“I don’t know about that, but at the very least we’ll also need to get our hands on whatever this ‘PROJECT: Athena’ is. We heard from Bituitus that NanoDigital had given the ENS access to it, so logic dictates that through Vercingetorix we should have access too.”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“And the virus slowly eating away at my head will only purge itself if it’s deployed to it...”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Thus saving the DJ’s life.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“So the plan is clear, then: Stop Vercingetorix and the ENS at the Notre Dame. Recover PROJECT: Athena. Deploy the virus.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“And NanoDigital?”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Glad you god damn asked.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Remember the data we pulled from Damian’s servers back at the Suites La Rosière? I finished cross-referencing it with my NYPD case files an hour ago. Paired with the ENS’ newfound NanoDigital link, it’s ironclad—more than enough hard evidence to bring straight back to New York.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“NanoDigital is going down. Tonight. I’m heading back to New York.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“Wait—you’re heading back to the airport?”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Boarding the last red-eye out of Charles de Gaulle right as we speak. I’m not about to let their Netrunners get their grubby little hands on this data, I’m hand-carrying the drives straight to the DA’s office.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Don’t look so lonely, Pliskin—I’m keeping 140.85 patched through the plane’s sat-uplink the whole flight. Call it my in-flight entertainment. We never really got a proper chance to catch up since you dropped into Paris, huh?”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“Once we’re finished up here, drinks in New York are on me.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Ha! I’ll hold you to that, Pliskin—it better not be the cheap crap, either.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'codec',
      freq: '140.85',
      text: '“It won’t be. Because I’ll be paying for it with the money you gave me.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Damn right. For Maria, for Damian, and for every poor bastard caught under these megacorps... go shut Vercingetorix down.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'EIFFEL RESTAURANT',
      text: '“Safe flight, man.”',
    },
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      text: '“Thanks, kid. Give ’em hell.”',
      onDone: () => callbacks.onCompleteEpisode(),
    },
  ];
}

export function buildEiffelCodecHint(state: CampaignStateReader): DialogueNode[] {
  return [
    {
      speaker: 'MITCH [CODEC]',
      portrait: 'mitch',
      mode: 'codec',
      freq: '140.85',
      sfx: 'codec',
      text: state.getFlag('eiffel.completed')
        ? '“I’m buckled in on the red-eye to New York with Damian’s drives, Pliskin. 140.85 stays hot the whole flight—head down to ForeignLegion’s trucks and shut Notre Dame down.”'
        : '“Stay sharp up there, Pliskin. Finish hearing Enora out and get back on 140.85 the second she walks out.”',
    },
  ];
}
