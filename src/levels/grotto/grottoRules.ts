import type { CampaignStateReader, LevelPhase } from '@/core/Types';

export function canFinishGrottoChapter(state: CampaignStateReader): boolean {
  return (
    Boolean(state.getFlag('grotto.ensDefeated')) &&
    Boolean(state.getFlag('grotto.damianInspected')) &&
    Boolean(state.getFlag('grotto.ensPhoneLooted'))
  );
}

export function getGrottoObjectiveText(
  state: CampaignStateReader,
  phase: LevelPhase,
): string {
  if (phase === 'victory') {
    return 'EPISODE COMPLETE — CONTINUE TO SUITES LA ROSIÈRE (19:30)';
  }
  if (phase === 'postcombat') {
    const damianDone = Boolean(state.getFlag('grotto.damianInspected'));
    const phoneDone = Boolean(state.getFlag('grotto.ensPhoneLooted'));
    if (!damianDone && !phoneDone) {
      return 'INSPECT DAMIAN’S BODY BY THE DJ STAGE & LOOT THE ENS BURNER PHONE';
    }
    if (!damianDone) {
      return 'INSPECT DAMIAN’S CORPSE & SKYE’S LINK BY THE DJ STAGE';
    }
    if (!phoneDone) {
      return 'LOOT THE ENS ASSASSIN’S BURNER PHONE IN THE LOBBY';
    }
    return 'TALK TO MITCH FOR MISSION DEBRIEF';
  }
  if (phase === 'combat') {
    return 'SURVIVE THE ENS BARROOM AMBUSH!';
  }
  if (!state.getFlag('grotto.briefingDone')) {
    return 'EXPLORE THE GRIZZLY GROTTO OR JOIN MITCH & KOSTIKA AT THEIR BOOTH';
  }
  return 'CHECK ON THE CREW';
}

export function describeWineChoice(state: CampaignStateReader): string {
  const outcome = state.getFlag<string>('grotto.wineOutcome', 'unopened');
  switch (outcome) {
    case 'taken':
      return 'Taken ($475) — Sold the Château Montrose 2070 despite the note';
    case 'left':
      return 'Left Out of Respect — Honored "– Dad" note (+$0)';
    default:
      return 'Unopened — Cardlock cabinet untouched';
  }
}
