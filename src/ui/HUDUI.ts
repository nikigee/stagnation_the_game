import type { HUDSnapshot } from '@/core/Types';
import { eventBus } from '@/core/EventBus';

export class HUDUI {
  private root: HTMLDivElement;
  private hpText!: HTMLElement;
  private hpFill!: HTMLElement;
  private dashFill!: HTMLElement;
  private weaponEl!: HTMLElement;
  private ammoEl!: HTMLElement;
  private stimsEl!: HTMLElement;
  private creditsEl!: HTMLElement;
  private zoneEl!: HTMLElement;
  private evidenceEl!: HTMLElement;
  private objectiveEl!: HTMLElement;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.id = 'hud-root';
    this.root.className = 'hidden';
    this.root.innerHTML = `
      <div id="hud-top">
        <div class="hud-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
            <span class="hud-label">PLISKIN // VITALS</span>
            <span id="hud-hp-text" class="hud-val red">100/100</span>
          </div>
          <div class="hp-bar-wrap"><div id="hud-hp-fill" class="hp-bar-fill"></div></div>
          <div class="dash-bar-wrap" title="Dash Readiness"><div id="hud-dash-fill" class="dash-bar-fill"></div></div>
          <div class="hud-row">
            <span id="hud-weapon" class="hud-val amber">[1] 9MM SILENCED</span>
            <span id="hud-ammo" class="hud-val">12 / 12</span>
            <span class="hud-label">|</span>
            <span class="hud-label">STIM [Q]:</span>
            <span id="hud-stims" class="hud-val green">2</span>
            <span class="hud-label">|</span>
            <span id="hud-credits" class="hud-val amber">€250</span>
          </div>
        </div>

        <div class="hud-card" style="text-align:right;">
          <div class="hud-row" style="margin-top:0; justify-content:flex-end;">
            <span id="hud-zone" class="hud-val">FLOOR 1 // STREET &amp; LOBBY</span>
            <span class="hud-label">|</span>
            <span class="hud-label">CLUES:</span>
            <span id="hud-evidence" class="hud-val green">0 / 5</span>
          </div>
          <div class="hud-btn-group">
            <button class="hud-btn" id="btn-hud-dossier" type="button">[TAB] DOSSIER</button>
            <button class="hud-btn" id="btn-hud-codec" type="button">[C] MITCH CODEC</button>
            <button class="hud-btn" id="btn-hud-pause" type="button">[ESC] MENU</button>
          </div>
        </div>
      </div>

      <div id="objective-banner">OBJECTIVE: INFILTRATE SUITES LA ROSIÈRE</div>

      <div id="controls-hint">
        WASD: Move | Mouse+LMB: Attack | SPACE/RMB: Dash | 1/2/3/4: Weapons | E: Interact | C: Mitch | TAB: Dossier | R: Reload | Q: Stim | ESC: Menu
      </div>
    `;

    parent.appendChild(this.root);

    this.hpText = this.root.querySelector('#hud-hp-text')!;
    this.hpFill = this.root.querySelector('#hud-hp-fill')!;
    this.dashFill = this.root.querySelector('#hud-dash-fill')!;
    this.weaponEl = this.root.querySelector('#hud-weapon')!;
    this.ammoEl = this.root.querySelector('#hud-ammo')!;
    this.stimsEl = this.root.querySelector('#hud-stims')!;
    this.creditsEl = this.root.querySelector('#hud-credits')!;
    this.zoneEl = this.root.querySelector('#hud-zone')!;
    this.evidenceEl = this.root.querySelector('#hud-evidence')!;
    this.objectiveEl = this.root.querySelector('#objective-banner')!;

    this.root.querySelector('#btn-hud-dossier')?.addEventListener('click', () => {
      eventBus.emit('modal:toggle', { id: 'dossier' });
    });
    this.root.querySelector('#btn-hud-codec')?.addEventListener('click', () => {
      eventBus.emit('scene:call-codec');
    });
    this.root.querySelector('#btn-hud-pause')?.addEventListener('click', () => {
      eventBus.emit('modal:toggle', { id: 'pause' });
    });
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  update(s: HUDSnapshot): void {
    this.hpText.textContent = `${Math.max(0, Math.ceil(s.hp))}/${s.maxHp}`;
    this.hpFill.style.width = `${Math.max(0, Math.min(100, (s.hp / s.maxHp) * 100))}%`;
    this.dashFill.style.width = `${Math.round(s.dashReadyRatio * 100)}%`;
    this.weaponEl.textContent = s.weaponLabel;
    this.ammoEl.textContent = s.ammoLabel;
    this.stimsEl.textContent = String(s.stims);
    this.creditsEl.textContent = `€${s.eurocredits}`;
    this.zoneEl.textContent = s.zoneLabel;
    this.evidenceEl.textContent = `${s.evidenceFound} / ${s.evidenceTotal}`;
    this.objectiveEl.textContent = `OBJECTIVE: ${s.objective}`;
  }
}
