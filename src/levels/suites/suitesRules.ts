import type { CampaignStateReader, LevelPhase } from '@/core/Types';

export const SUITES_BREACH_MIN_EVIDENCE = 4;

export function shouldTriggerSuitesBreach(state: CampaignStateReader): boolean {
  if (state.getFlag('suites.breachAlerted')) return false;
  const count = state.getEvidenceCount('act1_suites_la_rosiere');
  return count >= SUITES_BREACH_MIN_EVIDENCE && state.hasEvidence('server');
}

export function getSuitesObjectiveText(
  state: CampaignStateReader,
  zoneId: string,
  phase: LevelPhase,
): string {
  if (phase === 'victory') {
    return 'EPISODE COMPLETE — PRESS [E] IN LOBBY TO CONTINUE TO EP. 3 (OXXO)';
  }
  if (phase === 'postcombat') {
    return state.getFlag('suites.leaderPhoneLooted')
      ? 'PRESS [E] IN LOBBY TO OPEN DEBRIEF & CONTINUE TO EP. 3'
      : 'LOOT THE ENS SQUAD LEADER’S BURNER PHONE IN THE LOBBY';
  }
  if (phase === 'combat') {
    return 'ELIMINATE THE ENS HIT SQUAD IN THE LOBBY!';
  }
  if (state.getFlag('suites.breachAlerted') && zoneId === 'floor2_apartment') {
    return 'GUNFIRE DOWNSTAIRS! RETURN TO FLOOR 1 IMMEDIATELY!';
  }
  if (zoneId === 'floor1_street_lobby' && !state.getFlag('suites.lobbyEntered')) {
    return 'INFILTRATE SUITES LA ROSIÈRE (SAV, ALLEY, OR OVERPASS)';
  }
  if (zoneId === 'floor1_street_lobby') {
    return 'TAKE THE ELEVATOR OR STAIRS UP TO DAMIAN’S APARTMENT (FLOOR 2)';
  }
  const count = state.getEvidenceCount('act1_suites_la_rosiere');
  if (count < SUITES_BREACH_MIN_EVIDENCE || !state.hasEvidence('server')) {
    return `INVESTIGATE DAMIAN’S SUITE (${count}/5 CLUES — CHECK SERVER RACK)`;
  }
  return 'RETURN TO FLOOR 1!';
}

export function describeSuitesEntryRoute(state: CampaignStateReader): string {
  const route = state.getFlag<string>('suites.entryRoute', 'unknown');
  switch (route) {
    case 'sav_bluff':
      return 'Front Entrance — Bluffed Past Sav';
    case 'sav_bribe':
      return 'Front Entrance — Bribed Sav ($50)';
    case 'side_alley':
      return 'West Side Alley — Bypassed Electronic Mag-Lock';
    case 'balcony_bridge':
      return 'Arasake Noodle Soup → Overpass Bridge → Open Balcony Vault';
    default:
      return 'Unorthodox Entry';
  }
}

export function describeEliseOutcome(state: CampaignStateReader): string {
  const outcome = state.getFlag<string>('suites.eliseOutcome', 'unmet');
  switch (outcome) {
    case 'calm':
      return 'De-escalated — Shared truth about Damian & let her take No-Poz';
    case 'threaten':
      return 'Intimidated — Fled next door in panic';
    case 'hostile_defeated':
      return 'Firefight — Neutralized in Bedroom';
    case 'hostile':
      return 'Hostile Standoff';
    default:
      return 'Avoided';
  }
}
