import type { CampaignStateReader } from '@/core/Types';

export type NetrunnerId = 'vex' | 'kestrel' | 'null';

export const NETRUNNER_IDS: readonly NetrunnerId[] = ['vex', 'kestrel', 'null'];

export function hasTalkedToNetrunner(
  state: CampaignStateReader,
  id: NetrunnerId,
): boolean {
  return Boolean(state.getFlag(`ep11.talked.${id}`));
}

export function getTalkedNetrunnerCount(state: CampaignStateReader): number {
  return NETRUNNER_IDS.filter((id) => hasTalkedToNetrunner(state, id)).length;
}

export function canLeaveShortCircuit(state: CampaignStateReader): boolean {
  return Boolean(state.getFlag('ep11.talked.livewire'));
}

export function getShortCircuitObjectiveText(
  state: CampaignStateReader,
  zoneId: string,
): string {
  if (state.getFlag('act2.done.short_circuit')) {
    return 'PICKED UP BY PRINCESS’S GANG — OPEN BAYSTATE CITY MAP [E] OR REVIEW DEBRIEF';
  }
  if (zoneId === 'argus_street_exit') {
    return 'CONFRONTATION: PRINCESS’S GANG BLACK SUV';
  }
  if (!state.getFlag('ep11.talked.livewire')) {
    return 'SHORT CIRCUIT: TALK TO LIVEWIRE ABOUT HADES';
  }
  const count = getTalkedNetrunnerCount(state);
  return `ASK THE REGULARS (${count}/3) OR TAKE THE SERVICE LIFT DOWN (WEST)`;
}

export function describePrincessPickupTone(state: CampaignStateReader): string {
  const tone = state.getFlag<string>('act2.princessPickupTone');
  if (tone === 'cooperative') {
    return 'Stepped into Princess’s black SUV calmly to hear her out';
  }
  if (tone === 'guarded') {
    return 'Boarded guardedly—told Princess’s enforcers to keep the safeties on';
  }
  return 'Intercepted outside Argus Inc. and taken by Princess’s Gang';
}
