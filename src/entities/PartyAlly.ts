import Phaser from 'phaser';
import type { PartyMemberId } from '@/core/Types';
import { PARTY_PROFILES } from '@/data/party';

export interface AllyVisualProfile {
  name: string;
  accentColor: string;
  accentHex: number;
  textureKey: string;
  koTextureKey?: string;
  combatCapable: boolean;
}

export class PartyAlly {
  readonly id: string;
  readonly profile: AllyVisualProfile;
  readonly sprite: Phaser.GameObjects.Sprite;

  private label: Phaser.GameObjects.Text;
  private isKO = false;
  private supportFireCd = 1.25;

  constructor(
    scene: Phaser.Scene,
    id: string,
    x: number,
    y: number,
    angle = 0,
    customProfile?: AllyVisualProfile,
  ) {
    this.id = id;
    this.profile = customProfile ?? PARTY_PROFILES[id as PartyMemberId];

    this.sprite = scene.add
      .sprite(x, y, this.profile.textureKey)
      .setRotation(angle)
      .setDepth(30);

    this.label = scene.add
      .text(x, y - 24, this.profile.name.toUpperCase(), {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: this.profile.accentColor,
        backgroundColor: 'rgba(6, 9, 14, 0.72)',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(40);
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  setPosition(x: number, y: number): void {
    this.sprite.setPosition(x, y);
    this.label.setPosition(x, y - 24);
  }

  setRotation(angle: number): void {
    if (!this.isKO) {
      this.sprite.setRotation(angle);
    }
  }

  setKO(ko: boolean): void {
    this.isKO = ko;
    if (ko && this.profile.koTextureKey) {
      this.sprite.setTexture(this.profile.koTextureKey);
      this.sprite.setRotation(0.18);
      this.label.setText(`${this.profile.name.toUpperCase()} [KO]`);
    } else {
      this.sprite.setTexture(this.profile.textureKey);
      this.label.setText(this.profile.name.toUpperCase());
    }
  }

  /**
   * During active lobby firefights, combat-capable allies (Marcus & Houston)
   * provide light suppressive fire so the crew feels genuinely present in battle.
   */
  updateCombatSupport(
    dt: number,
    target: { x: number; y: number } | null,
    hasLOS: boolean,
    onSuppressiveShot: (x: number, y: number, angle: number, color: number, damage: number) => void,
  ): void {
    if (this.isKO || !this.profile.combatCapable || !target) return;
    const angle = Math.atan2(target.y - this.y, target.x - this.x);
    this.sprite.setRotation(angle);

    this.supportFireCd -= dt;
    if (hasLOS && this.supportFireCd <= 0) {
      this.supportFireCd = 1.65 + Math.random() * 0.9;
      const spread = (Math.random() - 0.5) * 0.14;
      onSuppressiveShot(
        this.x + Math.cos(angle) * 14,
        this.y + Math.sin(angle) * 14,
        angle + spread,
        this.profile.accentHex,
        8,
      );
    }
  }

  destroy(): void {
    this.sprite.destroy();
    this.label.destroy();
  }
}
