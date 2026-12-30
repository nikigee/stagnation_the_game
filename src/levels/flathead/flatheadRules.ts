import type { CampaignStateReader } from '@/core/Types';

export function getFlatheadObjectiveText(
  state: CampaignStateReader,
  zoneId: string,
): string {
  if (state.getFlag('act2.done.dex_robot')) {
    return 'FLATHEAD DELIVERED — OPEN BAYSTATE CITY MAP [E] OR REVIEW DEBRIEF';
  }
  if (zoneId === 'dex_penthouse') {
    return 'TALK TO DEXTER DESHAWN BY THE PENTHOUSE WINDOW';
  }
  if (state.getFlag('ep10a.royceDefeated')) {
    return 'GRAB THE FLATHEAD CRATE IN THE BACK VAULT';
  }
  if (state.getFlag('ep10a.vaultTriggered')) {
    return 'NEUTRALIZE ROYCE & MAELSTROM IN THE BACK VAULT';
  }
  return 'CLEAR ALL-FOODS FACTORY & REACH THE BACK VAULT (EAST)';
}
