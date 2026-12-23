import { describe, it, expect, vi } from 'vitest';
import { CampaignState } from '@/core/CampaignState';
import { DialogueSystem } from '@/systems/DialogueSystem';
import { buildSavDialogue, type SuitesDialogueCallbacks } from '@/data/dialogues/suitesDialogues';
import {
  getMarkdownPlainLength,
  parseDialogueMarkdown,
  renderDialogueMarkdown,
  renderDialogueSegmentsToHtml,
} from '@/ui/dialogueMarkdown';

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

  it('renders simple inline markdown safely with flicker-free typewriter slicing', () => {
    expect(renderDialogueMarkdown('Get you *all* out of this.')).toBe(
      'Get you <em>all</em> out of this.',
    );
    expect(renderDialogueMarkdown('Your **Techscanner** and ***Athena***')).toBe(
      'Your <strong>Techscanner</strong> and <strong><em>Athena</em></strong>',
    );
    expect(
      renderDialogueMarkdown('__underlined__, ~~crossed~~, _italic_, and `140.85`'),
    ).toBe(
      '<u>underlined</u>, <s>crossed</s>, <em>italic</em>, and <code class="dlg-code">140.85</code>',
    );

    // Nested formatting & escapes & snake_case protection & XSS escaping
    expect(renderDialogueMarkdown('**bold *and italic* inside**')).toBe(
      '<strong>bold </strong><strong><em>and italic</em></strong><strong> inside</strong>',
    );
    expect(renderDialogueMarkdown('act1_notre_dame and \\*literal\\*')).toBe(
      'act1_notre_dame and *literal*',
    );
    expect(renderDialogueMarkdown('<script>alert("x")</script> *ok*')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; <em>ok</em>',
    );
    expect(renderDialogueMarkdown('5 * 3 * 2 stays literal')).toBe(
      '5 * 3 * 2 stays literal',
    );

    // Flicker-free typewriter slicing never leaks raw '*' tokens mid-reveal
    const segs = parseDialogueMarkdown('Get you *all* out.');
    expect(getMarkdownPlainLength(segs)).toBe('Get you all out.'.length);
    expect(renderDialogueSegmentsToHtml(segs, 10)).toBe('Get you <em>al</em>');
    expect(renderDialogueSegmentsToHtml(segs, 16)).toBe('Get you <em>all</em> out.');
  });
});
