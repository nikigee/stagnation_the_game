import { describe, it, expect, vi } from 'vitest';
import { CampaignState } from '@/core/CampaignState';
import { DialogueSystem } from '@/systems/DialogueSystem';
import { buildSavDialogue, type SuitesDialogueCallbacks } from '@/data/dialogues/suitesDialogues';

function stubCallbacks(): SuitesDialogueCallbacks {
  return {
    onUnlockFrontDoor: vi.fn(),
    onBuyStim: vi.fn(),
    onTakeElevatorToFloor2: vi.fn(),
    onEliseCalm: vi.fn(),
    onEliseThreaten: vi.fn(),
    onEliseFight: vi.fn(),
    onFinishChapter: vi.fn(),
  };
}

describe('DialogueSystem & Branching Choices', () => {
  it('blocks advancing via advance() when choices are present and resolves choice branches', () => {
    const state = new CampaignState();
    const dlg = new DialogueSystem(state);
    const cbs = stubCallbacks();

    dlg.enqueue(buildSavDialogue(state, cbs));
    expect(dlg.isOpen()).toBe(true);

    // Calling advance() while choices exist does not skip the prompt
    const first = dlg.getCurrent();
    dlg.advance();
    expect(dlg.getCurrent()).toBe(first);

    // Pick Bluff (index 0)
    expect(dlg.choose(0)).toBe(true);
    expect(cbs.onUnlockFrontDoor).toHaveBeenCalledWith('sav_bluff');

    // Follow-up reply from Sav is now displayed
    expect(dlg.getCurrent()?.speaker).toBe('SAV (SECURITY)');
    expect(dlg.getCurrent()?.text).toContain('Elise');

    dlg.advance();
    expect(dlg.isOpen()).toBe(false);
  });

  it('disables Sav €50 bribe when player lacks sufficient Eurocredits', () => {
    const state = new CampaignState();
    state.spendCredits(220); // €30 left
    const dlg = new DialogueSystem(state);
    const cbs = stubCallbacks();

    dlg.enqueue(buildSavDialogue(state, cbs));
    const visible = dlg.getVisibleChoices();
    expect(visible[1].disabledReason).toBe('Need €50');
    expect(dlg.choose(1)).toBe(false);
    expect(cbs.onUnlockFrontDoor).not.toHaveBeenCalled();
  });
});
