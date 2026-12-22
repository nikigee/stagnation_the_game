import type { CampaignStateReader, LevelPhase } from '@/core/Types';

export type ShelterApproach =
  | 'garage_stealth'
  | 'front_assault'
  | 'mid_combat_extraction'
  | 'clean_sweep';

export type C208StandoffApproach =
  | 'call_out'
  | 'draw_weapon'
  | 'step_closer'
  | 'shot_intercepted'
  | 'unresolved';

export const TRAUMA_SURVIVAL_DURATION_SEC = 90;

export function formatCountdownMMSS(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function canEnterHammerheadSquare(state: CampaignStateReader): boolean {
  return Boolean(state.getFlag('combatZone.jadeRescued'));
}

export function isShelterClearedOrExtracted(state: CampaignStateReader): boolean {
  return (
    Boolean(state.getFlag('combatZone.jadeRescued')) ||
    Boolean(state.getFlag('combatZone.shelterCleared'))
  );
}

/**
 * Returns true once Pliskin crosses the eastern connector corridor into the
 * open town square (Block 5, x >= 2520) of the expanded 3200x1560 district.
 */
export function isInsideHammerheadSquare(x: number, y: number): boolean {
  return x >= 2520 && y >= 24 && y <= 1536;
}

export function describeShelterApproach(state: CampaignStateReader): string {
  const entry = state.getFlag<string>('combatZone.shelterEntryMethod', '');
  const midCombat = Boolean(state.getFlag('combatZone.hadMidCombatBreach'));
  const usedScanner = Boolean(state.getFlag('combatZone.garageSlicedWithScanner'));

  if (midCombat) {
    return entry === 'garage'
      ? 'Garage Infiltration → 90s Mid-Combat Holdout & Trauma Team Extraction'
      : 'Front Door Assault → 90s Mid-Combat Holdout & Trauma Team Extraction';
  }
  if (entry === 'garage') {
    return usedScanner
      ? 'West Garage Stealth (Techscanner Slice) → 90s Holdout & Extraction'
      : 'West Garage Stealth Entry → 90s Holdout & Extraction';
  }
  if (entry === 'front') {
    return 'Front Double-Door Assault → 90s Holdout & Extraction';
  }
  return 'Unentered';
}

export function describeC208Standoff(state: CampaignStateReader): string {
  const approach = state.getFlag<C208StandoffApproach>('combatZone.c208Approach', 'unresolved');
  switch (approach) {
    case 'shot_intercepted':
      return 'Attempted Shot Intercepted — Silent CQC Disarm & Optic Upload';
    case 'draw_weapon':
      return 'Weapon Drawn — Silent CQC Disarm & Optic Upload';
    case 'call_out':
      return 'Verbal Challenge — Silent CQC Disarm & Optic Upload';
    case 'step_closer':
      return 'Silent Approach — CQC Disarm & Optic Upload';
    default:
      return 'Unresolved';
  }
}

export function getCombatZoneObjectiveText(
  state: CampaignStateReader,
  phase: LevelPhase,
  zoneId: string,
  survivalRemainingSec?: number,
  survivalWave?: number,
): string {
  if (phase === 'victory' || state.getFlag('combatZone.completed')) {
    return 'EPISODE COMPLETE — LA PITT COORDINATES LOCKED (CONTINUE WHEN READY)';
  }

  // Active 90-second Trauma Team wave survival holdout inside Shelter Paris East
  if (
    zoneId === 'shelter_paris_east' &&
    state.getFlag('combatZone.survivalActive') &&
    !state.getFlag('combatZone.jadeRescued')
  ) {
    const timerStr = formatCountdownMMSS(
      survivalRemainingSec ?? TRAUMA_SURVIVAL_DURATION_SEC,
    );
    const waveTag = survivalWave ? ` [WAVE ${survivalWave}/4]` : '';
    return `HOLD OUT FOR TRAUMA TEAM — ETA ${timerStr}${waveTag}`;
  }

  const hostageKnown = Boolean(state.getFlag('combatZone.hostageIdentified'));

  if (phase === 'combat') {
    if (zoneId === 'shelter_paris_east') {
      return hostageKnown
        ? 'FIGHT THROUGH THE NOMADS OR PULL JADE PARKER’S NECK SIGNAL BLOCKER!'
        : 'FIGHT THROUGH THE NOMADS OR REACH THE CAPTIVE IN THE NORTH MRI CHAMBER!';
    }
    return 'NEUTRALIZE THE OUTLANDS NOMADS GUARDING SHELTER PARIS EAST!';
  }

  if (!canEnterHammerheadSquare(state)) {
    if (zoneId === 'shelter_paris_east') {
      return hostageKnown
        ? 'PULL THE NECK SIGNAL BLOCKER OFF JADE PARKER IN THE NORTH MRI CHAMBER'
        : 'FOLLOW THE PURPLE GLOW TO THE NORTH MRI CHAMBER & FIND THE SCREAMING WOMAN';
    }
    if (!state.getFlag('combatZone.screamHeard')) {
      return 'EXPLORE THE EASTERN COMBAT ZONE AVENUE BEYOND THE EU CHECKPOINT';
    }
    return 'INVESTIGATE SHELTER PARIS EAST (117 RUE DE BAGNOLET) — FRONT DOORS OR WEST GARAGE';
  }

  if (zoneId === 'shelter_paris_east') {
    return 'SEARCH EAST QUARTERS (OPTIONAL) OR EXIT TO THE EASTERN AVENUE';
  }

  if (!state.getFlag('combatZone.hologramMonologueDone')) {
    return 'CONTINUE EAST THROUGH THE UNLOCKED SECTOR GATE TOWARD LA PITT';
  }

  return 'APPROACH THE GREY-PONCHO FIGURE STANDING BENEATH THE HOLOGRAM';
}
