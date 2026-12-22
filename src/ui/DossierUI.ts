import type { AppServices } from '@/core/AppContext';
import { getChapterMeta } from '@/data/campaign';
import { EVIDENCE_LIST, LORE_ENTRIES } from '@/data/evidence';
import { PARTY_ORDER, PARTY_PROFILES } from '@/data/party';
import { eventBus } from '@/core/EventBus';

type DossierTab = 'evidence' | 'party' | 'lore';

export class DossierUI {
  private backdrop: HTMLDivElement;
  private services: AppServices;
  private openState = false;
  private tab: DossierTab = 'evidence';
  private objectiveText = '';

  constructor(parent: HTMLElement, services: AppServices) {
    this.services = services;
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    parent.appendChild(this.backdrop);

    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) eventBus.emit('modal:close', { id: 'dossier' });
    });
  }

  setObjective(text: string): void {
    this.objectiveText = text;
    if (this.openState) this.render();
  }

  isOpen(): boolean {
    return this.openState;
  }

  open(): void {
    this.openState = true;
    this.backdrop.classList.add('open');
    this.render();
  }

  close(): void {
    this.openState = false;
    this.backdrop.classList.remove('open');
  }

  render(): void {
    const state = this.services.state;
    const currentLevelId = state.getCurrentLevelId();
    const chapterTitle =
      getChapterMeta(currentLevelId)?.title.toUpperCase() ?? 'ACTIVE CASE';
    const evidenceFound = state.getEvidenceCount(currentLevelId);
    const evidenceTotal = state.getTotalEvidenceForLevel(currentLevelId);
    const unlockedLore = new Set(state.getUnlockedLoreIds());

    let contentHtml = '';
    if (this.tab === 'evidence') {
      const levelEvidence = EVIDENCE_LIST.filter(
        (ev) => ev.levelId === currentLevelId,
      );
      contentHtml = `<div class="evidence-grid">${levelEvidence
        .map((ev) => {
          const found = state.hasEvidence(ev.id);
          return `
            <div class="ev-card ${found ? 'found' : ''}">
              <h4>${found ? '✓ ' : '✗ [LOCKED] '}${ev.title}</h4>
              <p>${found ? ev.detail : 'Unexamined. Explore the area and inspect key terminals or bodies to log this clue.'}</p>
            </div>
          `;
        })
        .join('')}</div>`;
    } else if (this.tab === 'party') {
      const snapshot = state.getPartySnapshot();
      contentHtml = `<div class="evidence-grid">${PARTY_ORDER.map((id) => {
        const profile = PARTY_PROFILES[id];
        const st = snapshot[id];
        return `
          <div class="ev-card found" style="border-color: ${profile.accentColor};">
            <h4 style="color:${profile.accentColor};">
              ${profile.name} [${profile.callsign}]
              <span class="party-status ${st.status}">${st.status}</span>
            </h4>
            <div style="font-size:10px; color:#8ea4bc; margin-bottom:6px;">${profile.role} // ${profile.faction}</div>
            <p style="margin-bottom:8px;">${profile.bio}</p>
            <p style="color:#ffb000; font-size:11px;">STATUS NOTE: ${st.note}</p>
          </div>
        `;
      }).join('')}</div>`;
    } else {
      contentHtml = `<div class="evidence-grid">${LORE_ENTRIES.map((entry) => {
        const unlocked = unlockedLore.has(entry.id);
        return `
          <div class="ev-card ${unlocked ? 'found' : ''}">
            <h4>${unlocked ? entry.title : '[CLASSIFIED ENTRY]'}</h4>
            <div style="font-size:10px; color:#38bdf8; text-transform:uppercase; margin-bottom:6px;">${entry.category}</div>
            <p>${unlocked ? entry.summary : 'Discover related evidence or intel in the field to decrypt this codex entry.'}</p>
          </div>
        `;
      }).join('')}</div>`;
    }

    this.backdrop.innerHTML = `
      <div class="modal-panel">
        <div class="modal-header">
          <h2 class="modal-title">CASE DOSSIER // ${chapterTitle}</h2>
          <button type="button" class="secondary-btn" id="btn-dossier-close">CLOSE [TAB]</button>
        </div>
        <div style="font-size:12px; color:#38bdf8; margin-bottom:12px;">
          CURRENT OBJECTIVE: ${this.objectiveText || 'INVESTIGATE THE SCENE'}
        </div>
        <div class="dossier-tabs">
          <button type="button" class="menu-tab-btn ${this.tab === 'evidence' ? 'active' : ''}" data-dtab="evidence">
            EVIDENCE (${evidenceFound}/${evidenceTotal})
          </button>
          <button type="button" class="menu-tab-btn ${this.tab === 'party' ? 'active' : ''}" data-dtab="party">
            PARTY ROSTER (5)
          </button>
          <button type="button" class="menu-tab-btn ${this.tab === 'lore' ? 'active' : ''}" data-dtab="lore">
            LORE CODEX (${unlockedLore.size}/${LORE_ENTRIES.length})
          </button>
        </div>
        ${contentHtml}
      </div>
    `;

    this.backdrop.querySelector('#btn-dossier-close')?.addEventListener('click', () => {
      eventBus.emit('modal:close', { id: 'dossier' });
    });

    this.backdrop.querySelectorAll<HTMLButtonElement>('[data-dtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        eventBus.emit('audio:sfx', { name: 'ui_click' });
        this.tab = btn.dataset.dtab as DossierTab;
        this.render();
      });
    });
  }
}
