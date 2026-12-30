import type { AppServices } from '@/core/AppContext';
import type { ModalId, VictorySummaryData } from '@/core/Types';
import { eventBus } from '@/core/EventBus';

export class ModalsUI {
  private pauseBackdrop: HTMLDivElement;
  private deathBackdrop: HTMLDivElement;
  private victoryBackdrop: HTMLDivElement;
  private services: AppServices;
  private activeModal: Exclude<ModalId, 'dossier'> | null = null;

  constructor(parent: HTMLElement, services: AppServices) {
    this.services = services;

    this.pauseBackdrop = document.createElement('div');
    this.pauseBackdrop.className = 'modal-backdrop';
    parent.appendChild(this.pauseBackdrop);

    this.deathBackdrop = document.createElement('div');
    this.deathBackdrop.className = 'modal-backdrop';
    parent.appendChild(this.deathBackdrop);

    this.victoryBackdrop = document.createElement('div');
    this.victoryBackdrop.className = 'modal-backdrop';
    parent.appendChild(this.victoryBackdrop);

    this.pauseBackdrop.addEventListener('click', (e) => {
      if (e.target === this.pauseBackdrop) eventBus.emit('modal:close', { id: 'pause' });
    });
  }

  getActive(): Exclude<ModalId, 'dossier'> | null {
    return this.activeModal;
  }

  openPause(): void {
    this.closeAll();
    this.activeModal = 'pause';
    const settings = this.services.settingsManager.get();

    this.pauseBackdrop.innerHTML = `
      <div class="modal-panel" style="max-width:560px;">
        <div class="modal-header">
          <h2 class="modal-title">TACTICAL PAUSE // SETTINGS</h2>
          <button type="button" class="secondary-btn" id="btn-pause-resume">RESUME [ESC]</button>
        </div>
        <div class="settings-grid" style="grid-template-columns:1fr;">
          <label class="setting-row">
            <span>Master Volume (<b id="p-val-master">${Math.round(settings.masterVolume * 100)}%</b>)</span>
            <input type="range" id="p-master" min="0" max="100" value="${Math.round(settings.masterVolume * 100)}" />
          </label>
          <label class="setting-row">
            <span>Mute Audio [M]</span>
            <input type="checkbox" id="p-mute" ${settings.muted ? 'checked' : ''} />
          </label>
          <label class="setting-row">
            <span>CRT Scanlines</span>
            <input type="checkbox" id="p-crt" ${settings.crtEnabled ? 'checked' : ''} />
          </label>
          <label class="setting-row">
            <span>Camera Screen Shake</span>
            <input type="checkbox" id="p-shake" ${settings.screenShake ? 'checked' : ''} />
          </label>
          <label class="setting-row">
            <span>Corner Tactical Minimap</span>
            <input type="checkbox" id="p-minimap" ${settings.showMinimap ? 'checked' : ''} />
          </label>
        </div>
        <div class="modal-actions">
          <button type="button" class="secondary-btn" id="btn-pause-save">SAVE NOW</button>
          <button type="button" class="danger-btn" id="btn-pause-menu">EXIT TO MAIN MENU</button>
        </div>
      </div>
    `;

    this.pauseBackdrop.classList.add('open');

    this.pauseBackdrop.querySelector('#btn-pause-resume')?.addEventListener('click', () => {
      eventBus.emit('modal:close', { id: 'pause' });
    });

    const masterInput = this.pauseBackdrop.querySelector<HTMLInputElement>('#p-master');
    const masterVal = this.pauseBackdrop.querySelector('#p-val-master');
    masterInput?.addEventListener('input', () => {
      if (masterVal) masterVal.textContent = `${masterInput.value}%`;
      this.services.settingsManager.update({ masterVolume: Number(masterInput.value) / 100 });
    });

    this.pauseBackdrop.querySelector<HTMLInputElement>('#p-mute')?.addEventListener('change', (e) => {
      this.services.settingsManager.update({ muted: (e.target as HTMLInputElement).checked });
    });
    this.pauseBackdrop.querySelector<HTMLInputElement>('#p-crt')?.addEventListener('change', (e) => {
      this.services.settingsManager.update({ crtEnabled: (e.target as HTMLInputElement).checked });
    });
    this.pauseBackdrop.querySelector<HTMLInputElement>('#p-shake')?.addEventListener('change', (e) => {
      this.services.settingsManager.update({ screenShake: (e.target as HTMLInputElement).checked });
    });
    this.pauseBackdrop.querySelector<HTMLInputElement>('#p-minimap')?.addEventListener('change', (e) => {
      this.services.settingsManager.update({ showMinimap: (e.target as HTMLInputElement).checked });
    });

    this.pauseBackdrop.querySelector('#btn-pause-save')?.addEventListener('click', (e) => {
      this.services.saveManager.save(this.services.state.serialize());
      eventBus.emit('audio:sfx', { name: 'pickup' });
      (e.target as HTMLButtonElement).textContent = 'SAVED ✓';
    });

    this.pauseBackdrop.querySelector('#btn-pause-menu')?.addEventListener('click', () => {
      this.services.saveManager.save(this.services.state.serialize());
      eventBus.emit('modal:close', { id: 'pause' });
      eventBus.emit('scene:return-menu');
    });
  }

  openDeath(): void {
    this.closeAll();
    this.activeModal = 'death';
    const flatlineCount = this.services.state.getStats().restarts + 1;
    this.deathBackdrop.innerHTML = `
      <div class="modal-panel red-border" style="text-align:center; max-width:460px;">
        <div style="font-size:10px; color:#ff4d7d; letter-spacing:2px; margin-bottom:4px;">FLATLINE #${flatlineCount} // TACTICAL CHECKPOINT READY</div>
        <h2 class="modal-title red" style="margin-bottom:14px;">FLATLINED</h2>
        <p style="font-size:13px; color:#d0dce8; margin-bottom:20px; line-height:1.65;">
          "Pliskin? Pliskin! Come in, dammit—!"<br/>
          <span style="color:#8ea4bc; font-size:11px;">Press [R] or [SPACE] for instant tactical restart.</span>
        </p>
        <div class="modal-actions" style="justify-content:center;">
          <button type="button" class="primary-btn" id="btn-death-restart">RESTART ENCOUNTER [R / SPACE]</button>
          <button type="button" class="secondary-btn" id="btn-death-menu">MAIN MENU</button>
        </div>
      </div>
    `;
    this.deathBackdrop.classList.add('open');

    this.deathBackdrop.querySelector('#btn-death-restart')?.addEventListener('click', () => {
      eventBus.emit('modal:close', { id: 'death' });
      eventBus.emit('scene:restart-encounter');
    });
    this.deathBackdrop.querySelector('#btn-death-menu')?.addEventListener('click', () => {
      eventBus.emit('modal:close', { id: 'death' });
      eventBus.emit('scene:return-menu');
    });
  }

  openVictory(data: VictorySummaryData): void {
    this.closeAll();
    this.activeModal = 'victory';
    const highlightsHtml = data.highlights
      .map((h) => `<b>${h.label}:</b> ${h.value}<br/>`)
      .join('');
    const continueBtnHtml = data.openBaystateMap
      ? `<button type="button" class="primary-btn" id="btn-vic-open-map">${data.nextLevelLabel ?? 'OPEN BAYSTATE CITY MAP ▶'}</button>`
      : data.nextLevelId
        ? `<button type="button" class="primary-btn" id="btn-vic-continue">${data.nextLevelLabel ?? 'CONTINUE TO NEXT EPISODE ▶'}</button>`
        : '';

    this.victoryBackdrop.innerHTML = `
      <div class="modal-panel" style="max-width:660px;">
        <div class="modal-header">
          <div>
            <div style="font-size:10px; color:#38bdf8; letter-spacing:2px;">EPISODE COMPLETE</div>
            <h2 class="modal-title">${data.nextLeadTitle}</h2>
          </div>
        </div>
        <p style="font-size:13px; line-height:1.68; color:#d8e6f4; margin:0 0 12px 0;">
          ${data.debriefParagraph}
        </p>
        <div class="summary-box">
          ${highlightsHtml}
          <b>EVIDENCE LOGGED:</b> ${data.evidenceFound} / ${data.evidenceTotal} Clues<br/>
          <b>HOSTILES NEUTRALIZED:</b> ${data.kills} | <b>SHOTS FIRED:</b> ${data.shotsFired} | <b>RESTARTS:</b> ${data.restarts}<br/>
          <b>REMAINING CREDITS:</b> $${data.eurocredits}
        </div>
        <div class="modal-actions">
          <button type="button" class="secondary-btn" id="btn-vic-explore">KEEP EXPLORING</button>
          <button type="button" class="secondary-btn" id="btn-vic-replay">REPLAY EPISODE</button>
          <button type="button" class="${data.nextLevelId || data.openBaystateMap ? 'secondary-btn' : 'primary-btn'}" id="btn-vic-menu">MAIN MENU</button>
          ${continueBtnHtml}
        </div>
      </div>
    `;
    this.victoryBackdrop.classList.add('open');

    this.victoryBackdrop.querySelector('#btn-vic-open-map')?.addEventListener('click', () => {
      eventBus.emit('audio:sfx', { name: 'holo_beep' });
      eventBus.emit('modal:close', { id: 'victory' });
      eventBus.emit('map:open', { debugPreview: false, returnMusicMode: 'baystate_streets' });
    });
    this.victoryBackdrop.querySelector('#btn-vic-continue')?.addEventListener('click', () => {
      if (!data.nextLevelId) return;
      eventBus.emit('audio:sfx', { name: 'ui_click' });
      eventBus.emit('modal:close', { id: 'victory' });
      eventBus.emit('scene:continue-next-level', { nextLevelId: data.nextLevelId });
    });
    this.victoryBackdrop.querySelector('#btn-vic-explore')?.addEventListener('click', () => {
      eventBus.emit('modal:close', { id: 'victory' });
      eventBus.emit('scene:keep-exploring');
    });
    this.victoryBackdrop.querySelector('#btn-vic-replay')?.addEventListener('click', () => {
      eventBus.emit('modal:close', { id: 'victory' });
      eventBus.emit('scene:launch-level', { levelId: data.levelId, fromSave: false });
    });
    this.victoryBackdrop.querySelector('#btn-vic-menu')?.addEventListener('click', () => {
      eventBus.emit('modal:close', { id: 'victory' });
      eventBus.emit('scene:return-menu');
    });
  }

  closeAll(): void {
    this.activeModal = null;
    this.pauseBackdrop.classList.remove('open');
    this.deathBackdrop.classList.remove('open');
    this.victoryBackdrop.classList.remove('open');
  }
}
