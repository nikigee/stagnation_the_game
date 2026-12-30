import type { CampaignStateReader } from '@/core/Types';

export type JoytoyId = 'joytoy_1' | 'joytoy_2' | 'joytoy_3';

export const JOYTOY_IDS: readonly JoytoyId[] = ['joytoy_1', 'joytoy_2', 'joytoy_3'];

export function hasInterviewedJoytoy(state: CampaignStateReader, id: JoytoyId): boolean {
  return Boolean(state.getFlag(`ep10b.talked.${id}`));
}

export function getInterviewedJoytoyCount(state: CampaignStateReader): number {
  return JOYTOY_IDS.filter((id) => hasInterviewedJoytoy(state, id)).length;
}

export function getInterviewJoytoysObjectiveText(state: CampaignStateReader): string {
  if (state.getFlag('act2.done.interview_joytoys')) {
    return 'INQUIRIES COMPLETE — OPEN BAYSTATE CITY MAP [E] OR REVIEW DEBRIEF';
  }
  const count = getInterviewedJoytoyCount(state);
  if (count < 3) {
    return `MEDICAL CENTER: INTERVIEW LOCAL JOYTOYS (${count}/3) FOR AN IN WITH PRINCESS`;
  }
  return 'CONFRONTATION: PRINCESS’S GANG ENFORCERS';
}

export function describePrincessWarningTone(state: CampaignStateReader): string {
  const tone = state.getFlag<string>('act2.princessWarningTone');
  if (tone === 'direct') {
    return 'Told Princess’s enforcers straight: looking for work and a netrunner';
  }
  if (tone === 'calm') {
    return 'Kept hands clear and backed off calmly — crew clocked by Princess’s scouts';
  }
  return 'Warned off the Medical Center strip by Princess’s Gang enforcers';
}
