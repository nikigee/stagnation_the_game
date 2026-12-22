import type { CampaignStateReader, DialogueChoice, DialogueNode } from '@/core/Types';
import { eventBus } from '@/core/EventBus';

export class DialogueSystem {
  private queue: DialogueNode[] = [];
  private current: DialogueNode | null = null;
  private stateReader: CampaignStateReader;

  constructor(stateReader: CampaignStateReader) {
    this.stateReader = stateReader;
  }

  isOpen(): boolean {
    return this.current !== null;
  }

  getCurrent(): DialogueNode | null {
    return this.current;
  }

  enqueue(nodes: DialogueNode[]): void {
    if (nodes.length === 0) return;
    this.queue.push(...nodes);
    if (!this.current) {
      this.showNext();
    }
  }

  clear(): void {
    this.queue = [];
    this.current = null;
    eventBus.emit('dialogue:hide');
  }

  getVisibleChoices(node: DialogueNode = this.current!): Array<{
    choice: DialogueChoice;
    disabledReason: string | null;
  }> {
    if (!node?.choices) return [];
    const results: Array<{ choice: DialogueChoice; disabledReason: string | null }> = [];
    for (const choice of node.choices) {
      if (choice.condition && !choice.condition(this.stateReader)) {
        continue;
      }
      const disabledReason = choice.disabledReason
        ? choice.disabledReason(this.stateReader)
        : null;
      results.push({ choice, disabledReason });
    }
    return results;
  }

  advance(): void {
    if (!this.current) return;
    const visibleChoices = this.getVisibleChoices(this.current);
    if (visibleChoices.length > 0) return;

    const doneCb = this.current.onDone;
    this.showNext();
    if (doneCb) doneCb();
  }

  choose(visibleIndex: number): boolean {
    if (!this.current) return false;
    const visibleChoices = this.getVisibleChoices(this.current);
    const entry = visibleChoices[visibleIndex];
    if (!entry || entry.disabledReason) return false;

    const { choice } = entry;
    const doneCb = this.current.onDone;

    if (choice.next && choice.next.length > 0) {
      this.queue.unshift(...choice.next);
    }

    if (choice.onSelect) {
      choice.onSelect();
    }

    this.showNext();
    if (doneCb) doneCb();
    return true;
  }

  private showNext(): void {
    if (this.queue.length === 0) {
      this.current = null;
      eventBus.emit('dialogue:hide');
      return;
    }

    this.current = this.queue.shift() ?? null;
    if (!this.current) {
      eventBus.emit('dialogue:hide');
      return;
    }

    if (this.current.sfx) {
      eventBus.emit('audio:sfx', { name: this.current.sfx });
    } else if (this.current.mode === 'codec' || this.current.mode === 'alert') {
      eventBus.emit('audio:sfx', { name: 'codec' });
    }
    if (this.current.onEnter) {
      this.current.onEnter();
    }
    eventBus.emit('dialogue:show', { node: this.current });
  }
}
