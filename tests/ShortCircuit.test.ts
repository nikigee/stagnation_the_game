import { describe, expect, it } from 'vitest';
import { CampaignState, createInitialSaveData } from '@/core/CampaignState';
import { getActiveBaystatePins } from '@/data/baystateMapData';
import { EVIDENCE_LIST } from '@/data/evidence';
import {
  buildLivewireDialogue,
  buildNetrunnerKestrelDialogue,
  buildNetrunnerNullDialogue,
  buildNetrunnerVexDialogue,
  buildPrincessSuvAmbushDialogue,
  buildShortCircuitIntroDialogue,
} from '@/data/dialogues/shortCircuitDialogues';
import {
  canLeaveShortCircuit,
  describePrincessPickupTone,
  getShortCircuitObjectiveText,
  getTalkedNetrunnerCount,
} from '@/levels/shortCircuit/shortCircuitRules';
import { SHORT_CIRCUIT_LEVEL_DEFINITION } from '@/levels/shortCircuit/shortCircuitMapData';

describe('Act II Episode 11 — Short Circuit', () => {
  it('wires pin_act2_short_circuit to act2_short_circuit once both 10A and 10B are complete', () => {
    const state = new CampaignState(createInitialSaveData('act2_baystate_arrival'));
    state.setFlag('act2.done.dex_robot', true);
    state.setFlag('act2.done.interview_joytoys', true);

    const pins = getActiveBaystatePins(state);
    const scPin = pins.find((p) => p.id === 'pin_act2_short_circuit');
    expect(scPin).toBeDefined();
    expect(scPin?.targetLevelId).toBe('act2_short_circuit');
    expect(scPin?.actionLabel).toContain('LAUNCH');
  });

  it('tracks Livewire, netrunner patrons, elevator unlock, and SUV ambush tone', () => {
    const state = new CampaignState(createInitialSaveData('act2_short_circuit'));
    expect(canLeaveShortCircuit(state)).toBe(false);
    expect(getTalkedNetrunnerCount(state)).toBe(0);
    expect(getShortCircuitObjectiveText(state, 'short_circuit_bar')).toContain('LIVEWIRE');

    state.setFlag('ep11.talked.livewire', true);
    expect(canLeaveShortCircuit(state)).toBe(true);

    state.setFlag('ep11.talked.vex', true);
    state.setFlag('ep11.talked.kestrel', true);
    expect(getTalkedNetrunnerCount(state)).toBe(2);
    expect(getShortCircuitObjectiveText(state, 'short_circuit_bar')).toContain('(2/3)');

    state.setFlag('act2.princessPickupTone', 'guarded');
    expect(describePrincessPickupTone(state)).toContain('safeties');
  });

  it('defines rooftop bar and street exit zones plus 3 evidence entries', () => {
    expect(SHORT_CIRCUIT_LEVEL_DEFINITION.zones.short_circuit_bar).toBeDefined();
    expect(SHORT_CIRCUIT_LEVEL_DEFINITION.zones.argus_street_exit).toBeDefined();
    const scEvidence = EVIDENCE_LIST.filter((e) => e.levelId === 'act2_short_circuit');
    expect(scEvidence.length).toBe(3);
  });

  it('keeps Episode 11 dialogue spoiler-free and protects currency & Skye rules', () => {
    const callbacks = {
      onLivewireTalked: () => {},
      onNetrunnerTalked: () => {},
      onAmbushResolved: () => {},
    };
    const allNodes = [
      ...buildShortCircuitIntroDialogue(),
      ...buildLivewireDialogue(false, 0, callbacks),
      ...buildNetrunnerVexDialogue(false, callbacks),
      ...buildNetrunnerKestrelDialogue(false, callbacks),
      ...buildNetrunnerNullDialogue(false, callbacks),
      ...buildPrincessSuvAmbushDialogue(callbacks),
    ];

    const fullText = allNodes
      .map((n) => `${n.speaker}: ${n.text} ${(n.choices ?? []).map((c) => c.label).join(' ')}`)
      .join('\n');

    const forbiddenSpoilers = [
      'Olympus',
      'High Council',
      'Black Triangle',
      'Athena 2.0',
      'Pondsmith',
      'Melina',
      'PROJECT: Singularity',
      'Cai Zheng',
      'Statue of Liberty',
      '€',
      'Eurocredit',
    ];
    for (const term of forbiddenSpoilers) {
      expect(fullText.toLowerCase()).not.toContain(term.toLowerCase());
    }

    // Confirm Livewire knows Hades personally & she went quiet at the start of the year
    expect(fullText).toContain('net-forums');
    expect(fullText).toContain('start of the year');
    // Confirm patrons rank her top 10 NA newcomer & assume she's a guy
    expect(fullText.toLowerCase()).toContain('top ten');
    expect(fullText.toLowerCase()).toContain('newcomer');
    // Confirm black SUV ambush choice exists
    const choiceNode = buildPrincessSuvAmbushDialogue(callbacks).find((n) => n.choices?.length);
    expect(choiceNode?.choices?.length).toBe(2);
  });
});
