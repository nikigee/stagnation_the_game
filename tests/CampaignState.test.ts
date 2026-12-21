import { describe, it, expect } from 'vitest';
import { CampaignState } from '@/core/CampaignState';
import { SaveManager } from '@/core/SaveManager';
import type { StorageLike } from '@/core/SettingsManager';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

describe('CampaignState & SaveManager', () => {
  it('initializes Renegades roster, €250 credits, and default lore', () => {
    const state = new CampaignState();
    expect(state.getCredits()).toBe(250);
    expect(state.getStims()).toBe(2);
    expect(state.getPartyMember('pliskin').status).toBe('active');
    expect(state.getPartyMember('kostika').status).toBe('active');
    expect(state.getPartyMember('skye').status).toBe('active');
    expect(state.getUnlockedLoreIds()).toContain('ens');
    expect(state.getUnlockedLoreIds()).toContain('the_shroud');
  });

  it('spends Eurocredits safely and rejects overdrafts', () => {
    const state = new CampaignState();
    expect(state.spendCredits(50)).toBe(true);
    expect(state.getCredits()).toBe(200);
    expect(state.spendCredits(250)).toBe(false);
    expect(state.getCredits()).toBe(200);
  });

  it('logs evidence and automatically unlocks linked Lore Codex entries', () => {
    const state = new CampaignState();
    expect(state.addEvidence('server')).toBe(true);
    expect(state.addEvidence('server')).toBe(false);
    expect(state.hasEvidence('server')).toBe(true);
    expect(state.getEvidenceCount('act1_suites_la_rosiere')).toBe(1);
    expect(state.getUnlockedLoreIds()).toContain('project_athena');
    expect(state.getUnlockedLoreIds()).toContain('hades');
  });

  it('round-trips full campaign state cleanly through SaveManager', () => {
    const storage = createMemoryStorage();
    const saves = new SaveManager(storage);
    const state = new CampaignState();

    state.setFlag('suites.entryRoute', 'balcony_bridge');
    state.spendCredits(75);
    state.addEvidence('server');
    state.setPartyStatus('kostika', 'ko', 'Knocked out by Psy-Mage');
    state.markLevelCompleted('act1_suites_la_rosiere');

    expect(saves.save(state.serialize())).toBe(true);
    expect(saves.hasSave()).toBe(true);

    const loaded = saves.load();
    expect(loaded).not.toBeNull();

    const restored = new CampaignState(loaded);
    expect(restored.getFlag('suites.entryRoute')).toBe('balcony_bridge');
    expect(restored.getCredits()).toBe(175);
    expect(restored.hasEvidence('server')).toBe(true);
    expect(restored.getPartyMember('kostika').status).toBe('ko');
    expect(restored.isLevelCompleted('act1_suites_la_rosiere')).toBe(true);
  });

  it('restores encounter checkpoint while incrementing restart counter', () => {
    const state = new CampaignState();
    state.addEvidence('server');
    state.snapshotCheckpoint();

    state.getPlayer().hp = 0;
    state.getPlayer().ammo.pistol_9mm = 2;

    expect(state.restoreCheckpoint()).toBe(true);
    expect(state.getPlayer().hp).toBe(100);
    expect(state.getPlayer().ammo.pistol_9mm).toBe(12);
    expect(state.getStats().restarts).toBe(1);
    expect(state.hasEvidence('server')).toBe(true);
  });
});
