import Phaser from 'phaser';
import { TextureFactory } from '@/assets/TextureFactory';
import { registerAllLevels } from '@/levels/registerLevels';
import { eventBus } from '@/core/EventBus';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    TextureFactory.generateAll(this);
    registerAllLevels();
    this.scene.start('MenuBackdropScene');
    eventBus.emit('app:boot-ready');
  }
}
