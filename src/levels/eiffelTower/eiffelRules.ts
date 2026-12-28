import type { CampaignStateReader } from '@/core/Types';

export const ENORA_ADVANCE_CREDITS = 1000;
export const ENORA_ADVANCE_STIMS = 2;
export const ENORA_KOSTIKA_STIMS = 1;

export type EiffelDealTerms = 'mercenary_advance' | 'kostika_guarantee' | 'no_deal';

export type EiffelTopicId =
  | 'nanodigital_athena'
  | 'foreignlegion_eu'
  | 'houston_verge'
  | 'c208_phantom';

export const EIFFEL_ROUNDTABLE_TOPICS: readonly EiffelTopicId[] = [
  'nanodigital_athena',
  'foreignlegion_eu',
  'houston_verge',
  'c208_phantom',
] as const;

export function getDiscussedTopicCount(state: CampaignStateReader): number {
  return EIFFEL_ROUNDTABLE_TOPICS.filter((id) =>
    Boolean(state.getFlag(`eiffel.topic.${id}`)),
  ).length;
}

export function allRoundtableTopicsDiscussed(state: CampaignStateReader): boolean {
  return getDiscussedTopicCount(state) >= EIFFEL_ROUNDTABLE_TOPICS.length;
}

export function describeNanoDigitalDisclosure(state: CampaignStateReader): string {
  const told = state.getFlag<boolean>('eiffel.toldEnoraNanoDigital');
  if (told === true) return 'Disclosed NanoDigital & Athena to Enora';
  if (told === false) return 'Withheld NanoDigital from ForeignLegion';
  return 'Unresolved';
}

export function describeEnoraDealTerms(state: CampaignStateReader): string {
  const terms = state.getFlag<string>('eiffel.dealTerms', '');
  if (terms === 'mercenary_advance') {
    return `Mercenary Advance (+$${ENORA_ADVANCE_CREDITS} & +${ENORA_ADVANCE_STIMS} Stims)`;
  }
  if (terms === 'kostika_guarantee') {
    return `Kostika Safe-Release Guarantee (+${ENORA_KOSTIKA_STIMS} Stim)`;
  }
  if (terms === 'no_deal') {
    return 'Refused All Favors — “A Deal With the Devil Is No Deal at All”';
  }
  return 'ForeignLegion Cordon Clearance';
}

export function describeHoustonEiffelTrust(state: CampaignStateReader): string {
  const trust = state.getFlag<boolean>('eiffel.trustHouston');
  if (trust === true) return 'Trusted Houston (Mitch’s Gut Read Confirmed)';
  if (trust === false) return 'Kept Guard Up Against Houston & Verge';
  return 'Unresolved';
}

export function describeC208Theory(state: CampaignStateReader): string {
  if (state.getFlag('eiffel.topic.c208_phantom')) {
    return 'Barcode Designation Identified: “C208” (Friend or Foe Unknown)';
  }
  return 'Unresolved';
}

export function getEiffelObjectiveText(state: CampaignStateReader): string {
  if (state.getFlag('eiffel.completed')) {
    return 'EPISODE COMPLETE — DEPARTING FOR NOTRE DAME';
  }
  if (state.getFlag('eiffel.mitchCallStarted')) {
    return 'MITCH CODEC [140.85] — DAMIAN’S DRIVES TO NEW YORK';
  }
  if (state.getFlag('eiffel.enoraDeparted')) {
    const discussed = getDiscussedTopicCount(state);
    return `CONSPIRACY ROUNDTABLE (${discussed}/${EIFFEL_ROUNDTABLE_TOPICS.length} THREADS)`;
  }
  if (state.getFlag('eiffel.kostikaShown')) {
    return 'NEGOTIATE TERMS WITH VP ENORA (FOREIGNLEGION)';
  }
  return 'MEETING WITH VP ENORA — EIFFEL TOWER RESTAURANT';
}
