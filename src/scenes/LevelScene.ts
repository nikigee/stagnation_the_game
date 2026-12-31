import Phaser from 'phaser';
import type {
  EnemyType,
  HUDSnapshot,
  LevelDefinition,
  LevelId,
  LevelPhase,
  ZoneDefinition,
} from '@/core/Types';
import type { RectBounds } from '@/core/Geometry';
import { hasClearLine, hasClearShot, isInteractionBlocker } from '@/core/Geometry';
import { getAppServices } from '@/core/AppContext';
import { eventBus } from '@/core/EventBus';
import { WEAPONS } from '@/data/weapons';
import { CombatSystem } from '@/systems/CombatSystem';
import { InteractionSystem } from '@/systems/InteractionSystem';
import { CutsceneSystem } from '@/systems/CutsceneSystem';
import { CrowdSystem } from '@/systems/CrowdSystem';
import { TrafficSystem } from '@/systems/TrafficSystem';
import { NavigationGrid } from '@/systems/NavigationGrid';
import { Player } from '@/entities/Player';
import { Enemy } from '@/entities/Enemy';
import type { Turret } from '@/entities/Turret';
import { PartyAlly } from '@/entities/PartyAlly';
import {
  levelRegistry,
  type LevelController,
  type LevelHostContext,
  type PartySpawnConfig,
} from '@/levels/LevelRegistry';

export interface LevelSceneInitData {
  levelId: LevelId;
  fromSave?: boolean;
}

interface GlowEntry {
  sprite: Phaser.GameObjects.Image;
  baseAlpha: number;
  pulseSpeed: number;
  pulseAmount: number;
  flicker: boolean;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

/**
 * Generic, reusable Phaser 3 scene capable of loading and running any registered
 * LevelDefinition + LevelController across all three Acts of CYBERPUNK: Stagnation.
 */
export class LevelScene extends Phaser.Scene {
  private levelDef!: LevelDefinition;
  private controller!: LevelController;
  private currentZone!: ZoneDefinition;
  private phase: LevelPhase = 'explore';
  private fromSave = false;

  private combat!: CombatSystem;
  private interactions!: InteractionSystem;
  private cutscene!: CutsceneSystem;
  private crowd!: CrowdSystem;
  private traffic!: TrafficSystem;
  private player!: Player;
  private enemies: Enemy[] = [];
  private turret: Turret | null = null;
  private partyAllies = new Map<string, PartyAlly>();

  // Zone visual & physics containers
  private zoneObjects: Phaser.GameObjects.GameObject[] = [];
  private dynamicWallObjects: Phaser.GameObjects.GameObject[] = [];
  private dynamicPropObjects: Phaser.GameObjects.GameObject[] = [];
  private wallGroup!: Phaser.Physics.Arcade.StaticGroup;
  private playerWallCollider: Phaser.Physics.Arcade.Collider | null = null;
  private enemyWallColliders: Phaser.Physics.Arcade.Collider[] = [];
  private bulletBlockRects: RectBounds[] = [];
  private sightBlockRects: RectBounds[] = [];
  private interactBlockRects: RectBounds[] = [];
  private interactThroughGlassBlockRects: RectBounds[] = [];
  private solidWallRects: RectBounds[] = [];
  private navGrid: NavigationGrid | null = null;
  private glows: GlowEntry[] = [];

  // Screen-space overlays
  private rainDrops: RainDrop[] = [];
  private rainOverride: number | null = null;
  private rainGfx!: Phaser.GameObjects.Graphics;
  private reticleGfx!: Phaser.GameObjects.Graphics;
  private minimapGfx!: Phaser.GameObjects.Graphics;

  // Input & camera
  private keyMap!: Record<string, Phaser.Input.Keyboard.Key>;
  private pointerDown = false;
  private modalOpen = false;
  private transitioning = false;
  private cameraOverride: { x: number; y: number } | null = null;
  private camX = 450;
  private camY = 450;
  private timeSec = 0;
  private hudSyncAccum = 0;
  private unsubscribers: Array<() => void> = [];
  private handleWindowPointerUp = (): void => {
    this.pointerDown = false;
  };
  private handleWindowBlur = (): void => {
    this.pointerDown = false;
    this.player?.stop();
  };

  constructor() {
    super({ key: 'LevelScene' });
  }

  init(data: LevelSceneInitData): void {
    this.fromSave = Boolean(data?.fromSave);
    const levelId: LevelId = data?.levelId ?? 'act1_suites_la_rosiere';
    const reg = levelRegistry.get(levelId);
    if (!reg) {
      throw new Error(`Level "${levelId}" is not registered in LevelRegistry.`);
    }
    this.levelDef = reg.definition;
    this.phase = 'explore';
    this.modalOpen = false;
    this.transitioning = false;
    this.cameraOverride = null;
    this.rainOverride = null;
  }

  create(): void {
    const services = getAppServices();
    const reg = levelRegistry.get(this.levelDef.id)!;

    this.cameras.main.setBackgroundColor('#05060a');
    this.wallGroup = this.physics.add.staticGroup();
    this.combat = new CombatSystem(this, services.state, services.settingsManager);
    this.interactions = new InteractionSystem(this);
    this.cutscene = new CutsceneSystem();
    this.crowd = new CrowdSystem(this);
    this.traffic = new TrafficSystem(this);

    // Screen-space HUD/FX graphics
    this.rainGfx = this.add.graphics().setScrollFactor(0).setDepth(75);
    this.minimapGfx = this.add.graphics().setScrollFactor(0).setDepth(85);
    this.reticleGfx = this.add.graphics().setScrollFactor(0).setDepth(90);
    this.initRain();

    // Build LevelHostContext for controller
    const host: LevelHostContext = {
      scene: this,
      state: services.state,
      saveManager: services.saveManager,
      dialogue: services.dialogue,
      combat: this.combat,
      cutscene: this.cutscene,
      getPlayer: () => this.player,
      getZoneId: () => this.currentZone.id,
      getPhase: () => this.phase,
      setPhase: (p) => {
        this.phase = p;
        this.refreshHUD();
      },
      transitionZone: (zoneId, sx, sy, onArrived) => this.transitionZone(zoneId, sx, sy, onArrived),
      rebuildZoneWallsAndProps: () => this.rebuildZoneWallsAndProps(),
      spawnEnemy: (id, type, x, y) => this.spawnEnemy(id, type, x, y),
      clearEnemies: () => this.clearEnemies(),
      getEnemies: () => this.enemies,
      setTurret: (t) => {
        this.turret?.destroy();
        this.turret = t;
      },
      getTurret: () => this.turret,
      syncPartyAllies: (spawns) => this.syncPartyAllies(spawns),
      getPartyAllies: () => this.partyAllies,
      refreshHUD: () => this.refreshHUD(),
      setCameraOverride: (x, y) => {
        this.cameraOverride = { x, y };
      },
      clearCameraOverride: () => {
        this.cameraOverride = null;
      },
      setRainOverride: (intensity) => {
        this.rainOverride = intensity;
      },
      setCrowdDensity: (density) => {
        this.crowd.setDensity(density);
      },
      scatterCrowd: (originX, originY, radius) => {
        this.crowd.triggerScatter(originX, originY, radius);
      },
      setTrafficDensity: (density) => {
        this.traffic.setDensity(density);
      },
    };

    this.controller = reg.createController(host);

    // Create Pliskin at initial zone spawn
    const startZoneId =
      this.fromSave && this.levelDef.zones[services.state.getCurrentZoneId()]
        ? services.state.getCurrentZoneId()
        : this.levelDef.defaultZoneId;
    const startZone = this.levelDef.zones[startZoneId];
    this.player = new Player(
      this,
      services.state,
      startZone.defaultSpawn.x,
      startZone.defaultSpawn.y,
    );

    this.setupInput();
    this.subscribeEvents();
    this.loadZone(startZoneId, startZone.defaultSpawn.x, startZone.defaultSpawn.y);
    this.controller.onLevelStart(this.fromSave);

    eventBus.emit('hud:visible', { visible: true });
    this.refreshHUD();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
  }

  private setupInput(): void {
    const kb = this.input.keyboard;
    if (kb) {
      this.keyMap = {
        W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W, false),
        A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A, false),
        S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S, false),
        D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D, false),
        UP: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP, false),
        DOWN: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN, false),
        LEFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT, false),
        RIGHT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT, false),
      };

      kb.on('keydown', this.handleKeyDown, this);
    }

    this.input.mouse?.disableContextMenu();

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.isGameplayInputActive()) return;
      if (pointer.rightButtonDown()) {
        this.tryPlayerDash();
      } else if (pointer.leftButtonDown()) {
        this.pointerDown = true;
        this.tryPlayerFire();
      }
    });

    this.input.on('pointerup', () => {
      this.pointerDown = false;
    });

    window.addEventListener('pointerup', this.handleWindowPointerUp);
    window.addEventListener('blur', this.handleWindowBlur);
    this.scale.on('resize', this.initRain, this);
  }

  private subscribeEvents(): void {
    this.unsubscribers.push(
      eventBus.on('modal:open', () => {
        this.modalOpen = true;
        this.pointerDown = false;
        this.player?.stop();
      }),
      eventBus.on('modal:close', () => {
        this.modalOpen = false;
      }),
      eventBus.on('scene:restart-encounter', () => {
        this.modalOpen = false;
        this.player?.resetCombatCooldowns();
        this.controller.onRestartEncounter();
      }),
      eventBus.on('scene:keep-exploring', () => {
        this.modalOpen = false;
        this.refreshHUD();
      }),
      eventBus.on('scene:call-codec', () => {
        if (!this.modalOpen) this.controller.onCallCodec();
      }),
      eventBus.on('state:changed', () => {
        this.refreshHUD();
      }),
    );
  }

  private isGameplayInputActive(): boolean {
    const services = getAppServices();
    return (
      !this.modalOpen &&
      !this.transitioning &&
      !services.dialogue.isOpen() &&
      !this.cutscene.isActive() &&
      this.phase !== 'dead'
    );
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const services = getAppServices();
    const key = event.key.toLowerCase();

    // Dialogue & modal hotkeys are handled by UIManager, except cutscene skip & dead restart
    if (this.cutscene.isActive()) {
      if (key === ' ') {
        event.preventDefault();
        this.cutscene.skip();
      }
      return;
    }

    if (services.dialogue.isOpen() || this.modalOpen || this.phase === 'dead') {
      return;
    }

    if (this.transitioning) return;

    if (key === 'e') {
      this.interactions.triggerNearest();
    } else if (key === ' ' || key === 'shift') {
      event.preventDefault();
      this.tryPlayerDash();
    } else if (key === 'c') {
      this.controller.onCallCodec();
    } else if (key === 'r') {
      if (this.player.tryReload()) {
        this.combat.spawnFloatingText(this.player.x, this.player.y - 28, 'RELOADING...', '#ffb000');
        this.refreshHUD();
      }
    } else if (key === 'q') {
      const res = this.player.tryStim();
      if (res.ok) {
        this.combat.spawnFloatingText(this.player.x, this.player.y - 28, `+${res.healed} HP STIM`, '#33ff88');
        this.refreshHUD();
      } else if (res.cooldownSec && res.cooldownSec > 0) {
        this.combat.spawnFloatingText(
          this.player.x,
          this.player.y - 28,
          `STIM COOLDOWN (${res.cooldownSec.toFixed(1)}s)`,
          '#ffb000',
        );
      }
    } else if (key === '1') {
      const res = this.player.switchWeapon('pistol_9mm');
      this.combat.spawnFloatingText(this.player.x, this.player.y - 28, res.message, res.ok ? '#00f0ff' : '#ff2a4b');
      this.refreshHUD();
    } else if (key === '2') {
      const res = this.player.switchWeapon('combat_knife');
      this.combat.spawnFloatingText(this.player.x, this.player.y - 28, res.message, res.ok ? '#00f0ff' : '#ff2a4b');
      this.refreshHUD();
    } else if (key === '3') {
      const res = this.player.switchWeapon('ens_shotgun');
      this.combat.spawnFloatingText(this.player.x, this.player.y - 28, res.message, res.ok ? '#ffb000' : '#ff2a4b');
      this.refreshHUD();
    } else if (key === '4') {
      const res = this.player.switchWeapon('smg_tech_assault');
      this.combat.spawnFloatingText(this.player.x, this.player.y - 28, res.message, res.ok ? '#33ff88' : '#ff2a4b');
      this.refreshHUD();
    } else if (key === '5') {
      const res = this.player.switchWeapon('rifle_fn_ral');
      this.combat.spawnFloatingText(this.player.x, this.player.y - 28, res.message, res.ok ? '#38bdf8' : '#ff2a4b');
      this.refreshHUD();
    } else if (key === '6') {
      const res = this.player.switchWeapon('rail_carbine_m88');
      this.combat.spawnFloatingText(this.player.x, this.player.y - 28, res.message, res.ok ? '#00f0ff' : '#ff2a4b');
      this.refreshHUD();
    }
  }

  private getMoveVector(): { x: number; y: number } {
    let mx = 0;
    let my = 0;
    if (this.keyMap.W.isDown || this.keyMap.UP.isDown) my -= 1;
    if (this.keyMap.S.isDown || this.keyMap.DOWN.isDown) my += 1;
    if (this.keyMap.A.isDown || this.keyMap.LEFT.isDown) mx -= 1;
    if (this.keyMap.D.isDown || this.keyMap.RIGHT.isDown) mx += 1;
    return { x: mx, y: my };
  }

  private tryPlayerDash(): void {
    const move = this.getMoveVector();
    if (this.player.tryDash(move.x, move.y)) {
      this.combat.spawnSparks(this.player.x, this.player.y, 0x00f0ff, 6, 110);
    }
  }

  private tryPlayerFire(): void {
    if (this.controller.onPlayerFire?.(this.currentZone.id)) {
      this.pointerDown = false;
      return;
    }
    const fired = this.combat.tryPlayerAttack(
      this.player,
      this.enemies,
      this.turret,
      (enemy) => this.handleEnemyKilled(enemy),
      () => this.controller.onTurretDestroyed(),
    );
    if (fired) {
      this.refreshHUD();
    }
  }

  private handleEnemyKilled(enemy: Enemy): void {
    this.enemies = this.enemies.filter((e) => e.alive);
    this.controller.onEnemyKilled(enemy);
    this.refreshHUD();
  }

  // =========================================================================
  // ZONE LOADING & DYNAMIC REBUILDING
  // =========================================================================

  private transitionZone(
    zoneId: string,
    spawnX: number,
    spawnY: number,
    onArrived?: () => void,
  ): void {
    if (this.transitioning) return;
    this.transitioning = true;
    this.pointerDown = false;
    this.player.stop();

    this.cameras.main.fadeOut(180, 4, 6, 10);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.loadZone(zoneId, spawnX, spawnY);
      this.cameras.main.fadeIn(220, 4, 6, 10);
      this.transitioning = false;
      onArrived?.();
    });
  }

  private loadZone(zoneId: string, spawnX: number, spawnY: number): void {
    const zone = this.levelDef.zones[zoneId];
    if (!zone) throw new Error(`Unknown zone "${zoneId}" in level "${this.levelDef.id}".`);

    // Clear previous zone visuals & transient combat items
    for (const obj of this.zoneObjects) obj.destroy();
    this.zoneObjects = [];
    this.glows = [];
    this.clearEnemies();
    this.turret?.destroy();
    this.turret = null;
    this.combat.clearAll();
    this.traffic.loadZone(zone.traffic);
    this.crowd.loadZone(zone.crowd);

    this.currentZone = zone;
    this.rainOverride = null;
    this.physics.world.setBounds(0, 0, zone.width, zone.height);

    // Render floor regions
    for (const fl of zone.floors) {
      const ts = this.add
        .tileSprite(fl.x + fl.w / 2, fl.y + fl.h / 2, fl.w, fl.h, fl.textureKey)
        .setDepth(5);
      if (fl.tint !== undefined) ts.setTint(fl.tint);
      if (fl.alpha !== undefined) ts.setAlpha(fl.alpha);
      this.zoneObjects.push(ts);
    }

    // Neon signs
    for (const sign of zone.signs) {
      const txt = this.add
        .text(sign.x, sign.y, sign.text, {
          fontFamily: 'Courier New, monospace',
          fontSize: `${sign.fontSize ?? 12}px`,
          fontStyle: 'bold',
          color: sign.color,
          align: 'center',
          stroke: '#04060a',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setDepth(26);
      if (sign.rotation) txt.setRotation(sign.rotation);
      this.zoneObjects.push(txt);
    }

    // Additive lights
    for (const l of zone.lights) {
      const img = this.add
        .image(l.x, l.y, 'fx_glow')
        .setDisplaySize(l.radius * 2, l.radius * 2)
        .setTint(l.color)
        .setAlpha(l.alpha)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(46);
      this.zoneObjects.push(img);
      this.glows.push({
        sprite: img,
        baseAlpha: l.alpha,
        pulseSpeed: l.pulseSpeed ?? 0,
        pulseAmount: l.pulseAmount ?? 0,
        flicker: Boolean(l.flicker),
      });
    }

    // Position player & snap camera
    this.player.setPosition(spawnX, spawnY);
    this.camX = spawnX;
    this.camY = spawnY;
    this.cameras.main.centerOn(this.camX, this.camY);

    // Audio atmosphere for zone
    eventBus.emit('audio:rain', { level: zone.rainAudioLevel });
    if (this.phase !== 'combat') {
      eventBus.emit('audio:mode', { mode: zone.musicMode });
    }

    this.rebuildZoneWallsAndProps();
    this.controller.onZoneEntered(zoneId);
  }

  private rebuildZoneWallsAndProps(): void {
    const services = getAppServices();

    // Clear old wall colliders & graphics
    if (this.playerWallCollider) {
      this.playerWallCollider.destroy();
      this.playerWallCollider = null;
    }
    for (const c of this.enemyWallColliders) c.destroy();
    this.enemyWallColliders = [];
    this.wallGroup.clear(true, true);

    for (const obj of this.dynamicWallObjects) obj.destroy();
    this.dynamicWallObjects = [];
    for (const obj of this.dynamicPropObjects) obj.destroy();
    this.dynamicPropObjects = [];

    this.bulletBlockRects = [];
    this.sightBlockRects = [];
    this.interactBlockRects = [];
    this.interactThroughGlassBlockRects = [];
    this.solidWallRects = [];

    const gfx = this.add.graphics().setDepth(16);
    this.dynamicWallObjects.push(gfx);

    for (const w of this.currentZone.walls) {
      // Skip open doors whose flag is set
      if (w.doorFlag && services.state.getFlag(w.doorFlag)) {
        // Draw subtle open threshold frame
        gfx.lineStyle(1, 0x00f0ff, 0.28);
        gfx.strokeRect(w.x, w.y, w.w, w.h);
        continue;
      }

      const rect = this.add.rectangle(w.x + w.w / 2, w.y + w.h / 2, w.w, w.h, 0x000000, 0);
      this.physics.add.existing(rect, true);
      this.wallGroup.add(rect);

      const bounds: RectBounds = { x: w.x, y: w.y, w: w.w, h: w.h };
      this.solidWallRects.push(bounds);
      if (w.blocksBullets !== false) {
        this.bulletBlockRects.push(bounds);
      }
      if (w.blocksSight !== false) {
        this.sightBlockRects.push(bounds);
      }
      if (isInteractionBlocker(w.kind, false)) {
        this.interactBlockRects.push(bounds);
      }
      if (isInteractionBlocker(w.kind, true)) {
        this.interactThroughGlassBlockRects.push(bounds);
      }

      // Stylized rendering per WallKind
      if (w.kind === 'door') {
        gfx.fillStyle(0x00d8ff, 0.32);
        gfx.fillRect(w.x, w.y, w.w, w.h);
        gfx.lineStyle(2, 0x00f0ff, 0.95);
        gfx.strokeRect(w.x, w.y, w.w, w.h);
      } else if (w.kind === 'glass') {
        gfx.fillStyle(0x38bdf8, 0.22);
        gfx.fillRect(w.x, w.y, w.w, w.h);
        gfx.lineStyle(1.5, 0x7dd3fc, 0.85);
        gfx.strokeRect(w.x, w.y, w.w, w.h);
      } else if (w.kind === 'railing') {
        gfx.fillStyle(0x475569, 0.85);
        gfx.fillRect(w.x, w.y, w.w, w.h);
        gfx.lineStyle(1, 0x94a3b8, 0.9);
        gfx.strokeRect(w.x, w.y, w.w, w.h);
      } else if (w.kind === 'cover' || w.kind === 'counter') {
        gfx.fillStyle(0x1f2736, 0.98);
        gfx.fillRect(w.x, w.y, w.w, w.h);
        gfx.lineStyle(1.5, 0x4b5c7a, 0.95);
        gfx.strokeRect(w.x, w.y, w.w, w.h);
      } else {
        gfx.fillStyle(0x202736, 1);
        gfx.fillRect(w.x, w.y, w.w, w.h);
        gfx.lineStyle(1.5, 0x3a4863, 1);
        gfx.strokeRect(w.x, w.y, w.w, w.h);
      }
    }

    // Rebuild A* NavigationGrid for current zone walls & open/closed door state
    this.navGrid = new NavigationGrid(
      this.currentZone.width,
      this.currentZone.height,
      this.solidWallRects,
    );

    // Re-bind physics colliders & invalidate cached enemy paths so newly opened doors route immediately
    this.playerWallCollider = this.physics.add.collider(this.player.sprite, this.wallGroup);
    for (const e of this.enemies) {
      if (e.alive) {
        e.invalidatePath();
        this.enemyWallColliders.push(this.physics.add.collider(e.sprite, this.wallGroup));
      }
    }

    // Render conditional props
    for (const p of this.currentZone.props) {
      if (p.showWhenFlag && !services.state.getFlag(p.showWhenFlag)) continue;
      if (p.hideWhenFlag && services.state.getFlag(p.hideWhenFlag)) continue;

      const img = this.add
        .image(p.x, p.y, p.textureKey)
        .setDepth(p.depth ?? 20)
        .setRotation(p.rotation ?? 0)
        .setScale(p.scale ?? 1);
      this.dynamicPropObjects.push(img);

      if (p.label) {
        const lbl = this.add
          .text(p.x, p.y - 26, p.label, {
            fontFamily: 'Courier New, monospace',
            fontSize: '9px',
            fontStyle: 'bold',
            color: p.labelColor ?? '#00f0ff',
            backgroundColor: 'rgba(6, 9, 14, 0.72)',
            padding: { x: 4, y: 1 },
          })
          .setOrigin(0.5)
          .setDepth(38);
        this.dynamicPropObjects.push(lbl);
      }
    }
  }

  private spawnEnemy(id: string, type: EnemyType, x: number, y: number): Enemy {
    const enemy = new Enemy(this, id, type, x, y);
    this.enemies.push(enemy);
    this.enemyWallColliders.push(this.physics.add.collider(enemy.sprite, this.wallGroup));
    return enemy;
  }

  private clearEnemies(): void {
    for (const c of this.enemyWallColliders) c.destroy();
    this.enemyWallColliders = [];
    for (const e of this.enemies) e.destroy();
    this.enemies = [];
  }

  private syncPartyAllies(spawns: PartySpawnConfig[]): void {
    const wanted = new Set(spawns.map((s) => s.id));
    for (const [id, ally] of this.partyAllies.entries()) {
      if (!wanted.has(id)) {
        ally.destroy();
        this.partyAllies.delete(id);
      }
    }

    for (const cfg of spawns) {
      let ally = this.partyAllies.get(cfg.id);
      if (
        ally &&
        cfg.customProfile &&
        (ally.profile.name !== cfg.customProfile.name ||
          ally.profile.textureKey !== cfg.customProfile.textureKey)
      ) {
        ally.destroy();
        this.partyAllies.delete(cfg.id);
        ally = undefined;
      }
      if (!ally) {
        ally = new PartyAlly(this, cfg.id, cfg.x, cfg.y, cfg.angle ?? 0, cfg.customProfile);
        this.partyAllies.set(cfg.id, ally);
      } else {
        ally.setPosition(cfg.x, cfg.y);
        if (cfg.angle !== undefined) ally.setRotation(cfg.angle);
      }
      ally.setKO(Boolean(cfg.ko));
    }
  }

  private stopEnemies(): void {
    for (const enemy of this.enemies) {
      if (enemy.alive) enemy.stop();
    }
  }

  // =========================================================================
  // MAIN 60 FPS UPDATE LOOP
  // =========================================================================

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    const services = getAppServices();
    this.timeSec += dt;

    this.updateLightsAndRain(dt);
    this.traffic.update(dt, this.player.x, this.player.y);
    this.crowd.update(dt, this.player.x, this.player.y);
    this.updateReticle();
    this.drawMinimap(services.settingsManager.get().showMinimap);

    if (services.dialogue.isOpen() || this.cutscene.isActive()) {
      this.pointerDown = false;
    }

    if (this.transitioning || this.modalOpen || services.dialogue.isOpen() || this.phase === 'dead') {
      this.player.stop();
      this.stopEnemies();
      if (services.dialogue.isOpen() && this.cameraOverride) {
        this.updateCamera(dt, this.player.x, this.player.y);
      }
      return;
    }

    services.state.addPlayTime(dt);

    if (this.cutscene.isActive()) {
      this.player.stop();
      this.stopEnemies();
      this.cutscene.update(dt);
      if (!this.cameras?.main || !this.scene?.isActive()) return;
      this.updateCamera(dt, this.player.x, this.player.y);
      return;
    }

    if (this.combat.hitstopTimer > 0) {
      this.player.stop();
      this.stopEnemies();
      this.combat.hitstopTimer = Math.max(0, this.combat.hitstopTimer - dt);
      return;
    }

    // Player update
    const pointer = this.input.activePointer;
    const worldPtr = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const move = this.getMoveVector();
    this.player.update(dt, move.x, move.y, worldPtr.x, worldPtr.y);

    if (this.pointerDown) {
      this.tryPlayerFire();
    }

    // Controller per-frame hooks (triggers, etc.)
    this.controller.onUpdate(dt, this.currentZone.id);
    if (!this.cameras?.main || !this.scene?.isActive()) return;

    // Turret AI (bullet-aware clear-shot check so turrets respect waist-high cover)
    if (this.turret && this.turret.alive) {
      const clearShot = hasClearShot(
        this.turret.x,
        this.turret.y,
        this.player.x,
        this.player.y,
        14,
        4,
        this.bulletBlockRects,
      );
      this.turret.update(
        dt,
        this.player.x,
        this.player.y,
        clearShot,
        () => {
          this.combat.spawnFloatingText(this.turret!.x, this.turret!.y - 24, '*CLICK* TURRET ACTIVE!', '#ff2a4b');
        },
        (x, y, angle) => this.combat.fireTurretLaser(x, y, angle),
      );
    }

    // Enemies Tactical AI (A* pathfinding + bullet-aware clear-shot validation + squad separation)
    const livingAllies = this.enemies
      .filter((e) => e.alive)
      .map((e) => ({ id: e.id, x: e.x, y: e.y }));

    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const hasSight = hasClearLine(
        enemy.x,
        enemy.y,
        this.player.x,
        this.player.y,
        this.sightBlockRects,
      );
      const clearShot = hasClearShot(
        enemy.x,
        enemy.y,
        this.player.x,
        this.player.y,
        14,
        enemy.spec.projectileRadius,
        this.bulletBlockRects,
      );
      enemy.update(
        dt,
        {
          targetX: this.player.x,
          targetY: this.player.y,
          hasSight,
          hasClearShot: clearShot,
          navGrid: this.navGrid,
          solidWalls: this.solidWallRects,
          bulletBlockRects: this.bulletBlockRects,
          allies: livingAllies,
        },
        (payload) => {
          this.combat.fireEnemyAttack(payload);
        },
      );
    }

    // Persistent party allies light suppressive support (respects waist-high cover & glass)
    if (this.phase === 'combat' && this.enemies.length > 0) {
      for (const ally of this.partyAllies.values()) {
        let nearestEnemy: Enemy | null = null;
        let nearestDist = Infinity;
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const d = Phaser.Math.Distance.Between(ally.x, ally.y, e.x, e.y);
          if (d < nearestDist) {
            nearestDist = d;
            nearestEnemy = e;
          }
        }
        if (nearestEnemy) {
          const clearShot = hasClearShot(
            ally.x,
            ally.y,
            nearestEnemy.x,
            nearestEnemy.y,
            14,
            3,
            this.bulletBlockRects,
          );
          ally.updateCombatSupport(dt, nearestEnemy, clearShot, (x, y, angle, color, dmg) => {
            this.combat.fireAllySupportShot(x, y, angle, color, dmg);
          });
        }
      }
    }

    // Combat projectiles, hits & pickups
    this.combat.update(
      dt,
      this.player,
      this.enemies,
      this.turret,
      this.bulletBlockRects,
      (appliedDamage) => this.handlePlayerDamaged(appliedDamage),
      (enemy) => this.handleEnemyKilled(enemy),
      () => this.controller.onTurretDestroyed(),
      (pickupType) => this.handlePickup(pickupType),
    );

    // Interactables prompt
    const interactables = this.controller.getInteractables(this.currentZone.id);
    const activeInteractables =
      this.phase === 'combat'
        ? interactables.filter((item) => Boolean(item.allowInCombat))
        : interactables;
    this.interactions.update(
      this.player.x,
      this.player.y,
      activeInteractables,
      (x1, y1, x2, y2, throughGlass) =>
        hasClearLine(
          x1,
          y1,
          x2,
          y2,
          throughGlass ? this.interactThroughGlassBlockRects : this.interactBlockRects,
        ),
      this.phase !== 'cutscene',
      this.timeSec,
    );

    // Camera follow with subtle cursor look-ahead
    this.updateCamera(dt, worldPtr.x, worldPtr.y);

    // Periodic HUD refresh (for reload countdown / dash bar)
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.refreshHUD();
    }
  }

  private handlePlayerDamaged(appliedDamage = 0): void {
    const services = getAppServices();
    if (appliedDamage >= 25 && services.state.getPlayer().hp > 0) {
      this.cameras.main.flash(110, 190, 16, 42, false);
    }
    this.refreshHUD();
    if (services.state.getPlayer().hp <= 0 && this.phase !== 'dead') {
      this.phase = 'dead';
      this.player.stop();
      this.pointerDown = false;
      this.combat.shake(0.017, 230);
      this.combat.spawnDecal(this.player.x, this.player.y, 'fx_blood');
      this.combat.spawnSparks(this.player.x, this.player.y, 0xff2a4b, 22, 230);
      eventBus.emit('audio:sfx', { name: 'hurt_heavy' });
      this.cameras.main.flash(240, 220, 18, 48, false);
      this.refreshHUD();
      this.time.delayedCall(240, () => {
        if (this.phase === 'dead' && this.scene?.isActive()) {
          eventBus.emit('modal:open', { id: 'death' });
        }
      });
    }
  }

  private handlePickup(type: 'ens_shotgun' | 'stim'): void {
    const services = getAppServices();
    eventBus.emit('audio:sfx', { name: 'pickup' });
    if (type === 'ens_shotgun') {
      services.state.unlockWeapon('ens_shotgun', 6);
      services.state.getPlayer().weapon = 'ens_shotgun';
      this.player.syncWeaponTexture();
      this.combat.spawnFloatingText(
        this.player.x,
        this.player.y - 30,
        'LOOTED: ENS SHOTGUN [3] (+6)',
        '#ffb000',
      );
    } else {
      services.state.addStims(1);
      this.combat.spawnFloatingText(this.player.x, this.player.y - 30, '+1 STIM-INJECTOR', '#33ff88');
    }
    this.refreshHUD();
  }

  private updateCamera(dt: number, aimWorldX: number, aimWorldY: number): void {
    if (!this.cameras?.main) return;
    const targetX = this.cameraOverride
      ? this.cameraOverride.x
      : this.player.x + Phaser.Math.Clamp((aimWorldX - this.player.x) * 0.14, -95, 95);
    const targetY = this.cameraOverride
      ? this.cameraOverride.y
      : this.player.y + Phaser.Math.Clamp((aimWorldY - this.player.y) * 0.14, -75, 75);

    const lerp = Math.min(1, dt * 8.5);
    this.camX += (targetX - this.camX) * lerp;
    this.camY += (targetY - this.camY) * lerp;
    this.cameras.main.centerOn(Math.round(this.camX), Math.round(this.camY));
  }

  private initRain(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.rainDrops = [];
    for (let i = 0; i < 220; i++) {
      this.rainDrops.push({
        x: Math.random() * (w + 140),
        y: Math.random() * h,
        len: 12 + Math.random() * 14,
        speed: 520 + Math.random() * 240,
      });
    }
  }

  private updateLightsAndRain(dt: number): void {
    for (const g of this.glows) {
      if (g.flicker) {
        const on = Math.sin(this.timeSec * 19) > -0.82;
        g.sprite.setAlpha(on ? g.baseAlpha : g.baseAlpha * 0.25);
      } else if (g.pulseSpeed > 0) {
        g.sprite.setAlpha(
          g.baseAlpha + Math.sin(this.timeSec * g.pulseSpeed) * g.pulseAmount,
        );
      }
    }

    this.rainGfx.clear();
    const intensity = this.rainOverride ?? (this.currentZone?.rainIntensity ?? 0);
    if (intensity <= 0) return;

    const w = this.scale.width;
    const h = this.scale.height;
    const count = Math.min(this.rainDrops.length, Math.floor(110 * Math.max(0, intensity)));
    this.rainGfx.lineStyle(1, 0xa8d8ff, intensity >= 1 ? 0.22 : 0.13);

    for (let i = 0; i < count; i++) {
      const r = this.rainDrops[i];
      r.y += r.speed * dt;
      r.x -= r.speed * 0.16 * dt;
      if (r.y > h) {
        r.y = -20;
        r.x = Math.random() * (w + 140);
      }
      this.rainGfx.beginPath();
      this.rainGfx.moveTo(r.x, r.y);
      this.rainGfx.lineTo(r.x - 2.5, r.y + r.len);
      this.rainGfx.strokePath();
    }
  }

  private updateReticle(): void {
    this.reticleGfx.clear();
    const active = this.isGameplayInputActive();
    this.game.canvas.style.cursor = active ? 'none' : 'default';
    if (!active) return;

    const ptr = this.input.activePointer;
    const rx = ptr.x;
    const ry = ptr.y;
    const col = this.phase === 'combat' ? 0xff2a4b : 0x00f0ff;

    this.reticleGfx.lineStyle(1.5, col, 0.92);
    this.reticleGfx.strokeCircle(rx, ry, 9);
    this.reticleGfx.beginPath();
    this.reticleGfx.moveTo(rx - 15, ry);
    this.reticleGfx.lineTo(rx - 6, ry);
    this.reticleGfx.moveTo(rx + 6, ry);
    this.reticleGfx.lineTo(rx + 15, ry);
    this.reticleGfx.moveTo(rx, ry - 15);
    this.reticleGfx.lineTo(rx, ry - 6);
    this.reticleGfx.moveTo(rx, ry + 6);
    this.reticleGfx.lineTo(rx, ry + 15);
    this.reticleGfx.strokePath();

    // Small reload progress arc around reticle
    if (this.player.reloadCd > 0) {
      const spec = WEAPONS[getAppServices().state.getPlayer().weapon];
      const prog = 1 - this.player.reloadCd / Math.max(0.01, spec.reloadSec);
      this.reticleGfx.lineStyle(2, 0xffb000, 0.95);
      this.reticleGfx.beginPath();
      this.reticleGfx.arc(rx, ry, 14, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
      this.reticleGfx.strokePath();
    }
  }

  private drawMinimap(enabled: boolean): void {
    this.minimapGfx.clear();
    const services = getAppServices();
    if (!enabled || !this.currentZone || this.cutscene.isActive() || services.dialogue.isOpen()) {
      return;
    }

    const mapW = Math.min(164, Math.max(112, Math.round(this.scale.width * 0.145)));
    const mapH = Math.round((this.currentZone.height / this.currentZone.width) * mapW);
    const ox = 14;
    const oy = Math.max(14, this.scale.height - mapH - 16);
    const sx = mapW / this.currentZone.width;
    const sy = mapH / this.currentZone.height;

    this.minimapGfx.fillStyle(0x05080f, 0.84);
    this.minimapGfx.fillRoundedRect(ox - 4, oy - 4, mapW + 8, mapH + 8, 5);
    this.minimapGfx.lineStyle(1, 0x00f0ff, 0.4);
    this.minimapGfx.strokeRoundedRect(ox - 4, oy - 4, mapW + 8, mapH + 8, 5);

    // Walls
    this.minimapGfx.fillStyle(0x3a4a66, 0.85);
    for (const r of this.solidWallRects) {
      this.minimapGfx.fillRect(ox + r.x * sx, oy + r.y * sy, Math.max(1.5, r.w * sx), Math.max(1.5, r.h * sy));
    }

    // Party allies
    for (const ally of this.partyAllies.values()) {
      this.minimapGfx.fillStyle(ally.profile.accentHex, 0.9);
      this.minimapGfx.fillCircle(ox + ally.x * sx, oy + ally.y * sy, 2.5);
    }

    // Active enemies
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      this.minimapGfx.fillStyle(enemy.spec.accentHex, 1);
      this.minimapGfx.fillCircle(ox + enemy.x * sx, oy + enemy.y * sy, 3);
    }

    // Turret blip
    if (this.turret && this.turret.alive) {
      this.minimapGfx.fillStyle(0xff2a4b, 0.95);
      this.minimapGfx.fillCircle(ox + this.turret.x * sx, oy + this.turret.y * sy, 2.8);
    }

    // Pliskin
    this.minimapGfx.fillStyle(0x00f0ff, 1);
    this.minimapGfx.fillCircle(ox + this.player.x * sx, oy + this.player.y * sy, 3.2);
  }

  private refreshHUD(): void {
    const services = getAppServices();
    const p = services.state.getPlayer();
    const spec = WEAPONS[p.weapon];
    const ammoLabel =
      spec.kind === 'melee'
        ? 'MELEE'
        : this.player.reloadCd > 0
          ? 'RELOADING...'
          : spec.id === 'ens_shotgun'
            ? `${p.ammo.ens_shotgun ?? 0} SHELLS`
            : `${p.ammo[p.weapon] ?? 0} / ${spec.magSize}`;

    const snapshot: HUDSnapshot = {
      hp: p.hp,
      maxHp: p.maxHp,
      weaponId: p.weapon,
      weaponLabel: `[${spec.slot}] ${spec.name}`,
      ammoLabel,
      reloading: this.player.reloadCd > 0,
      dashReadyRatio: this.player.getDashReadyRatio(),
      stims: p.stims,
      stimCooldownSec: this.player.stimCd,
      eurocredits: p.eurocredits,
      zoneLabel: this.currentZone?.hudLabel ?? '',
      evidenceFound: services.state.getEvidenceCount(this.levelDef.id),
      evidenceTotal: services.state.getTotalEvidenceForLevel(this.levelDef.id),
      objective: this.controller.getObjectiveText(),
      phase: this.phase,
      bossBar: this.controller.getBossBarSnapshot?.() ?? null,
    };
    eventBus.emit('hud:update', snapshot);
  }

  private cleanup(): void {
    this.game.canvas.style.cursor = 'default';
    this.cutscene?.cancel();
    for (const unsub of this.unsubscribers) unsub();
    this.unsubscribers = [];
    this.input.keyboard?.off('keydown', this.handleKeyDown, this);
    window.removeEventListener('pointerup', this.handleWindowPointerUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.scale.off('resize', this.initRain, this);
    this.clearEnemies();
    this.turret?.destroy();
    for (const ally of this.partyAllies.values()) ally.destroy();
    this.partyAllies.clear();
    this.interactions?.destroy();
    this.combat?.clearAll();
    this.player?.destroy();
    eventBus.emit('hud:visible', { visible: false });
  }
}
