import type { CampaignSaveData } from './Types';
import type { StorageLike } from './SettingsManager';

const SAVE_KEY = 'stagnation_save_v1';

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export class SaveManager {
  private storage: StorageLike | null;

  constructor(storage: StorageLike | null = getBrowserStorage()) {
    this.storage = storage;
  }

  hasSave(): boolean {
    return this.load() !== null;
  }

  save(data: CampaignSaveData): boolean {
    if (!this.storage) return false;
    try {
      const payload: CampaignSaveData = {
        ...data,
        schemaVersion: 1,
        savedAt: new Date().toISOString(),
      };
      this.storage.setItem(SAVE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  load(): CampaignSaveData | null {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<CampaignSaveData>;
      if (!parsed || parsed.schemaVersion !== 1 || !parsed.currentLevelId || !parsed.player) {
        return null;
      }
      return parsed as CampaignSaveData;
    } catch {
      return null;
    }
  }

  clear(): void {
    try {
      this.storage?.removeItem(SAVE_KEY);
    } catch {
      // Ignore
    }
  }
}
