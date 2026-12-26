import type { CampaignStateReader } from '@/core/Types';

export const ENORA_ADVANCE_CREDITS = 1000;
export const ENORA_ADVANCE_STIMS = 2;
export const ENORA_KOSTIKA_STIMS = 1;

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
  return 'ForeignLegion Cordon Clearance';
}

export function describeC208Theory(state: CampaignStateReader): string {
  const theory = state.getFlag<string>('eiffel.c208Theory', '');
  if (theory === 'threat') return 'Hostile Cleaner — Expect Ambush at Notre Dame';
  if (theory === 'wildcard_ally') return 'Reluctant Wildcard — Steering Us Toward the Truth';
  if (theory === 'pawn_trap') return 'Corporate Puppeteer — Using Us as Bait';
  return 'Unresolved';
}

export function getEiffelObjectiveText(state: CampaignStateReader): string {
  if (state.getFlag('eiffel.completed')) {
    return 'EPISODE COMPLETE — DEPARTING FOR NOTRE DAME';
  }
  if (state.getFlag('eiffel.mitchCallStarted')) {
    return 'MITCH CODEC [140.85] — DAMIAN’S SERVER DATA TO NYPD';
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
