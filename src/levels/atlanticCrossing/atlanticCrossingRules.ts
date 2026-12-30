import type { CampaignStateReader } from '@/core/Types';

export type VtolCompanionId = 'marcus' | 'houston' | 'skye' | 'rich';

export const VTOL_COMPANIONS: readonly VtolCompanionId[] = [
  'marcus',
  'houston',
  'skye',
  'rich',
] as const;

export const MARCUS_TOPICS = ['crew_germany', 'art_paris', 'mitch_athena'] as const;
export type MarcusTopicId = (typeof MARCUS_TOPICS)[number];

export const HOUSTON_TOPICS = ['wound', 'paris_mitch', 'baystate'] as const;
export type HoustonTopicId = (typeof HOUSTON_TOPICS)[number];

export const SKYE_TOPICS = ['virus_head', 'america'] as const;
export type SkyeTopicId = (typeof SKYE_TOPICS)[number];

export const RICH_TOPICS = ['mitch', 'baystate_primer', 'smuggling_run'] as const;
export type RichTopicId = (typeof RICH_TOPICS)[number];

export function hasTalkedToCompanion(
  state: CampaignStateReader,
  companion: VtolCompanionId,
): boolean {
  return Boolean(state.getFlag(`ep8.talked.${companion}`));
}

export function getTalkedCrewCount(state: CampaignStateReader): number {
  let count = 0;
  for (const id of ['marcus', 'houston', 'skye'] as const) {
    if (hasTalkedToCompanion(state, id)) count++;
  }
  return count;
}

export function getUntalkedCrewNames(state: CampaignStateReader): string[] {
  const missing: string[] = [];
  if (!hasTalkedToCompanion(state, 'marcus')) missing.push('Marcus');
  if (!hasTalkedToCompanion(state, 'houston')) missing.push('Houston');
  if (!hasTalkedToCompanion(state, 'skye')) missing.push('Skye');
  return missing;
}

export function describeMarcusVtolOutlook(state: CampaignStateReader): string {
  const stance = state.getFlag<string>('act2.marcusOutlook');
  if (stance === 'empathy') {
    return 'Grounded — Separating People From Systems, Focused on Athena';
  }
  if (stance === 'fire') {
    return 'Fierce — Ready to Burn PROJECT: Athena Down for His Crew';
  }
  return hasTalkedToCompanion(state, 'marcus')
    ? 'Checked In — Neo-Jacobins Safe in Germany'
    : 'Left Quietly in Thought Over Paris';
}

export function describeHoustonVtolRapport(state: CampaignStateReader): string {
  const rapport = state.getFlag<string>('act2.houstonVtolRapport');
  if (rapport === 'solidarity') {
    return 'Brief Crack in the Stoic Mask — Quiet Solidarity Established';
  }
  if (rapport === 'pressed') {
    return 'Guarded — Deflected Questions Behind Cold Composure';
  }
  return hasTalkedToCompanion(state, 'houston')
    ? 'Checked In — Stoic & Keeping Distance'
    : 'Kept to Himself on the North Bench';
}

export function describeSkyeVtolStatus(state: CampaignStateReader): string {
  return hasTalkedToCompanion(state, 'skye')
    ? 'Calm & Quiet — Virus Hum Eased Over Ocean, Needs No-Poz Soon'
    : 'Resting Quietly With Headphones in Aft Bay';
}

/**
 * Concise HUD objective text (<= 48 chars to prevent HUD overlap on 1280px & iPad).
 */
export function getAtlanticCrossingObjectiveText(state: CampaignStateReader): string {
  if (state.getFlag('ep8.completed')) {
    return 'TOUCHDOWN — BAYSTATE CITY AWAITS';
  }
  if (state.getFlag('ep8.descending')) {
    return 'APPROACHING BAYSTATE CITY COASTLINE';
  }
  const crewTalked = getTalkedCrewCount(state);
  if (crewTalked < 3) {
    return `CHECK ON CREW (${crewTalked}/3) OR TALK TO RICH`;
  }
  return 'TALK TO RICH IN COCKPIT TO BEGIN DESCENT';
}
