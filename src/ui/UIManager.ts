import type { AppServices } from '@/core/AppContext';
import type { ModalId } from '@/core/Types';
import { eventBus, type CinematicHudPayload } from '@/core/EventBus';
import { MainMenuUI } from './MainMenuUI';
import { HUDUI } from './HUDUI';
import { DialogueUI } from './DialogueUI';
import { DossierUI } from './DossierUI';
import { ModalsUI } from './ModalsUI';
import { BaystateMapUI } from './BaystateMapUI';
import { BusTransitOverlay } from './BusTransitOverlay';

export class UIManager {
  private services: AppServices;
  readonly mainMenu: MainMenuUI;
  readonly hud: HUDUI;
  readonly dialogueUI: DialogueUI;
  readonly dossier: DossierUI;
  readonly modals: ModalsUI;
  readonly baystateMap: BaystateMapUI;
  readonly busTransit: BusTransitOverlay;
  private crtOverlay: HTMLElement | null;
  private cinematicHud: HTMLDivElement;
  private cinKicker: HTMLElement;
  private cinTitle: HTMLElement;
  private cinSubtitle: HTMLElement;
  private cinTelemetry: HTMLElement;
  private cinSkipBtn: HTMLButtonElement;
  private cutsceneActive = false;
  private cinematicHudVisible = false;

  constructor(root: HTMLElement, services: AppServices) {
    this.services = services;
    this.crtOverlay = document.getElementById('crt-overlay');

    this.hud = new HUDUI(root);
    this.cinematicHud = document.createElement('div');
    this.cinematicHud.id = 'cinematic-hud';
    this.cinematicHud.className = 'hidden';
    this.cinematicHud.innerHTML = `
      <div class="cinematic-meta">
        <div class="cinematic-kicker" id="cin-kicker"></div>
        <div class="cinematic-title" id="cin-title"></div>
        <div class="cinematic-subtitle" id="cin-subtitle"></div>
        <div class="cinematic-telemetry" id="cin-telemetry"></div>
      </div>
      <button type="button" class="cinematic-skip-btn" id="btn-cinematic-skip">[TAB] SKIP INTRO ▶▶</button>
    `;
    root.appendChild(this.cinematicHud);

    this.cinKicker = this.cinematicHud.querySelector('#cin-kicker')!;
    this.cinTitle = this.cinematicHud.querySelector('#cin-title')!;
    this.cinSubtitle = this.cinematicHud.querySelector('#cin-subtitle')!;
    this.cinTelemetry = this.cinematicHud.querySelector('#cin-telemetry')!;
    this.cinSkipBtn = this.cinematicHud.querySelector('#btn-cinematic-skip')!;
    this.cinSkipBtn.addEventListener('click', () => {
      this.cinSkipBtn.blur();
      eventBus.emit('audio:sfx', { name: 'ui_click' });
      eventBus.emit('cinematic:skip');
    });

    this.dialogueUI = new DialogueUI(root, services.dialogue);
    this.dossier = new DossierUI(root, services);
    this.modals = new ModalsUI(root, services);
    this.mainMenu = new MainMenuUI(root, services);
    this.baystateMap = new BaystateMapUI(root, services);
    this.busTransit = new BusTransitOverlay(root);

    this.applySettings();
    this.bindEvents();
    this.bindGlobalKeys();
  }

  private applySettings(): void {
    const s = this.services.settingsManager.get();
    this.services.sound.applySettings(s);
    this.crtOverlay?.classList.toggle('off', !s.crtEnabled);
  }

  private bindEvents(): void {
    eventBus.on('settings:changed', () => this.applySettings());

    eventBus.on('hud:visible', ({ visible }) => {
      this.hud.setVisible(visible);
    });

    eventBus.on('hud:update', (snapshot) => {
      this.hud.update(snapshot);
      this.dossier.setObjective(snapshot.objective);
    });

    eventBus.on('dialogue:show', ({ node }) => {
      this.dialogueUI.show(node);
    });

    eventBus.on('dialogue:hide', () => {
      this.dialogueUI.hide();
    });

    eventBus.on('cutscene:active', ({ active }) => {
      this.cutsceneActive = active;
      document.body.classList.toggle('cutscene', active);
    });

    eventBus.on('cinematic:hud', (payload) => {
      this.updateCinematicHud(payload);
    });

    eventBus.on('modal:open', ({ id, data }) => {
      this.openModal(id, data);
    });

    eventBus.on('modal:close', ({ id }) => {
      this.closeModal(id);
    });

    eventBus.on('map:open', (opts) => {
      this.baystateMap.show(opts);
    });

    eventBus.on('map:close', () => {
      this.baystateMap.hide();
    });

    eventBus.on('modal:toggle', ({ id }) => {
      if (this.mainMenu.isVisible() || this.cutsceneActive) return;
      if (id === 'dossier') {
        if (this.dossier.isOpen()) {
          eventBus.emit('modal:close', { id: 'dossier' });
        } else if (!this.services.dialogue.isOpen() && !this.modals.getActive()) {
          eventBus.emit('modal:open', { id: 'dossier' });
        }
      } else if (id === 'pause') {
        if (this.modals.getActive() === 'pause') {
          eventBus.emit('modal:close', { id: 'pause' });
        } else if (!this.modals.getActive()) {
          if (this.dossier.isOpen()) this.dossier.close();
          eventBus.emit('modal:open', { id: 'pause' });
        }
      }
    });
  }

  private updateCinematicHud(payload: CinematicHudPayload): void {
    this.cinematicHudVisible = payload.visible;
    this.cinematicHud.classList.toggle('hidden', !payload.visible);
    document.body.classList.toggle('cinematic-mode', payload.visible);

    if (!payload.visible) return;

    this.cinKicker.textContent = payload.kicker ?? '';
    this.cinTitle.textContent = payload.title ?? '';
    this.cinSubtitle.textContent = payload.subtitle ?? '';
    this.cinTelemetry.textContent = payload.telemetry ?? '';
    this.cinSkipBtn.textContent = payload.skipLabel ?? '[TAB] SKIP INTRO ▶▶';
    this.cinSkipBtn.style.display = payload.canSkip === false ? 'none' : '';
  }

  private openModal(id: ModalId, data?: import('@/core/Types').VictorySummaryData): void {
    if (id === 'dossier') {
      this.modals.closeAll();
      this.dossier.open();
    } else if (id === 'pause') {
      this.dossier.close();
      this.modals.openPause();
    } else if (id === 'death') {
      this.dossier.close();
      this.modals.openDeath();
    } else if (id === 'victory' && data) {
      this.dossier.close();
      this.modals.openVictory(data);
    }
  }

  private closeModal(id?: ModalId): void {
    if (!id || id === 'dossier') {
      this.dossier.close();
    }
    if (!id || id !== 'dossier') {
      this.modals.closeAll();
    }
  }

  private bindGlobalKeys(): void {
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();

      // Debug / Main Menu Baystate City Holomap shortcut: Ctrl+Shift+M, Cmd+Shift+M, or Alt+M
      const isMapShortcut =
        ((e.ctrlKey || e.metaKey) && e.shiftKey && key === 'm') ||
        (e.altKey && !e.ctrlKey && !e.metaKey && key === 'm');

      if (isMapShortcut) {
        if (this.baystateMap.isOpen()) {
          e.preventDefault();
          this.baystateMap.hide();
          return;
        }
        if (this.mainMenu.isVisible()) {
          e.preventDefault();
          this.baystateMap.show({ debugPreview: true, returnMusicMode: 'menu' });
          return;
        }
      }

      // Quick mute hotkey works anywhere (plain M only — never swallow modifier shortcuts)
      if (key === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const cur = this.services.settingsManager.get();
        this.services.settingsManager.update({ muted: !cur.muted });
        return;
      }

      if (this.baystateMap.isOpen()) {
        return;
      }

      if (this.mainMenu.isVisible()) {
        return;
      }

      // Prevent Safari / iPadOS keyboard scroll or focused-button Space activation during gameplay
      if (
        !this.modals.getActive() &&
        !this.dossier.isOpen() &&
        (key === ' ' || key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright')
      ) {
        const active = document.activeElement as HTMLElement | null;
        if (active && active.tagName === 'BUTTON') {
          active.blur();
        }
        e.preventDefault();
      }

      // Instant Hotline Miami zero-friction retry on FLATLINED modal
      if (this.modals.getActive() === 'death') {
        if (key === 'r' || key === ' ') {
          e.preventDefault();
          eventBus.emit('modal:close', { id: 'death' });
          eventBus.emit('scene:restart-encounter');
        }
        return;
      }

      if (key === 'tab' && this.cinematicHudVisible) {
        e.preventDefault();
        eventBus.emit('audio:sfx', { name: 'ui_click' });
        eventBus.emit('cinematic:skip');
        return;
      }

      // Dialogue keyboard controls
      if (this.services.dialogue.isOpen()) {
        if (key === 'e' || key === ' ' || key === 'enter') {
          e.preventDefault();
          this.dialogueUI.handleAdvanceInput();
        } else if (key === '1' || key === '2' || key === '3' || key === '4') {
          e.preventDefault();
          this.dialogueUI.handleNumberChoice(Number(key) - 1);
        }
        return;
      }

      if (key === 'tab') {
        e.preventDefault();
        eventBus.emit('modal:toggle', { id: 'dossier' });
        return;
      }

      if (key === 'escape') {
        e.preventDefault();
        if (this.dossier.isOpen()) {
          eventBus.emit('modal:close', { id: 'dossier' });
        } else if (this.modals.getActive() === 'pause') {
          eventBus.emit('modal:close', { id: 'pause' });
        } else if (!this.modals.getActive() && !this.cutsceneActive) {
          eventBus.emit('modal:open', { id: 'pause' });
        }
      }
    });
  }
}
