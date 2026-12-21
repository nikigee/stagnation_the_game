import type { AppServices } from '@/core/AppContext';
import type { LevelId } from '@/core/Types';
import { CAMPAIGN_CHAPTERS, getChapterMeta } from '@/data/campaign';
import { EVIDENCE_BY_ID, EVIDENCE_LIST } from '@/data/evidence';
import { PARTY_ORDER, PARTY_PROFILES } from '@/data/party';
import { eventBus } from '@/core/EventBus';

type MenuTab = 'home' | 'chapters' | 'settings' | 'briefing';

export class MainMenuUI {
  private root: HTMLDivElement;
  private services: AppServices;
  private activeTab: MenuTab = 'home';
  private visible = true;

  constructor(parent: HTMLElement, services: AppServices) {
    this.services = services;
    this.root = document.createElement('div');
    this.root.className = 'main-menu-overlay';
    parent.appendChild(this.root);
    this.render();
  }

  isVisible(): boolean {
    return this.visible;
  }

  show(tab: MenuTab = 'home'): void {
    this.visible = true;
    this.activeTab = tab;
    this.root.classList.remove('hidden');
    this.render();
  }

  hide(): void {
    this.visible = false;
    this.root.classList.add('hidden');
  }

  render(): void {
    const save = this.services.saveManager.load();
    const settings = this.services.settingsManager.get();

    this.root.innerHTML = `
      <div class="menu-shell">
        <div class="menu-hero">
          <div>
            <div class="menu-kicker">PARIS 2083 // BAY STATE CITY // NEW YORK</div>
            <h1 class="menu-title">CYBERPUNK: STAGNATION</h1>
            <div class="menu-tagline">A 3-Act Cyberpunk Tactical Action-Investigation Adaptation</div>
          </div>
          <div class="menu-nav-tabs">
            <button type="button" class="menu-tab-btn ${this.activeTab === 'home' ? 'active' : ''}" data-tab="home">DEPLOY</button>
            <button type="button" class="menu-tab-btn ${this.activeTab === 'chapters' ? 'active' : ''}" data-tab="chapters">CHAPTER SELECT</button>
            <button type="button" class="menu-tab-btn ${this.activeTab === 'briefing' ? 'active' : ''}" data-tab="briefing">CREW &amp; CONTROLS</button>
            <button type="button" class="menu-tab-btn ${this.activeTab === 'settings' ? 'active' : ''}" data-tab="settings">SETTINGS</button>
          </div>
        </div>
        <div class="menu-body" id="menu-body-slot"></div>
      </div>
    `;

    const body = this.root.querySelector<HTMLDivElement>('#menu-body-slot')!;

    if (this.activeTab === 'home') {
      const saveChapterTitle = save
        ? getChapterMeta(save.currentLevelId)?.title ?? save.currentLevelId
        : '';
      const saveEvidenceFound = save
        ? save.evidence.filter((id) => EVIDENCE_BY_ID[id]?.levelId === save.currentLevelId).length
        : 0;
      const saveEvidenceTotal = save
        ? EVIDENCE_LIST.filter((e) => e.levelId === save.currentLevelId).length
        : 0;

      const saveInfo = save
        ? `<div class="save-badge">
            <b>SAVED OPERATION DETECTED</b><br/>
            Chapter: ${saveChapterTitle} | Clues: ${saveEvidenceFound}/${saveEvidenceTotal} | Credits: €${save.player.eurocredits} | Saved: ${new Date(save.savedAt).toLocaleString()}
           </div>`
        : `<div class="save-badge" style="border-color: rgba(148,163,184,0.3); color: #94a3b8; background: rgba(15,23,42,0.5);">
            No active operation save detected. Ready for fresh deployment.
           </div>`;

      body.innerHTML = `
        <div class="home-grid">
          <div class="home-actions">
            ${
              save
                ? `<button type="button" class="primary-btn" id="btn-menu-continue">CONTINUE OPERATION</button>
                   <button type="button" class="secondary-btn" id="btn-menu-new">NEW CAMPAIGN — CH. 1: THE GRIZZLY GROTTO</button>`
                : `<button type="button" class="primary-btn" id="btn-menu-new">DEPLOY: ACT I, CH. 1 (2083)</button>`
            }
            <button type="button" class="secondary-btn" id="btn-menu-open-chapters">VIEW 3-ACT CAMPAIGN ROADMAP</button>
            <button type="button" class="secondary-btn" id="btn-menu-open-settings">AUDIO &amp; DISPLAY SETTINGS</button>
            ${saveInfo}
          </div>

          <div class="brief-card">
            <h3>ACT I (2083) — CH. 1 &amp; CH. 2 PLAYABLE</h3>
            <p>
              Twenty years after The Incursion, technological progress has flatlined beneath neon rain and megacorp stagnation. You are <b>Iroquois Pliskin</b>—dropping 20,000ft into restricted <b>Paris 2083</b> airspace to meet war buddy Detective Mitch.
            </p>
            <p>
              <b>Two interconnected chapters:</b> Explore <b>The Grizzly Grotto</b> beside the Seine before an <b>ENS</b> hit squad guns down hacker Damian, then carry your looted gear and clues into <b>Suites La Rosière</b> to uncover <b>PROJECT: Athena</b> and <b>Hades</b>.
            </p>
            <div class="tag-row">
              <span class="tag-pill playable">CH. 1 &amp; CH. 2 PLAYABLE</span>
              <span class="tag-pill">HALO INTRO CUTSCENE</span>
              <span class="tag-pill">MGS CODEC 140.85</span>
              <span class="tag-pill">GEAR CARRYOVER</span>
            </div>
          </div>
        </div>
      `;

      body.querySelector('#btn-menu-continue')?.addEventListener('click', () => {
        eventBus.emit('audio:sfx', { name: 'ui_click' });
        eventBus.emit('scene:launch-level', {
          levelId: save!.currentLevelId,
          fromSave: true,
        });
      });

      body.querySelector('#btn-menu-new')?.addEventListener('click', () => {
        eventBus.emit('audio:sfx', { name: 'ui_click' });
        eventBus.emit('scene:launch-cinematic', {
          cinematicId: 'ch1_intro',
          nextLevelId: 'act1_halo_grotto',
        });
      });

      body.querySelector('#btn-menu-open-chapters')?.addEventListener('click', () => {
        eventBus.emit('audio:sfx', { name: 'ui_click' });
        this.activeTab = 'chapters';
        this.render();
      });

      body.querySelector('#btn-menu-open-settings')?.addEventListener('click', () => {
        eventBus.emit('audio:sfx', { name: 'ui_click' });
        this.activeTab = 'settings';
        this.render();
      });
    } else if (this.activeTab === 'chapters') {
      const acts = [1, 2, 3] as const;
      body.innerHTML = acts
        .map((act) => {
          const chapters = CAMPAIGN_CHAPTERS.filter((c) => c.act === act);
          const heading = chapters[0]?.actTitle ?? `ACT ${act}`;
          const cards = chapters
            .map((ch) => {
              const isPlayable = ch.status === 'playable';
              const completed = save?.completedLevels.includes(ch.id);
              return `
                <div class="chapter-card ${isPlayable ? 'playable' : 'locked'}">
                  <div>
                    <div class="chapter-meta">CH. ${String(ch.chapterNumber).padStart(2, '0')} // ${ch.timestamp}</div>
                    <h4>${ch.title}${completed ? ' ✓' : ''}</h4>
                    <div style="font-size:10px; color:#8ea4bc; margin-bottom:6px;">${ch.location}</div>
                    <p class="chapter-desc">${ch.summary}</p>
                  </div>
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:6px; flex-wrap:wrap;">
                    <span class="tag-pill ${isPlayable ? 'playable' : 'locked'}">
                      ${isPlayable ? 'PLAYABLE NOW' : 'IN DEVELOPMENT'}
                    </span>
                    ${
                      isPlayable
                        ? ch.id === 'act1_halo_grotto'
                          ? `<div style="display:flex; gap:6px; flex-wrap:wrap;">
                               <button type="button" class="primary-btn" style="padding:7px 12px; font-size:11px;" data-launch-cinematic="${ch.id}">LAUNCH (INTRO)</button>
                               <button type="button" class="secondary-btn" style="padding:7px 10px; font-size:11px;" data-launch-level="${ch.id}">SKIP TO BAR</button>
                             </div>`
                          : `<button type="button" class="primary-btn" style="padding:7px 14px; font-size:11px;" data-launch-level="${ch.id}">LAUNCH</button>`
                        : ''
                    }
                  </div>
                </div>
              `;
            })
            .join('');
          return `<div class="act-section"><h3 class="act-heading">${heading}</h3><div class="chapter-grid">${cards}</div></div>`;
        })
        .join('');

      body.querySelectorAll<HTMLButtonElement>('[data-launch-cinematic]').forEach((btn) => {
        btn.addEventListener('click', () => {
          eventBus.emit('audio:sfx', { name: 'ui_click' });
          eventBus.emit('scene:launch-cinematic', {
            cinematicId: 'ch1_intro',
            nextLevelId: btn.dataset.launchCinematic as LevelId,
          });
        });
      });

      body.querySelectorAll<HTMLButtonElement>('[data-launch-level]').forEach((btn) => {
        btn.addEventListener('click', () => {
          eventBus.emit('audio:sfx', { name: 'ui_click' });
          eventBus.emit('scene:launch-level', {
            levelId: btn.dataset.launchLevel as LevelId,
            fromSave: false,
          });
        });
      });
    } else if (this.activeTab === 'briefing') {
      const crewCards = PARTY_ORDER.map((id) => {
        const p = PARTY_PROFILES[id];
        return `
          <div class="ev-card found" style="border-color: ${p.accentColor};">
            <h4 style="color:${p.accentColor};">${p.name} [${p.callsign}]</h4>
            <div style="font-size:10px; color:#8ea4bc; margin-bottom:6px;">${p.role} // ${p.faction}</div>
            <p>${p.bio}</p>
          </div>
        `;
      }).join('');

      body.innerHTML = `
        <h3 class="act-heading">TACTICAL CONTROLS</h3>
        <div class="controls-grid" style="margin-bottom:18px;">
          <div><b>WASD / ARROWS</b> — Move</div>
          <div><b>MOUSE + LMB</b> — Aim &amp; Shoot / Slash</div>
          <div><b>SPACE / RMB</b> — Tactical Dash</div>
          <div><b>1 / 2 / 3 / 4</b> — 9mm / Knife / Shotgun / SMG</div>
          <div><b>E</b> — Interact / Talk / Vault</div>
          <div><b>C</b> — Mitch Codec (140.85)</div>
          <div><b>TAB</b> — Case Dossier &amp; Lore</div>
          <div><b>Q / R / ESC</b> — Stim / Reload / Pause</div>
        </div>
        <h3 class="act-heading">THE RENEGADES // ACTIVE ROSTER</h3>
        <div class="evidence-grid">${crewCards}</div>
      `;
    } else if (this.activeTab === 'settings') {
      body.innerHTML = `
        <h3 class="act-heading">AUDIO &amp; VISUAL CONFIGURATION</h3>
        <div class="settings-grid">
          <label class="setting-row">
            <span>Master Volume (<b id="val-master">${Math.round(settings.masterVolume * 100)}%</b>)</span>
            <input type="range" id="set-master" min="0" max="100" value="${Math.round(settings.masterVolume * 100)}" />
          </label>
          <label class="setting-row">
            <span>Music &amp; Rain (<b id="val-music">${Math.round(settings.musicVolume * 100)}%</b>)</span>
            <input type="range" id="set-music" min="0" max="100" value="${Math.round(settings.musicVolume * 100)}" />
          </label>
          <label class="setting-row">
            <span>Combat &amp; UI SFX (<b id="val-sfx">${Math.round(settings.sfxVolume * 100)}%</b>)</span>
            <input type="range" id="set-sfx" min="0" max="100" value="${Math.round(settings.sfxVolume * 100)}" />
          </label>
          <label class="setting-row">
            <span>Mute All Audio [M]</span>
            <input type="checkbox" id="set-mute" ${settings.muted ? 'checked' : ''} />
          </label>
          <label class="setting-row">
            <span>CRT Scanlines &amp; Vignette</span>
            <input type="checkbox" id="set-crt" ${settings.crtEnabled ? 'checked' : ''} />
          </label>
          <label class="setting-row">
            <span>Camera Hit &amp; Blast Shake</span>
            <input type="checkbox" id="set-shake" ${settings.screenShake ? 'checked' : ''} />
          </label>
          <label class="setting-row">
            <span>Corner Tactical Minimap</span>
            <input type="checkbox" id="set-minimap" ${settings.showMinimap ? 'checked' : ''} />
          </label>
          <div class="setting-row">
            <span>Saved Progress Data</span>
            <button type="button" class="danger-btn" id="btn-clear-save">CLEAR SAVE</button>
          </div>
        </div>
      `;

      const bindRange = (id: string, valId: string, key: 'masterVolume' | 'musicVolume' | 'sfxVolume') => {
        const input = body.querySelector<HTMLInputElement>(`#${id}`);
        const readout = body.querySelector<HTMLElement>(`#${valId}`);
        input?.addEventListener('input', () => {
          const v = Number(input.value) / 100;
          if (readout) readout.textContent = `${input.value}%`;
          this.services.settingsManager.update({ [key]: v });
        });
      };

      bindRange('set-master', 'val-master', 'masterVolume');
      bindRange('set-music', 'val-music', 'musicVolume');
      bindRange('set-sfx', 'val-sfx', 'sfxVolume');

      body.querySelector<HTMLInputElement>('#set-mute')?.addEventListener('change', (e) => {
        this.services.settingsManager.update({ muted: (e.target as HTMLInputElement).checked });
      });
      body.querySelector<HTMLInputElement>('#set-crt')?.addEventListener('change', (e) => {
        this.services.settingsManager.update({ crtEnabled: (e.target as HTMLInputElement).checked });
      });
      body.querySelector<HTMLInputElement>('#set-shake')?.addEventListener('change', (e) => {
        this.services.settingsManager.update({ screenShake: (e.target as HTMLInputElement).checked });
      });
      body.querySelector<HTMLInputElement>('#set-minimap')?.addEventListener('change', (e) => {
        this.services.settingsManager.update({ showMinimap: (e.target as HTMLInputElement).checked });
      });
      body.querySelector('#btn-clear-save')?.addEventListener('click', () => {
        this.services.saveManager.clear();
        this.services.state.reset();
        eventBus.emit('audio:sfx', { name: 'ui_click' });
        this.render();
      });
    }

    // Bind nav tabs
    this.root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        eventBus.emit('audio:sfx', { name: 'ui_click' });
        this.activeTab = btn.dataset.tab as MenuTab;
        this.render();
      });
    });
  }
}
