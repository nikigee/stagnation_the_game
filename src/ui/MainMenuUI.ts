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
            <div class="menu-kicker">What are you willing to do, renegade?</div>
            <h1 class="menu-title">CYBERPUNK: STAGNATION</h1>
            <div class="menu-tagline">A Cyberpunk Adventure</div>
          </div>
          <div class="menu-nav-tabs">
            <button type="button" class="menu-tab-btn ${this.activeTab === 'home' ? 'active' : ''}" data-tab="home">DEPLOY</button>
            <button type="button" class="menu-tab-btn ${this.activeTab === 'chapters' ? 'active' : ''}" data-tab="chapters">LEVEL SELECT</button>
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
            Episode: ${saveChapterTitle} | Clues: ${saveEvidenceFound}/${saveEvidenceTotal} | Credits: $${save.player.eurocredits} | Saved: ${new Date(save.savedAt).toLocaleString()}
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
                   <button type="button" class="secondary-btn" id="btn-menu-new">NEW CAMPAIGN — EP. 1: THE GRIZZLY GROTTO</button>`
                : `<button type="button" class="primary-btn" id="btn-menu-new">DEPLOY: ACT I, EP. 1 (2083)</button>`
            }
            <button type="button" class="secondary-btn" id="btn-menu-open-chapters">LEVEL SELECT</button>
            <button type="button" class="secondary-btn" id="btn-menu-open-settings">AUDIO &amp; DISPLAY SETTINGS</button>
            ${saveInfo}
          </div>

          <div class="brief-card">
            <h3>PARIS, 2083</h3>
            <p>
              Twenty years after The Incursion, technological progress has flatlined beneath neon rain, rising seas, and rival superpowers locked in a cold stalemate.
            </p>
            <p>
              You are <b>Iroquois Pliskin</b>—a retired soldier pulled back into the dark by an unexpected phone call from your old war buddy, Detective Mitch. One quiet drop into restricted Paris airspace is all it takes to wake up the ghosts you left behind.
            </p>
            <div class="tag-row">
              <span class="tag-pill playable">EP. 1 – EP. 11 PLAYABLE (ACT II LIVE)</span>
              <span class="tag-pill">NOIR THRILLER</span>
              <span class="tag-pill">TACTICAL ACTION</span>
              <span class="tag-pill">INVESTIGATION</span>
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
          const episodes = CAMPAIGN_CHAPTERS.filter(
            (c) => c.act === act && c.status === 'playable',
          );
          if (episodes.length === 0) return '';
          const heading = episodes[0]?.actTitle ?? `ACT ${act}`;
          const cards = episodes
            .map((ch) => {
              const completed = save?.completedLevels.includes(ch.id);
              return `
                <div class="chapter-card playable">
                  <div>
                    <div class="chapter-meta">${ch.episodeBadge ?? `EP. ${String(ch.chapterNumber).padStart(2, '0')}`} // ${ch.timestamp}</div>
                    <h4>${ch.title}${completed ? ' ✓' : ''}</h4>
                    <div style="font-size:10px; color:#8ea4bc; margin-bottom:6px;">${ch.location}</div>
                    <p class="chapter-desc">${ch.summary}</p>
                  </div>
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:6px; flex-wrap:wrap;">
                    <span class="tag-pill playable">PLAYABLE NOW</span>
                    ${
                      ch.id === 'act1_halo_grotto'
                        ? `<div style="display:flex; gap:6px; flex-wrap:wrap;">
                             <button type="button" class="primary-btn" style="padding:7px 12px; font-size:11px;" data-launch-cinematic="${ch.id}">LAUNCH (INTRO)</button>
                             <button type="button" class="secondary-btn" style="padding:7px 10px; font-size:11px;" data-launch-level="${ch.id}">SKIP TO BAR</button>
                           </div>`
                        : ch.id === 'act1_combat_zone'
                          ? `<div style="display:flex; gap:6px; flex-wrap:wrap;">
                               <button type="button" class="primary-btn" style="padding:7px 12px; font-size:11px;" data-launch-cinematic="${ch.id}">LAUNCH (INTRO)</button>
                               <button type="button" class="secondary-btn" style="padding:7px 10px; font-size:11px;" data-launch-level="${ch.id}">SKIP TO ZONE</button>
                             </div>`
                          : `<button type="button" class="primary-btn" style="padding:7px 14px; font-size:11px;" data-launch-level="${ch.id}">LAUNCH</button>`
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
          const levelId = btn.dataset.launchCinematic as LevelId;
          const cinematicId =
            levelId === 'act1_combat_zone' ? 'ep4_state_of_emergency' : 'ch1_intro';
          eventBus.emit('scene:launch-cinematic', {
            cinematicId,
            nextLevelId: levelId,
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
      const spoilerFreeBios: Record<string, { role: string; bio: string }> = {
        skye: {
          role: 'Ambient DJ',
          bio: 'Quiet, unflappable club DJ spinning calm ambient sets at a dim riverside dive in Paris.',
        },
        houston: {
          role: 'Unknown',
          bio: 'A sharp-suited stranger who keeps his own counsel and watches the room a little too closely.',
        },
      };
      const crewCards = PARTY_ORDER.map((id) => {
        const p = PARTY_PROFILES[id];
        const safe = spoilerFreeBios[id];
        return `
          <div class="ev-card found" style="border-color: ${p.accentColor};">
            <h4 style="color:${p.accentColor};">${p.name} [${p.callsign}]</h4>
            <div style="font-size:10px; color:#8ea4bc; margin-bottom:6px;">${safe?.role ?? p.role} // ${safe ? 'CLASSIFIED' : p.faction}</div>
            <p>${safe?.bio ?? p.bio}</p>
          </div>
        `;
      }).join('');

      body.innerHTML = `
        <h3 class="act-heading">TACTICAL CONTROLS</h3>
        <div class="controls-grid" style="margin-bottom:18px;">
          <div><b>WASD / ARROWS</b> — Move</div>
          <div><b>MOUSE + LMB</b> — Aim &amp; Shoot / Slash</div>
          <div><b>SPACE / RMB</b> — Tactical Dash</div>
          <div><b>1 / 2 / 3 / 4 / 5 / 6</b> — 9mm / Knife / Shotgun / SMG / FN-RAL / Rail-88</div>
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
