import type { AppServices } from '@/core/AppContext';
import type { ModalId } from '@/core/Types';
import { eventBus } from '@/core/EventBus';
import { MainMenuUI } from './MainMenuUI';
import { HUDUI } from './HUDUI';
import { DialogueUI } from './DialogueUI';
import { DossierUI } from './DossierUI';
import { ModalsUI } from './ModalsUI';

export class UIManager {
  private services: AppServices;
  readonly mainMenu: MainMenuUI;
  readonly hud: HUDUI;
  readonly dialogueUI: DialogueUI;
  readonly dossier: DossierUI;
  readonly modals: ModalsUI;
  private crtOverlay: HTMLElement | null;
  private cutsceneActive = false;

  constructor(root: HTMLElement, services: AppServices) {
    this.services = services;
    this.crtOverlay = document.getElementById('crt-overlay');

    this.hud = new HUDUI(root);
    this.dialogueUI = new DialogueUI(root, services.dialogue);
    this.dossier = new DossierUI(root, services);
    this.modals = new ModalsUI(root, services);
    this.mainMenu = new MainMenuUI(root, services);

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

    eventBus.on('modal:open', ({ id, data }) => {
      this.openModal(id, data);
    });

    eventBus.on('modal:close', ({ id }) => {
      this.closeModal(id);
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

      // Quick mute hotkey works anywhere
      if (key === 'm') {
        const cur = this.services.settingsManager.get();
        this.services.settingsManager.update({ muted: !cur.muted });
        return;
      }

      if (this.mainMenu.isVisible()) {
        return;
      }

      // Dialogue keyboard controls
      if (this.services.dialogue.isOpen()) {
        if (key === 'e' || key === ' ' || key === 'enter') {
          e.preventDefault();
          this.dialogueUI.handleAdvanceInput();
        } else if (key === '1' || key === '2' || key === '3') {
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
