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
  private bossBarWrap!: HTMLElement;
  private bossNameEl!: HTMLElement;
  private bossSubEl!: HTMLElement;
  private bossFillEl!: HTMLElement;
  private bossHpEl!: HTMLElement;
  private dangerVignette!: HTMLElement;
  private lastHp = 100;
  private flashTimeout: number | null = null;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.id = 'hud-root';
    this.root.className = 'hidden';
    this.root.innerHTML = `
      <div id="danger-vignette" aria-hidden="true"></div>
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
            <span id="hud-credits" class="hud-val amber">$250</span>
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

      <div id="boss-bar-wrap" class="hidden">
        <div class="boss-bar-header">
          <span id="boss-bar-name">BITUITUS</span>
          <span id="boss-bar-sub">PHASE 1</span>
          <span id="boss-bar-hp">340 / 340</span>
        </div>
        <div class="boss-bar-track"><div id="boss-bar-fill"></div></div>
      </div>

      <div id="controls-hint">
        WASD: Move | Mouse+LMB: Attack | SPACE/RMB: Dash | 1–6: Weapons | E: Interact | C: Mitch | TAB: Dossier | R: Reload | Q: Stim | ESC: Menu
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
    this.bossBarWrap = this.root.querySelector('#boss-bar-wrap')!;
    this.bossNameEl = this.root.querySelector('#boss-bar-name')!;
    this.bossSubEl = this.root.querySelector('#boss-bar-sub')!;
    this.bossFillEl = this.root.querySelector('#boss-bar-fill')!;
    this.bossHpEl = this.root.querySelector('#boss-bar-hp')!;
    this.dangerVignette = this.root.querySelector('#danger-vignette')!;

    this.root.querySelector('#btn-hud-dossier')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement)?.blur();
      eventBus.emit('modal:toggle', { id: 'dossier' });
    });
    this.root.querySelector('#btn-hud-codec')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement)?.blur();
      eventBus.emit('scene:call-codec');
    });
    this.root.querySelector('#btn-hud-pause')?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement)?.blur();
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
    this.stimsEl.textContent =
      s.stimCooldownSec && s.stimCooldownSec > 0.05
        ? `${s.stims} (${s.stimCooldownSec.toFixed(1)}s)`
        : String(s.stims);
    this.stimsEl.classList.toggle('amber', Boolean(s.stimCooldownSec && s.stimCooldownSec > 0.05));
    this.stimsEl.classList.toggle('green', !(s.stimCooldownSec && s.stimCooldownSec > 0.05));
    this.creditsEl.textContent = `$${s.eurocredits}`;
    this.zoneEl.textContent = s.zoneLabel;
    this.evidenceEl.textContent = `${s.evidenceFound} / ${s.evidenceTotal}`;
    this.objectiveEl.textContent = `OBJECTIVE: ${s.objective}`;

    // Hotline Miami crimson low-HP danger vignette & sharp hit flash
    const hpRatio = s.maxHp > 0 ? s.hp / s.maxHp : 1;
    const isLowHp = s.hp > 0 && hpRatio <= 0.35;
    const isDead = s.hp <= 0 || s.phase === 'dead';
    this.dangerVignette.classList.toggle('low-hp', isLowHp);
    this.dangerVignette.classList.toggle('dead', isDead);

    if (this.lastHp - s.hp >= 18) {
      this.dangerVignette.classList.add('hit-flash');
      if (this.flashTimeout !== null) window.clearTimeout(this.flashTimeout);
      this.flashTimeout = window.setTimeout(() => {
        this.dangerVignette.classList.remove('hit-flash');
        this.flashTimeout = null;
      }, 210);
    }
    this.lastHp = s.hp;

    if (s.bossBar && s.bossBar.hp > 0) {
      this.bossBarWrap.classList.remove('hidden');
      this.bossBarWrap.classList.toggle('phase-2', s.bossBar.phase === 2);
      this.bossNameEl.textContent = s.bossBar.name;
      this.bossSubEl.textContent = s.bossBar.subtitle;
      this.bossHpEl.textContent = `${Math.max(0, Math.ceil(s.bossBar.hp))} / ${s.bossBar.maxHp}`;
      const pct = Math.max(0, Math.min(100, (s.bossBar.hp / Math.max(1, s.bossBar.maxHp)) * 100));
      this.bossFillEl.style.width = `${pct}%`;
    } else {
      this.bossBarWrap.classList.add('hidden');
    }
  }
}
