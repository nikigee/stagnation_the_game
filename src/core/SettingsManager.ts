import type { UserSettings } from './Types';
import { eventBus } from './EventBus';

const SETTINGS_KEY = 'stagnation_settings_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  masterVolume: 0.7,
  musicVolume: 0.65,
  sfxVolume: 0.85,
  muted: false,
  crtEnabled: true,
  screenShake: true,
  showMinimap: true,
};

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore restricted storage environments
  }
  return null;
}

export class SettingsManager {
  private settings: UserSettings;
  private storage: StorageLike | null;

  constructor(storage: StorageLike | null = getBrowserStorage()) {
    this.storage = storage;
    this.settings = this.load();
  }

  private load(): UserSettings {
    if (!this.storage) return { ...DEFAULT_SETTINGS };
    try {
      const raw = this.storage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<UserSettings>;
      return {
        masterVolume: this.clamp01(parsed.masterVolume, DEFAULT_SETTINGS.masterVolume),
        musicVolume: this.clamp01(parsed.musicVolume, DEFAULT_SETTINGS.musicVolume),
        sfxVolume: this.clamp01(parsed.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
        muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
        crtEnabled:
          typeof parsed.crtEnabled === 'boolean' ? parsed.crtEnabled : DEFAULT_SETTINGS.crtEnabled,
        screenShake:
          typeof parsed.screenShake === 'boolean'
            ? parsed.screenShake
            : DEFAULT_SETTINGS.screenShake,
        showMinimap:
          typeof parsed.showMinimap === 'boolean'
            ? parsed.showMinimap
            : DEFAULT_SETTINGS.showMinimap,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  private clamp01(val: unknown, fallback: number): number {
    if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
    return Math.max(0, Math.min(1, val));
  }

  get(): UserSettings {
    return { ...this.settings };
  }

  update(patch: Partial<UserSettings>): UserSettings {
    this.settings = {
      ...this.settings,
      ...patch,
      masterVolume: this.clamp01(
        patch.masterVolume ?? this.settings.masterVolume,
        this.settings.masterVolume,
      ),
      musicVolume: this.clamp01(
        patch.musicVolume ?? this.settings.musicVolume,
        this.settings.musicVolume,
      ),
      sfxVolume: this.clamp01(patch.sfxVolume ?? this.settings.sfxVolume, this.settings.sfxVolume),
    };
    this.persist();
    eventBus.emit('settings:changed', this.get());
    return this.get();
  }

  reset(): UserSettings {
    this.settings = { ...DEFAULT_SETTINGS };
    this.persist();
    eventBus.emit('settings:changed', this.get());
    return this.get();
  }

  private persist(): void {
    try {
      this.storage?.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore quota/privacy errors
    }
  }
}
