import type Phaser from 'phaser';
import type { CampaignState } from '@/core/CampaignState';
import type { SaveManager } from '@/core/SaveManager';
import type { DialogueSystem } from '@/systems/DialogueSystem';
import type { CombatSystem } from '@/systems/CombatSystem';
import type { CutsceneSystem } from '@/systems/CutsceneSystem';
import type { Player } from '@/entities/Player';
import type { Enemy } from '@/entities/Enemy';
import type { Turret } from '@/entities/Turret';
import type { PartyAlly, AllyVisualProfile } from '@/entities/PartyAlly';
import type {
  BossBarSnapshot,
  EnemyType,
  InteractableRuntime,
  LevelDefinition,
  LevelId,
  LevelPhase,
  VictorySummaryData,
} from '@/core/Types';

export interface PartySpawnConfig {
  id: string;
  x: number;
  y: number;
  angle?: number;
  ko?: boolean;
  customProfile?: AllyVisualProfile;
}

export interface LevelHostContext {
  readonly scene: Phaser.Scene;
  readonly state: CampaignState;
  readonly saveManager: SaveManager;
  readonly dialogue: DialogueSystem;
  readonly combat: CombatSystem;
  readonly cutscene: CutsceneSystem;
  getPlayer(): Player;
  getZoneId(): string;
  getPhase(): LevelPhase;
  setPhase(phase: LevelPhase): void;
  transitionZone(zoneId: string, spawnX: number, spawnY: number, onArrived?: () => void): void;
  rebuildZoneWallsAndProps(): void;
  spawnEnemy(id: string, type: EnemyType, x: number, y: number): Enemy;
  clearEnemies(): void;
  getEnemies(): Enemy[];
  setTurret(turret: Turret | null): void;
  getTurret(): Turret | null;
  syncPartyAllies(spawns: PartySpawnConfig[]): void;
  getPartyAllies(): Map<string, PartyAlly>;
  refreshHUD(): void;
  setCameraOverride(x: number, y: number): void;
  clearCameraOverride(): void;
  setRainOverride?(intensity: number | null): void;
  setCrowdDensity?(density: number): void;
  scatterCrowd?(originX: number, originY: number, radius?: number): void;
  setTrafficDensity?(density: number): void;
}

export interface LevelController {
  onLevelStart(fromSave: boolean): void;
  onZoneEntered(zoneId: string): void;
  onUpdate(dt: number, zoneId: string): void;
  onPlayerFire?(zoneId: string): boolean;
  getInteractables(zoneId: string): InteractableRuntime[];
  getObjectiveText(): string;
  onCallCodec(): void;
  onEnemyKilled(enemy: Enemy): void;
  onTurretDestroyed(): void;
  onRestartEncounter(): void;
  /** Optional hook allowing a controller to display a top-center Boss Health Bar in the HUD. */
  getBossBarSnapshot?(): BossBarSnapshot | null;
  getVictorySummary(): VictorySummaryData | null;
}

export interface RegisteredLevel {
  definition: LevelDefinition;
  createController: (host: LevelHostContext) => LevelController;
}

class LevelRegistryImpl {
  private entries = new Map<LevelId, RegisteredLevel>();

  register(entry: RegisteredLevel): void {
    this.entries.set(entry.definition.id, entry);
  }

  get(id: LevelId): RegisteredLevel | undefined {
    return this.entries.get(id);
  }

  listPlayableIds(): LevelId[] {
    return Array.from(this.entries.keys());
  }
}

export const levelRegistry = new LevelRegistryImpl();
