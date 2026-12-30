import Phaser from 'phaser';
import './styles/main.css';
import { CampaignState } from '@/core/CampaignState';
import { SaveManager } from '@/core/SaveManager';
import { SettingsManager } from '@/core/SettingsManager';
import { SoundEngine } from '@/audio/SoundEngine';
import { DialogueSystem } from '@/systems/DialogueSystem';
import { setAppServices, type AppServices } from '@/core/AppContext';
import { eventBus } from '@/core/EventBus';
import { levelRegistry } from '@/levels/LevelRegistry';
import { UIManager } from '@/ui/UIManager';
import { BootScene } from '@/scenes/BootScene';
import { MenuBackdropScene } from '@/scenes/MenuBackdropScene';
import { CinematicScene } from '@/scenes/CinematicScene';
import { LevelScene } from '@/scenes/LevelScene';

function bootstrap(): void {
  const saveManager = new SaveManager();
  const settingsManager = new SettingsManager();
  const state = new CampaignState(saveManager.load());
  const sound = new SoundEngine();
  const dialogue = new DialogueSystem(state);

  const services: AppServices = {
    state,
    saveManager,
    settingsManager,
    sound,
    dialogue,
  };
  setAppServices(services);

  // Audio bindings
  eventBus.on('audio:mode', ({ mode }) => sound.setMode(mode));
  eventBus.on('audio:rain', ({ level }) => sound.setRainLevel(level));
  eventBus.on('audio:sfx', ({ name }) => sound.playSfx(name));

  // Unlock Web Audio cleanly on first pointer or keyboard gesture
  const unlockAudio = () => {
    sound.init();
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);

  // Mount DOM UI Layer
  const uiRoot = document.getElementById('ui-root');
  if (!uiRoot) throw new Error('Missing #ui-root mount container.');
  const ui = new UIManager(uiRoot, services);
  // Attempt immediate menu theme playback (silently defers to first gesture if autoplay is blocked)
  sound.init();

  // Sync visible viewport height/width cleanly on iPadOS Safari, Stage Manager, & Split View
  const getViewportSize = (): { width: number; height: number } => {
    const vv = window.visualViewport;
    const width = Math.max(
      320,
      Math.round(vv?.width ?? document.documentElement.clientWidth ?? window.innerWidth),
    );
    const height = Math.max(
      320,
      Math.round(vv?.height ?? document.documentElement.clientHeight ?? window.innerHeight),
    );
    return { width, height };
  };

  const applyViewportCssVars = (): { width: number; height: number } => {
    const { width, height } = getViewportSize();
    document.documentElement.style.setProperty('--app-width', `${width}px`);
    document.documentElement.style.setProperty('--app-height', `${height}px`);
    if (window.scrollX !== 0 || window.scrollY !== 0) {
      window.scrollTo(0, 0);
    }
    return { width, height };
  };

  const initialSize = applyViewportCssVars();

  // Prevent trackpad two-finger right-click context menu over the gameplay canvas
  document.getElementById('game-root')?.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  // Boot Phaser 3 Game
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: initialSize.width,
    height: initialSize.height,
    backgroundColor: '#05060a',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [BootScene, MenuBackdropScene, CinematicScene, LevelScene],
  });

  let resizeRaf: number | null = null;
  const syncViewportAndPhaser = (): void => {
    if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = null;
      const { width, height } = applyViewportCssVars();
      if (game.scale && (game.scale.width !== width || game.scale.height !== height)) {
        game.scale.resize(width, height);
      }
    });
  };

  window.addEventListener('resize', syncViewportAndPhaser);
  window.addEventListener('orientationchange', () => {
    syncViewportAndPhaser();
    window.setTimeout(syncViewportAndPhaser, 220);
  });
  window.visualViewport?.addEventListener('resize', syncViewportAndPhaser);
  window.visualViewport?.addEventListener('scroll', syncViewportAndPhaser);

  const stopActiveScenes = () => {
    if (game.scene.isActive('MenuBackdropScene')) {
      game.scene.stop('MenuBackdropScene');
    }
    if (game.scene.isActive('CinematicScene')) {
      game.scene.stop('CinematicScene');
    }
    if (game.scene.isActive('LevelScene')) {
      game.scene.stop('LevelScene');
    }
  };

  // Scene routing via EventBus
  eventBus.on('scene:launch-level', ({ levelId, fromSave, carryOver }) => {
    sound.init();
    dialogue.clear();
    ui.mainMenu.hide();
    ui.dossier.close();
    ui.modals.closeAll();

    if (!carryOver) {
      if (fromSave) {
        const loaded = saveManager.load();
        if (loaded) {
          state.loadFromSave(loaded);
        } else {
          state.reset(levelId);
        }
      } else {
        state.reset(levelId);
      }
    }

    eventBus.emit('cutscene:active', { active: false });
    eventBus.emit('cinematic:hud', { visible: false });
    stopActiveScenes();
    game.scene.start('LevelScene', { levelId, fromSave: Boolean(fromSave) });
  });

  eventBus.on(
    'scene:launch-cinematic',
    ({ cinematicId, nextLevelId, preserveState, victoryData }) => {
      sound.init();
      dialogue.clear();
      ui.mainMenu.hide();
      ui.dossier.close();
      ui.modals.closeAll();
      ui.hud.setVisible(false);

      if (!preserveState) {
        state.reset(nextLevelId ?? 'act1_halo_grotto');
      }

      stopActiveScenes();
      game.scene.start('CinematicScene', { cinematicId, nextLevelId, victoryData });
    },
  );

  eventBus.on('scene:continue-next-level', ({ nextLevelId }) => {
    sound.init();
    dialogue.clear();
    ui.mainMenu.hide();
    ui.dossier.close();
    ui.modals.closeAll();

    const nextZoneId =
      levelRegistry.get(nextLevelId)?.definition.defaultZoneId ??
      (nextLevelId === 'act1_combat_zone' ? 'combat_zone_streets' : 'grotto_bar');
    state.advanceToChapter(nextLevelId, nextZoneId);
    saveManager.save(state.serialize());

    if (nextLevelId === 'act1_combat_zone') {
      ui.hud.setVisible(false);
      stopActiveScenes();
      game.scene.start('CinematicScene', {
        cinematicId: 'ep4_state_of_emergency',
        nextLevelId: 'act1_combat_zone',
      });
      return;
    }

    eventBus.emit('cutscene:active', { active: false });
    eventBus.emit('cinematic:hud', { visible: false });
    stopActiveScenes();
    game.scene.start('LevelScene', { levelId: nextLevelId, fromSave: false });
  });

  eventBus.on('map:travel', ({ targetLevelId }) => {
    if (targetLevelId && levelRegistry.get(targetLevelId)) {
      const nextZoneId = levelRegistry.get(targetLevelId)!.definition.defaultZoneId;
      state.advanceToChapter(targetLevelId, nextZoneId);
      saveManager.save(state.serialize());
      ui.busTransit.play(targetLevelId, () => {
        eventBus.emit('scene:launch-level', {
          levelId: targetLevelId,
          fromSave: false,
          carryOver: true,
        });
      });
    }
  });

  eventBus.on('scene:return-menu', () => {
    dialogue.clear();
    ui.dossier.close();
    ui.modals.closeAll();
    ui.baystateMap.hide();
    ui.hud.setVisible(false);
    eventBus.emit('cinematic:hud', { visible: false });
    eventBus.emit('cutscene:active', { active: false });

    if (game.scene.isActive('CinematicScene')) {
      game.scene.stop('CinematicScene');
    }
    if (game.scene.isActive('LevelScene')) {
      game.scene.stop('LevelScene');
    }
    if (!game.scene.isActive('MenuBackdropScene')) {
      game.scene.start('MenuBackdropScene');
    }
    sound.setMode('menu');
    sound.setRainLevel(0.06);
    ui.mainMenu.show('home');
  });
}

bootstrap();
