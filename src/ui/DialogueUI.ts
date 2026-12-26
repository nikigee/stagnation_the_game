import type { DialogueNode } from '@/core/Types';
import type { DialogueSystem } from '@/systems/DialogueSystem';
import { drawCodecPortrait } from '@/assets/PortraitRenderer';
import { eventBus } from '@/core/EventBus';
import {
  escapeHtml,
  getMarkdownPlainLength,
  parseDialogueMarkdown,
  renderDialogueMarkdown,
  renderDialogueSegmentsToHtml,
  type MarkdownSegment,
} from './dialogueMarkdown';

export class DialogueUI {
  private box: HTMLDivElement;
  private portraitCanvas: HTMLCanvasElement;
  private freqEl: HTMLElement;
  private speakerEl: HTMLElement;
  private textEl: HTMLElement;
  private choicesEl: HTMLElement;
  private continueEl: HTMLElement;
  private dialogueSystem: DialogueSystem;

  private segments: MarkdownSegment[] = [];
  private totalVisibleChars = 0;
  private shownChars = 0;
  private lastRenderedChars = -1;
  private currentNode: DialogueNode | null = null;
  private animFrame: number | null = null;
  private animPhase = 0;
  private lastTs = 0;

  constructor(parent: HTMLElement, dialogueSystem: DialogueSystem) {
    this.dialogueSystem = dialogueSystem;

    this.box = document.createElement('div');
    this.box.id = 'dialogue-box';
    this.box.innerHTML = `
      <div class="dlg-inner">
        <div class="dlg-portrait-col">
          <canvas id="dlg-portrait-canvas" width="256" height="256"></canvas>
          <div class="dlg-freq" id="dlg-freq">FREQ 140.85</div>
        </div>
        <div class="dlg-content">
          <div>
            <div class="dlg-speaker" id="dlg-speaker">MITCH [CODEC]</div>
            <div class="dlg-text" id="dlg-text"></div>
          </div>
          <div class="dlg-choices" id="dlg-choices"></div>
          <div class="dlg-continue" id="dlg-continue">[E / SPACE / CLICK] CONTINUE ▶</div>
        </div>
      </div>
    `;
    parent.appendChild(this.box);

    this.portraitCanvas = this.box.querySelector('#dlg-portrait-canvas')!;
    this.freqEl = this.box.querySelector('#dlg-freq')!;
    this.speakerEl = this.box.querySelector('#dlg-speaker')!;
    this.textEl = this.box.querySelector('#dlg-text')!;
    this.choicesEl = this.box.querySelector('#dlg-choices')!;
    this.continueEl = this.box.querySelector('#dlg-continue')!;

    this.box.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('.dlg-choice-btn')) return;
      this.handleAdvanceInput();
    });
  }

  show(node: DialogueNode): void {
    this.currentNode = node;
    this.segments = parseDialogueMarkdown(node.text);
    this.totalVisibleChars = getMarkdownPlainLength(this.segments);
    this.shownChars = 0;
    this.lastRenderedChars = -1;
    this.box.className = 'open';
    document.body.classList.add('dialogue-open');
    if (node.mode !== 'codec') {
      this.box.classList.add(`mode-${node.mode}`);
    }

    const colorMap: Record<DialogueNode['mode'], string> = {
      codec: '#34d399',
      npc: '#38bdf8',
      alert: '#ff3366',
      narration: '#c084fc',
    };

    this.speakerEl.textContent = node.speaker;
    this.speakerEl.style.color = colorMap[node.mode];
    this.freqEl.textContent = node.freq ?? (node.mode === 'codec' ? 'FREQ 140.85' : 'LOCAL AUDIO');
    this.freqEl.style.color = colorMap[node.mode];
    this.textEl.innerHTML = '';

    this.renderChoices();
    this.startAnimationLoop();
  }

  hide(): void {
    this.currentNode = null;
    this.box.className = '';
    document.body.classList.remove('dialogue-open');
    if (this.animFrame !== null) {
      cancelAnimationFrame(this.animFrame);
      this.animFrame = null;
    }
  }

  handleAdvanceInput(): void {
    if (!this.currentNode) return;
    if (this.shownChars < this.totalVisibleChars) {
      // Finish typewriter immediately on first press
      this.shownChars = this.totalVisibleChars;
      this.lastRenderedChars = this.totalVisibleChars;
      this.textEl.innerHTML = renderDialogueSegmentsToHtml(this.segments);
      return;
    }
    this.dialogueSystem.advance();
  }

  handleNumberChoice(index: number): void {
    if (!this.currentNode) return;
    if (this.shownChars < this.totalVisibleChars) {
      this.shownChars = this.totalVisibleChars;
      this.lastRenderedChars = this.totalVisibleChars;
      this.textEl.innerHTML = renderDialogueSegmentsToHtml(this.segments);
    }
    if (this.dialogueSystem.choose(index)) {
      eventBus.emit('audio:sfx', { name: 'ui_click' });
    }
  }

  private renderChoices(): void {
    this.choicesEl.innerHTML = '';
    if (!this.currentNode) return;

    const visible = this.dialogueSystem.getVisibleChoices(this.currentNode);
    if (visible.length === 0) {
      this.continueEl.style.display = 'block';
      return;
    }

    this.continueEl.style.display = 'none';
    visible.forEach(({ choice, disabledReason }, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dlg-choice-btn';
      btn.disabled = Boolean(disabledReason);

      const num = `<span style="color:#8ea4bc; font-weight:bold;">[${idx + 1}]</span>`;
      const badge = choice.badge
        ? `<span class="choice-badge">${escapeHtml(choice.badge)}</span>`
        : '';
      const lockMsg = disabledReason
        ? `<span style="margin-left:auto; color:#ff6b81; font-size:11px;">(${escapeHtml(disabledReason)})</span>`
        : '';

      btn.innerHTML = `${num}${badge}<span>${renderDialogueMarkdown(choice.label)}</span>${lockMsg}`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        btn.blur();
        if (this.dialogueSystem.choose(idx)) {
          eventBus.emit('audio:sfx', { name: 'ui_click' });
        }
      });
      this.choicesEl.appendChild(btn);
    });
  }

  private startAnimationLoop(): void {
    if (this.animFrame !== null) cancelAnimationFrame(this.animFrame);
    this.lastTs = performance.now();

    const tick = (now: number) => {
      if (!this.currentNode) return;
      const dt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;
      this.animPhase += dt;

      const speaking = this.shownChars < this.totalVisibleChars;
      if (speaking) {
        this.shownChars = Math.min(this.totalVisibleChars, this.shownChars + dt * 92);
        const chars = Math.floor(this.shownChars);
        if (chars !== this.lastRenderedChars) {
          this.lastRenderedChars = chars;
          this.textEl.innerHTML = renderDialogueSegmentsToHtml(this.segments, chars);
        }
      }

      drawCodecPortrait(
        this.portraitCanvas,
        this.currentNode.portrait,
        this.animPhase,
        speaking,
      );

      this.animFrame = requestAnimationFrame(tick);
    };

    this.animFrame = requestAnimationFrame(tick);
  }
}
