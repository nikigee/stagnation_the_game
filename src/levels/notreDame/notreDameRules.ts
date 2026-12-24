import type { CampaignStateReader, LevelPhase } from '@/core/Types';

export const AIRLINER_HIJACK_DURATION_SEC = 180;
export const C208_DUEL_DURATION_SEC = 30;

export function formatAirlinerTimer(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getCryptRelaysDestroyedCount(state: CampaignStateReader): number {
  let count = 0;
  if (state.getFlag('notreDame.relayAlphaDown')) count++;
  if (state.getFlag('notreDame.relayBetaDown')) count++;
  return count;
}

export function isChoirGateReadyToOpen(state: CampaignStateReader): boolean {
  return getCryptRelaysDestroyedCount(state) >= 2;
}

export function getHijackConsolesSeveredCount(state: CampaignStateReader): number {
  let count = 0;
  if (state.getFlag('notreDame.consoleWestSevered')) count++;
  if (state.getFlag('notreDame.consoleEastSevered')) count++;
  return count;
}

export function isAirlinerSaved(state: CampaignStateReader): boolean {
  return (
    Boolean(state.getFlag('notreDame.airlinerSaved')) ||
    getHijackConsolesSeveredCount(state) >= 2
  );
}

export function describePlazaEntryRoute(state: CampaignStateReader): string {
  const route = state.getFlag<string>('notreDame.entryRoute');
  if (route === 'cloister_scanner') {
    return 'East Cloister Grate (Silent Techscanner Bypass)';
  }
  if (route === 'cloister_manual') {
    return 'East Cloister Grate (Manual Flank Bypass)';
  }
  if (route === 'main_portal') {
    return 'Grand West Portal (Frontal Siege Assault)';
  }
  return 'Pont au Double Approach';
}

export function describeCryptArmoryStatus(state: CampaignStateReader): string {
  if (state.getFlag('notreDame.railCarbineLooted')) {
    return 'Looted ForeignLegion M-88 Rail-Carbine [6] + Stims';
  }
  return 'Skipped Hidden Crypt Armory Vault';
}

export function describeAirlinerOutcome(state: CampaignStateReader): string {
  if (isAirlinerSaved(state)) {
    return 'Both Hijack Consoles Severed — Pilots Restored, Parliament Saved';
  }
  return 'Hijack Link Active';
}

/**
 * Concise HUD objective text (kept <= 48 chars so 1280px HUD never overlaps vitals/status).
 */
export function getNotreDameObjectiveText(
  state: CampaignStateReader,
  zoneId: string,
  phase: LevelPhase,
  airlinerSecondsLeft = AIRLINER_HIJACK_DURATION_SEC,
  duelSecondsLeft = C208_DUEL_DURATION_SEC,
): string {
  if (state.getFlag('notreDame.completed')) {
    return 'ACT I COMPLETE — PARIS FALLS BEHIND';
  }

  if (state.getFlag('notreDame.c208DuelActive')) {
    return `SURVIVE UNMASKED ASSASSIN [${formatAirlinerTimer(duelSecondsLeft)}]`;
  }

  if (state.getFlag('notreDame.draggingHouston')) {
    if (zoneId === 'notre_dame_sanctuary') {
      return 'DRAG HOUSTON WEST TO GRAND NAVE!';
    }
    if (zoneId === 'notre_dame_nave') {
      return 'DRAG HOUSTON WEST OUT OF NOTRE DAME!';
    }
    return 'DRAG HOUSTON TO PONT AU DOUBLE!';
  }

  if (zoneId === 'notre_dame_sanctuary') {
    if (state.getFlag('notreDame.vercExecuted')) {
      return 'STABILIZE HOUSTON & RETREAT WEST!';
    }
    if (state.getFlag('notreDame.bossActive')) {
      const consoles = getHijackConsolesSeveredCount(state);
      if (consoles < 2) {
        return `SEVER CONSOLES (${consoles}/2) [${formatAirlinerTimer(airlinerSecondsLeft)}]`;
      }
      return 'DEFEAT VERCINGETORIX AT THE ALTAR';
    }
    return 'CONFRONT VERCINGETORIX AT HIGH ALTAR';
  }

  if (zoneId === 'notre_dame_crypt') {
    const relays = getCryptRelaysDestroyedCount(state);
    if (phase === 'combat') {
      return `CLEAR CRYPT & KILL RELAYS (${relays}/2)`;
    }
    if (relays < 2) {
      return `DESTROY SHROUD RELAYS (${relays}/2)`;
    }
    return 'RETURN UPSTAIRS TO CHOIR GATE';
  }

  if (zoneId === 'notre_dame_nave') {
    if (phase === 'combat') {
      return 'CLEAR ENS ZEALOTS IN THE NAVE';
    }
    if (!state.getFlag('notreDame.naveCleared')) {
      return 'ADVANCE THROUGH RUINED GRAND NAVE';
    }
    if (!state.getFlag('notreDame.choirGateOpen')) {
      return 'DESCEND NORTH STAIRS TO CRYPT';
    }
    return 'ENTER HIGH ALTAR SANCTUARY EAST';
  }

  // Default: notre_dame_plaza
  if (phase === 'combat') {
    return 'BREACH ENS SIEGE OR FLANK SOUTH';
  }
  if (state.getFlag('notreDame.plazaCleared') || state.getFlag('notreDame.cloisterUnlocked')) {
    return 'ENTER RUINED NOTRE DAME EAST';
  }
  return 'CROSS PONT AU DOUBLE TO NOTRE DAME';
}
