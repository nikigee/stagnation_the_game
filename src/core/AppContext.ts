import type { CampaignState } from './CampaignState';
import type { SaveManager } from './SaveManager';
import type { SettingsManager } from './SettingsManager';
import type { SoundEngine } from '@/audio/SoundEngine';
import type { DialogueSystem } from '@/systems/DialogueSystem';

export interface AppServices {
  state: CampaignState;
  saveManager: SaveManager;
  settingsManager: SettingsManager;
  sound: SoundEngine;
  dialogue: DialogueSystem;
}

let activeServices: AppServices | null = null;

export function setAppServices(services: AppServices): void {
  activeServices = services;
}

export function getAppServices(): AppServices {
  if (!activeServices) {
    throw new Error('AppServices not initialized before scene access.');
  }
  return activeServices;
}
