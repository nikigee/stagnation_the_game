import type { CampaignStateReader } from '@/core/Types';

export type BaystateGangId =
  | 'maelstrom'
  | 'bozos'
  | 'tyger_claws'
  | 'weng_fang_tong'
  | 'princess';

export const BAYSTATE_GANG_IDS: readonly BaystateGangId[] = [
  'maelstrom',
  'bozos',
  'tyger_claws',
  'weng_fang_tong',
  'princess',
];

export const OTHER_GANG_IDS: readonly BaystateGangId[] = [
  'maelstrom',
  'bozos',
  'tyger_claws',
  'weng_fang_tong',
];

export function hasCheckedGang(state: CampaignStateReader, gang: BaystateGangId): boolean {
  return Boolean(state.getFlag(`ep9.dataterm.${gang}`));
}

export function getCheckedGangCount(state: CampaignStateReader): number {
  return BAYSTATE_GANG_IDS.filter((g) => hasCheckedGang(state, g)).length;
}

export function getCheckedOtherGangCount(state: CampaignStateReader): number {
  return OTHER_GANG_IDS.filter((g) => hasCheckedGang(state, g)).length;
}

/**
 * Princess's Gang stands out once the crew inspects Princess's dossier
 * AND at least 2 of the 4 insane/cutthroat Baystate gangs for contrast.
 */
export function isPrincessConsensusReady(state: CampaignStateReader): boolean {
  return hasCheckedGang(state, 'princess') && getCheckedOtherGangCount(state) >= 2;
}

export function getBaystateArrivalObjectiveText(state: CampaignStateReader): string {
  if (state.getFlag('ep9.completed')) {
    return 'ARRIVAL COMPLETE — OPEN BAYSTATE MAP [E] OR REVIEW DEBRIEF';
  }
  if (state.getFlag('act2.lead.princessUnlocked')) {
    return 'OPEN BAYSTATE CITY HOLOMAP — NORTHSIDE (DEX) OR MEDICAL CENTER (PRINCESS)';
  }
  if (state.getFlag('ep9.maelstromCleared')) {
    const count = getCheckedGangCount(state);
    if (count === 0) {
      return 'USE THE PUBLIC DATATERM TO RESEARCH BAYSTATE GANGS';
    }
    return `DATATERM: RESEARCH GANGS (${count}/5) — FIND A REASONABLE GANG`;
  }
  if (state.getFlag('ep9.maelstromTriggered')) {
    return 'CLEAR THE MAELSTROM AMBUSH BY DATATERM PLAZA';
  }
  return 'HEAD EAST TO THE PUBLIC DATATERM (CHECK GANGS)';
}

export function describeSelectedFirstLead(state: CampaignStateReader): string {
  const chosen = state.getFlag<string>('act2.selectedFirstLead');
  if (chosen === 'princess') {
    return 'Marked Medical Center Joytoys (In With Princess) first — both leads live on Holomap';
  }
  if (chosen === 'dex') {
    return 'Marked Northside Flathead Heist (Dexter DeShawn) first — both leads live on Holomap';
  }
  return 'Both Leads Live on Baystate City Holomap (Northside Flathead & Medical Center Joytoys)';
}
