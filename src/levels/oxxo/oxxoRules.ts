import type { CampaignStateReader, LevelPhase } from '@/core/Types';

export type HoustonTrustStance = 'cooperative' | 'cautious' | 'suspicious';
export type BarracksApproach =
  | 'undercover'
  | 'undercover_ambush'
  | 'alley_breach'
  | 'unentered';

export function validateOxxoPassphrase(choiceId: string): boolean {
  return choiceId === 'caesar';
}

export function isBarracksResolved(state: CampaignStateReader): boolean {
  if (state.getFlag('oxxo.barracksCleared')) {
    return true;
  }
  if (
    state.getFlag('oxxo.barracksAmbushed') ||
    state.getFlag<string>('oxxo.activeEncounter') === 'barracks'
  ) {
    return false;
  }
  return (
    Boolean(state.getFlag('oxxo.vercingetorixInspected')) ||
    Boolean(state.getFlag('oxxo.flyersInspected'))
  );
}

export function canTriggerMitchDiscovery(state: CampaignStateReader): boolean {
  return (
    Boolean(state.getFlag('oxxo.psychoDefeated')) &&
    Boolean(state.getFlag('oxxo.pingIntelExtracted')) &&
    isBarracksResolved(state)
  );
}

export function getOxxoObjectiveText(
  state: CampaignStateReader,
  phase: LevelPhase,
): string {
  if (phase === 'victory') {
    return 'EPISODE COMPLETE — CONTINUE TO LA PITT (EAST SIDE COMBAT ZONE)';
  }

  const activeEncounter = state.getFlag<string>('oxxo.activeEncounter', '');
  if (phase === 'combat') {
    if (activeEncounter === 'barracks') {
      return 'NEUTRALIZE THE HOSTILE ENS BARRACKS SQUAD!';
    }
    return 'SURVIVE THE CYBER-PSYCHO’S WRIST-GUN STICKUP!';
  }

  if (!state.getFlag('oxxo.interrogationDone')) {
    return 'INTERROGATE HOUSTON OUTSIDE OXXO CONVENIENCE STORE';
  }

  if (!state.getFlag('oxxo.convoyTriggered')) {
    return 'ENTER OXXO CONVENIENCE STORE AND QUESTION ZHAN PING';
  }

  if (!state.getFlag('oxxo.psychoDefeated')) {
    return 'STOP THE CYBER-PSYCHO STICKUP INSIDE OXXO';
  }

  if (!state.getFlag('oxxo.pingIntelExtracted') || !isBarracksResolved(state)) {
    const barracksUnlocked =
      Boolean(state.getFlag('oxxo.barracksUnlocked')) ||
      Boolean(state.getFlag('oxxo.backDoorUnlocked'));
    if (!barracksUnlocked) {
      return 'PASS ZHAN PING’S PASSPHRASE OR BREACH THE EAST ALLEY BACK DOOR';
    }
    if (!isBarracksResolved(state)) {
      return 'INVESTIGATE THE ENS BARRACKS BEHIND OXXO (PAINTING & LA PITT FLYERS)';
    }
    return 'EXTRACT FULL ENS INTEL FROM ZHAN PING';
  }

  if (!state.getFlag('oxxo.completed')) {
    return 'MEET MITCH OUTSIDE BY THE ZHENGDRIVE TAXI';
  }

  return 'INVESTIGATE OXXO CONVENIENCE STORE';
}

export function describeHoustonTrust(state: CampaignStateReader): string {
  const stance = state.getFlag<string>('oxxo.houstonTrust', 'cautious');
  switch (stance) {
    case 'cooperative':
      return 'Cooperative — Shared east-alley intel & spare stim (+1 Stim)';
    case 'suspicious':
      return 'Suspicious — Strained alliance on a short leash';
    case 'cautious':
    default:
      return 'Cautious — Guarded cooperation under Verge observation';
  }
}

export function describeBarracksApproach(state: CampaignStateReader): string {
  const method = state.getFlag<string>('oxxo.barracksEntryMethod', '');
  const ambushed = Boolean(state.getFlag('oxxo.barracksAmbushed'));
  if (method === 'undercover' && ambushed) {
    return 'Undercover ("Caesar" Passphrase) -> Barracks Ambush Cleared';
  }
  if (method === 'undercover') {
    return 'Undercover Infiltration ("Then it must be Caesar.")';
  }
  if (method === 'alley_breach') {
    return 'East Alley Back-Door Breach & Firefight';
  }
  return 'Unentered';
}
