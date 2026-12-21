import Phaser from 'phaser';
import type { InteractableRuntime } from '@/core/Types';

export class InteractionSystem {
  private promptContainer: Phaser.GameObjects.Container;
  private promptBg: Phaser.GameObjects.Graphics;
  private promptText: Phaser.GameObjects.Text;
  private markerGfx: Phaser.GameObjects.Graphics;
  private nearest: InteractableRuntime | null = null;

  constructor(scene: Phaser.Scene) {
    this.markerGfx = scene.add.graphics().setDepth(48);

    this.promptBg = scene.add.graphics();
    this.promptText = scene.add
      .text(0, 0, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#00f0ff',
      })
      .setOrigin(0.5);

    this.promptContainer = scene.add
      .container(0, 0, [this.promptBg, this.promptText])
      .setDepth(65)
      .setVisible(false);
  }

  update(
    playerX: number,
    playerY: number,
    interactables: InteractableRuntime[],
    hasLineOfSight: (x1: number, y1: number, x2: number, y2: number, throughGlass: boolean) => boolean,
    enabled: boolean,
    timeSec: number,
  ): void {
    this.markerGfx.clear();

    if (!enabled) {
      this.nearest = null;
      this.promptContainer.setVisible(false);
      return;
    }

    let best: InteractableRuntime | null = null;
    let bestDist = Infinity;

    for (const item of interactables) {
      const dist = Phaser.Math.Distance.Between(playerX, playerY, item.x, item.y);

      // Draw subtle pulsing world highlight ring for nearby points of interest
      if (dist < item.radius * 2.6) {
        const pulse = 0.45 + 0.35 * Math.sin(timeSec * 5.2);
        const col = item.highlightColor ?? 0x00f0ff;
        this.markerGfx.lineStyle(1.5, col, pulse * 0.65);
        this.markerGfx.strokeCircle(item.x, item.y, 12 + Math.sin(timeSec * 5.2) * 3);
      }

      if (dist <= item.radius && dist < bestDist) {
        if (hasLineOfSight(playerX, playerY, item.x, item.y, Boolean(item.throughGlass))) {
          best = item;
          bestDist = dist;
        }
      }
    }

    this.nearest = best;

    if (!best) {
      this.promptContainer.setVisible(false);
      return;
    }

    const labelStr = best.badge ? `[E] ${best.label} (${best.badge})` : `[E] ${best.label}`;
    this.promptText.setText(labelStr);
    const padX = 12;
    const padY = 6;
    const w = this.promptText.width + padX * 2;
    const h = this.promptText.height + padY * 2;
    const borderCol = best.highlightColor ?? 0x00f0ff;
    const bob = Math.sin(timeSec * 6.5) * 2.5;

    this.promptBg.clear();
    this.promptBg.fillStyle(0x060b14, 0.92);
    this.promptBg.fillRoundedRect(-w / 2, -h / 2, w, h, 4);
    this.promptBg.lineStyle(1.5, borderCol, 0.95);
    this.promptBg.strokeRoundedRect(-w / 2, -h / 2, w, h, 4);

    this.promptText.setColor(borderCol === 0xffb000 ? '#ffb000' : borderCol === 0x33ff88 ? '#33ff88' : '#00f0ff');
    this.promptContainer.setPosition(best.x, best.y - 36 + bob);
    this.promptContainer.setVisible(true);
  }

  triggerNearest(): boolean {
    if (!this.nearest) return false;
    this.nearest.action();
    return true;
  }

  destroy(): void {
    this.markerGfx.destroy();
    this.promptContainer.destroy();
  }
}
