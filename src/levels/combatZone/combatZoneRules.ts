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

export function canEnterHammerheadSquare(state: CampaignStateReader): boolean {
  return Boolean(state.getFlag('combatZone.jadeRescued'));
}

export function isShelterClearedOrExtracted(state: CampaignStateReader): boolean {
  return Boolean(state.getFlag('combatZone.jadeRescued')) || Boolean(state.getFlag('combatZone.shelterCleared'));
}

export function isInsideHammerheadSquare(x: number, y: number): boolean {
  return x >= 1012 && y >= 24 && y <= 956;
}

export function describeShelterApproach(state: CampaignStateReader): string {
  const entry = state.getFlag<string>('combatZone.shelterEntryMethod', '');
  const midCombat = Boolean(state.getFlag('combatZone.hadMidCombatBreach'));
  const usedScanner = Boolean(state.getFlag('combatZone.garageSlicedWithScanner'));

  if (midCombat) {
    return entry === 'garage'
      ? 'Garage Infiltration → Mid-Combat Trauma Team Extraction'
      : 'Front Door Assault → Mid-Combat Trauma Team Extraction';
  }
  if (entry === 'garage') {
    return usedScanner
      ? 'West Garage Stealth (Techscanner Slice) → Clean Sweep & Extraction'
      : 'West Garage Stealth Entry → Clean Sweep & Extraction';
  }
  if (entry === 'front') {
    return 'Front Double-Door Assault → Clean Sweep & Extraction';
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
): string {
  if (phase === 'victory' || state.getFlag('combatZone.completed')) {
    return 'EPISODE COMPLETE — LA PITT COORDINATES LOCKED (CONTINUE WHEN READY)';
  }

  if (phase === 'combat') {
    if (zoneId === 'shelter_paris_east') {
      return 'FIGHT THROUGH THE NOMADS OR REACH JADE IN THE NORTH MRI CHAMBER!';
    }
    return 'NEUTRALIZE THE OUTLANDS NOMADS GUARDING SHELTER PARIS EAST!';
  }

  if (!canEnterHammerheadSquare(state)) {
    if (zoneId === 'shelter_paris_east') {
      return 'LOCATE THE SCREAM IN THE NORTH MRI CHAMBER & FREE JADE’S NECK SIGNAL BLOCKER';
    }
    if (!state.getFlag('combatZone.screamHeard')) {
      return 'EXPLORE THE EASTERN COMBAT ZONE AVENUE BEYOND THE EU CHECKPOINT';
    }
    return 'INVESTIGATE SHELTER PARIS EAST (117 RUE DE BAGNOLET) — FRONT DOORS OR WEST GARAGE';
  }

  if (zoneId === 'shelter_paris_east') {
    return 'SEARCH EAST QUARTERS (OPTIONAL) OR EXIT TO HAMMERHEAD SQUARE';
  }

  return 'ENTER HAMMERHEAD SQUARE TO THE EAST & APPROACH THE GREY-PONCHO FIGURE';
}
