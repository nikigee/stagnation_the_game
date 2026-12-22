import type { CampaignStateReader, LevelPhase } from '@/core/Types';

export const FN_RAL_PRICE = 950;
export const SUBDERMAL_ARMOR_PRICE = 750;
export const SUBDERMAL_ARMOR_BONUS_HP = 35;
export const MARKET_STIM_PRICE = 75;
export const MARKET_AMMO_PRICE = 90;

export function hasHideoutLocation(state: CampaignStateReader): boolean {
  return (
    Boolean(state.getFlag('laPitt.louisLocationKnown')) ||
    Boolean(state.getFlag('laPitt.supplyLocationKnown')) ||
    Boolean(state.getFlag('laPitt.raveOverrideLooted'))
  );
}

export function hasHideoutCodeOrOverride(state: CampaignStateReader): boolean {
  return (
    Boolean(state.getFlag('laPitt.madameCodeTraced')) ||
    Boolean(state.getFlag('laPitt.supplyCodeLooted')) ||
    Boolean(state.getFlag('laPitt.raveOverrideLooted'))
  );
}

export function canOpenHideoutTunnel(state: CampaignStateReader): boolean {
  return (
    Boolean(state.getFlag('laPitt.tunnelUnlocked')) ||
    Boolean(state.getFlag('laPitt.raveOverrideLooted')) ||
    (hasHideoutLocation(state) && hasHideoutCodeOrOverride(state))
  );
}

export function describeHideoutRoute(state: CampaignStateReader): string {
  const routes: string[] = [];
  if (state.getFlag('laPitt.louisLocationKnown')) routes.push('Louis (Metro)');
  if (state.getFlag('laPitt.madameCodeTraced')) routes.push('Madame (Psychic Trace)');
  if (state.getFlag('laPitt.supplyCodeLooted') || state.getFlag('laPitt.supplyLocationKnown')) {
    routes.push('ENS Supply Patrol');
  }
  if (state.getFlag('laPitt.raveOverrideLooted')) routes.push('The Rave Ambush Override');
  return routes.length > 0 ? routes.join(' + ') : 'Unresolved';
}

export function describeBlackMarketUpgrades(state: CampaignStateReader): string {
  const bought: string[] = [];
  if (state.getFlag('laPitt.fnRalBought')) bought.push('FN-RAL Battle Rifle [5]');
  if (state.getFlag('laPitt.armorBought')) bought.push(`Subdermal Armor (+${SUBDERMAL_ARMOR_BONUS_HP} Max HP)`);
  return bought.length > 0 ? bought.join(' + ') : 'No Major Hardware Purchased';
}

export function getLaPittObjectiveText(
  state: CampaignStateReader,
  phase: LevelPhase,
  zoneId: string,
  bossPhase: 1 | 2 = 1,
): string {
  if (phase === 'victory' || state.getFlag('laPitt.completed')) {
    return 'EPISODE COMPLETE — FOREIGNLEGION INTERCEPT AT THE RIVERBED';
  }

  if (zoneId === 'bituitus_penthouse') {
    if (phase === 'combat') {
      return bossPhase === 2
        ? 'DEFEAT BITUITUS [PHASE 2 — TURRET ACTIVE!]'
        : 'DEFEAT BITUITUS & PENTHOUSE BODYGUARDS';
    }
    if (state.getFlag('laPitt.bituitusDefeated')) {
      return 'EXTRACT THE TRUTH FROM BITUITUS';
    }
    return 'CONFRONT BITUITUS BY THE SEINE WINDOW';
  }

  if (phase === 'combat') {
    const enc = state.getFlag<string>('laPitt.activeEncounter', '');
    if (enc === 'the_rave') {
      return 'SURVIVE "THE RAVE" & LOOT OVERRIDE CARD';
    }
    if (enc === 'metro_shakedown') {
      return 'CLEAR THE ENS TAX COLLECTORS (METRO)';
    }
    return 'NEUTRALIZE ENS SUPPLY PATROL FOR MANIFEST';
  }

  if (canOpenHideoutTunnel(state)) {
    if (zoneId === 'la_pitt_metro') {
      return 'RETURN TO SURFACE & UNLOCK NE TUNNEL';
    }
    return 'UNLOCK NE SERVICE KEYPAD & ENTER HIDEOUT';
  }

  const hasLoc = hasHideoutLocation(state);
  const hasCode = hasHideoutCodeOrOverride(state);

  if (hasLoc && !hasCode) {
    return 'NEED KEYPAD CODE (MADAME, PATROL, OR RAVE)';
  }
  if (!hasLoc && hasCode) {
    return 'CODE FOUND — ASK LOUIS IN METRO FOR HIDEOUT';
  }

  if (zoneId === 'la_pitt_metro') {
    return 'EARN LOUIS’S TRUST (NW) & SEE MADAME (SW)';
  }

  return 'FIND BITUITUS: METRO (SOUTH), PATROL, OR RAVE';
}
