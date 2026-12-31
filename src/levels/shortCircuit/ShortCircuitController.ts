import Phaser from 'phaser';
import type { InteractableRuntime, VictorySummaryData } from '@/core/Types';
import type {
  LevelController,
  LevelHostContext,
  PartySpawnConfig,
} from '@/levels/LevelRegistry';
import type { Enemy } from '@/entities/Enemy';
import { eventBus } from '@/core/EventBus';
import {
  buildLivewireDialogue,
  buildNetrunnerKestrelDialogue,
  buildNetrunnerNullDialogue,
  buildNetrunnerVexDialogue,
  buildPrincessSuvAmbushDialogue,
  buildShortCircuitElevatorHintDialogue,
  buildShortCircuitExitToStreetDialogue,
  buildShortCircuitIntroDialogue,
  type ShortCircuitCallbacks,
} from '@/data/dialogues/shortCircuitDialogues';
import {
  canLeaveShortCircuit,
  describePrincessPickupTone,
  getShortCircuitObjectiveText,
  getTalkedNetrunnerCount,
  hasTalkedToNetrunner,
  type NetrunnerId,
} from './shortCircuitRules';
import { SHORT_CIRCUIT_LEVEL_DEFINITION } from './shortCircuitMapData';

interface SkylineAV {
  x: number;
  y: number;
  speed: number;
  color: number;
  dir: 1 | -1;
}

export class ShortCircuitController implements LevelController {
  private host: LevelHostContext;
  private callbacks: ShortCircuitCallbacks;

  private animTime = 0;
  private fxGfx: Phaser.GameObjects.Graphics | null = null;
  private transientObjects: Phaser.GameObjects.GameObject[] = [];
  private skylineAvs: SkylineAV[] = [];
  private tickHandler: ((_time: number, deltaMs: number) => void) | null = null;
  private ambushTriggered = false;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.callbacks = {
      onLivewireTalked: () => this.handleLivewireTalked(),
      onNetrunnerTalked: (id) => this.handleNetrunnerTalked(id),
      onAmbushResolved: (tone) => this.handleAmbushResolved(tone),
    };

    const colors = [0x00f0ff, 0xf43f8e, 0xfbbf24, 0xc084fc];
    for (let i = 0; i < 10; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      this.skylineAvs.push({
        x: (i * 150) % 1280,
        y: 20 + ((i * 19) % 72),
        speed: 45 + ((i * 17) % 55),
        color: colors[i % colors.length],
        dir,
      });
    }

    this.host.scene.events?.once?.(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupVisuals();
    });
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation(
      'act2_short_circuit',
      SHORT_CIRCUIT_LEVEL_DEFINITION.defaultZoneId,
    );
    state.setFlag('notreDame.mitchLost', true);
    state.setFlag('ep8.completed', true);
    state.setFlag('ep9.completed', true);
    state.setFlag('act2.done.dex_robot', true);
    state.setFlag('act2.done.interview_joytoys', true);
    state.setFlag('act2.dexTextSent', true);

    if (state.getFlag('act2.done.short_circuit')) {
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      this.host.refreshHUD();
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
      return;
    }

    if (!fromSave && !state.getFlag('ep11.introDone') && !dialogue.isOpen()) {
      state.setFlag('ep11.introDone', true);
      state.addEvidence('ep11_netrunner_culture');
      state.snapshotCheckpoint();
      this.host.saveManager.save(state.serialize());
      dialogue.enqueue(buildShortCircuitIntroDialogue());
    }
  }

  onZoneEntered(zoneId: string): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation('act2_short_circuit', zoneId);
    this.host.setTurret(null);
    this.host.clearEnemies();
    this.cleanupVisuals();

    if (zoneId === 'short_circuit_bar') {
      this.host.clearCameraOverride();
      this.createRooftopSkylineFx();
      this.spawnBarCast();
      this.host.syncPartyAllies(this.getPartySpawns(zoneId));
      this.host.setPhase(state.getFlag('act2.done.short_circuit') ? 'victory' : 'explore');
    } else if (zoneId === 'argus_street_exit') {
      this.createStreetAmbushFx();
      this.spawnStreetAmbushCast();
      this.host.syncPartyAllies(this.getPartySpawns(zoneId));
      this.host.setCameraOverride(430, 310);
      this.host.setPhase('explore');

      if (!this.ambushTriggered && !state.getFlag('act2.done.short_circuit')) {
        this.ambushTriggered = true;
        this.host.scatterCrowd?.(560, 310, 460);
        this.host.scene.time.delayedCall(420, () => {
          if (!dialogue.isOpen() && !state.getFlag('act2.done.short_circuit')) {
            dialogue.enqueue(buildPrincessSuvAmbushDialogue(this.callbacks));
          }
        });
      }
    }

    this.host.refreshHUD();
  }

  getPartySpawns(zoneId: string): PartySpawnConfig[] {
    if (zoneId === 'argus_street_exit') {
      return [
        { id: 'marcus', x: 162, y: 262, angle: 0 },
        { id: 'houston', x: 160, y: 356, angle: 0 },
        { id: 'skye', x: 120, y: 310, angle: 0 },
      ];
    }
    return [
      { id: 'marcus', x: 256, y: 316, angle: 0 },
      { id: 'houston', x: 254, y: 404, angle: 0 },
      { id: 'skye', x: 138, y: 360, angle: 0 },
    ];
  }

  private spawnBarCast(): void {
    this.placeNpc('npc_livewire', 780, 178, Math.PI / 2, 'LIVEWIRE', '#fbbf24');
    this.placeNpc('npc_netrunner_vex', 268, 540, 0, 'VEX', '#2dd4bf');
    this.placeNpc('npc_netrunner_kestrel', 915, 560, -Math.PI / 2, 'KESTREL', '#c084fc');
    this.placeNpc('npc_netrunner_null', 575, 560, -Math.PI / 2, 'NULL', '#38bdf8');
  }

  private spawnStreetAmbushCast(): void {
    this.placeNpc('char_princess_soldier', 536, 250, Math.PI, 'PRINCESS ENFORCER', '#f43f8e');
    this.placeNpc('char_princess_soldier', 508, 310, Math.PI, undefined, '#f43f8e');
    this.placeNpc('char_princess_soldier', 536, 370, Math.PI, undefined, '#f43f8e');
  }

  private placeNpc(
    textureKey: string,
    x: number,
    y: number,
    rotation: number,
    label?: string,
    labelColor = '#00f0ff',
  ): void {
    const sprite = this.host.scene.add.sprite(x, y, textureKey).setDepth(21);
    sprite.setRotation(rotation);
    this.transientObjects.push(sprite);

    if (label) {
      const txt = this.host.scene.add
        .text(x, y - 28, label, {
          fontFamily: '"Share Tech Mono", monospace',
          fontSize: '10px',
          color: labelColor,
          backgroundColor: 'rgba(6, 9, 18, 0.78)',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(28);
      this.transientObjects.push(txt);
    }
  }

  private createRooftopSkylineFx(): void {
    const gfx = this.host.scene.add.graphics().setDepth(12);
    this.fxGfx = gfx;
    const draw = () => {
      gfx.clear();
      // Deep glowing night skyline behind the panoramic glass
      gfx.fillStyle(0x060916, 1);
      gfx.fillRect(0, 0, 1280, 114);

      // Silhouette megatowers with cyan/magenta edge windows
      const towers = [
        { x: 30, w: 72, h: 78, c: 0x00f0ff },
        { x: 140, w: 94, h: 96, c: 0xc084fc },
        { x: 270, w: 68, h: 66, c: 0xf43f8e },
        { x: 380, w: 120, h: 102, c: 0x38bdf8 },
        { x: 540, w: 80, h: 84, c: 0x2dd4bf },
        { x: 660, w: 112, h: 98, c: 0x00f0ff },
        { x: 820, w: 76, h: 72, c: 0xfbbf24 },
        { x: 940, w: 118, h: 94, c: 0xd946ef },
        { x: 1100, w: 90, h: 82, c: 0x38bdf8 },
      ];
      for (const t of towers) {
        gfx.fillStyle(0x0d152a, 1);
        gfx.fillRect(t.x, 112 - t.h, t.w, t.h);
        gfx.lineStyle(1, t.c, 0.35);
        gfx.strokeRect(t.x, 112 - t.h, t.w, t.h);
        gfx.fillStyle(t.c, 0.25);
        gfx.fillRect(t.x + 8, 112 - t.h + 10, t.w - 16, 3);
      }

      // Moving AV traffic lights across Medical Center skyline
      for (const av of this.skylineAvs) {
        gfx.fillStyle(av.color, 0.9);
        gfx.fillRect(av.x, av.y, 12, 2.5);
        gfx.fillStyle(av.color, 0.28);
        gfx.fillRect(av.dir > 0 ? av.x - 16 : av.x + 12, av.y + 0.5, 16, 1.5);
      }
    };
    draw();

    this.tickHandler = (_t, deltaMs) => {
      const dt = Math.min(0.05, deltaMs / 1000);
      this.animTime += dt;
      for (const av of this.skylineAvs) {
        av.x += av.dir * av.speed * dt;
        if (av.dir > 0 && av.x > 1320) av.x = -40;
        if (av.dir < 0 && av.x < -40) av.x = 1320;
      }
      draw();
    };
    this.host.scene.events?.on?.(Phaser.Scenes.Events.UPDATE, this.tickHandler);
  }

  private createStreetAmbushFx(): void {
    const gfx = this.host.scene.add.graphics().setDepth(14);
    this.fxGfx = gfx;
    const draw = () => {
      gfx.clear();
      // Twin SUV headlight cones piercing the rain toward the crew
      const flicker = 0.22 + Math.sin(this.animTime * 4) * 0.02;
      gfx.fillStyle(0xfef3c7, flicker);
      gfx.beginPath();
      gfx.moveTo(564, 290);
      gfx.lineTo(180, 215);
      gfx.lineTo(180, 325);
      gfx.closePath();
      gfx.fillPath();

      gfx.beginPath();
      gfx.moveTo(564, 330);
      gfx.lineTo(180, 295);
      gfx.lineTo(180, 405);
      gfx.closePath();
      gfx.fillPath();

      // Subtle magenta street reflections
      gfx.fillStyle(0xf43f8e, 0.14);
      gfx.fillRect(540, 240, 190, 140);
    };
    draw();

    this.tickHandler = (_t, deltaMs) => {
      this.animTime += Math.min(0.05, deltaMs / 1000);
      draw();
    };
    this.host.scene.events?.on?.(Phaser.Scenes.Events.UPDATE, this.tickHandler);
  }

  private cleanupVisuals(): void {
    this.host.clearCameraOverride();
    if (this.tickHandler) {
      this.host.scene.events?.off?.(Phaser.Scenes.Events.UPDATE, this.tickHandler);
      this.tickHandler = null;
    }
    this.fxGfx?.destroy();
    this.fxGfx = null;
    for (const obj of this.transientObjects) {
      obj.destroy();
    }
    this.transientObjects = [];
  }

  getInteractables(zoneId: string): InteractableRuntime[] {
    const { state, dialogue } = this.host;
    if (zoneId !== 'short_circuit_bar') return [];

    const othersCount = getTalkedNetrunnerCount(state);
    return [
      {
        id: 'talk_livewire',
        x: 780,
        y: 256,
        radius: 86,
        label: state.getFlag('ep11.talked.livewire')
          ? 'TALK: LIVEWIRE [CHECKED]'
          : 'TALK: LIVEWIRE (BAR OWNER)',
        badge: 'LIVEWIRE',
        throughGlass: true,
        highlightColor: 0x00f0ff,
        action: () => {
          dialogue.enqueue(
            buildLivewireDialogue(
              Boolean(state.getFlag('ep11.talked.livewire')),
              othersCount,
              this.callbacks,
            ),
          );
        },
      },
      {
        id: 'talk_vex',
        x: 268,
        y: 540,
        radius: 78,
        label: hasTalkedToNetrunner(state, 'vex') ? 'TALK: VEX [CHECKED]' : 'TALK: VEX (ICE-BATH)',
        badge: 'RUNNER',
        highlightColor: 0x2dd4bf,
        action: () => {
          dialogue.enqueue(
            buildNetrunnerVexDialogue(hasTalkedToNetrunner(state, 'vex'), this.callbacks),
          );
        },
      },
      {
        id: 'talk_kestrel',
        x: 915,
        y: 560,
        radius: 78,
        label: hasTalkedToNetrunner(state, 'kestrel')
          ? 'TALK: KESTREL [CHECKED]'
          : 'TALK: KESTREL',
        badge: 'RUNNER',
        highlightColor: 0xc084fc,
        action: () => {
          dialogue.enqueue(
            buildNetrunnerKestrelDialogue(hasTalkedToNetrunner(state, 'kestrel'), this.callbacks),
          );
        },
      },
      {
        id: 'talk_null',
        x: 575,
        y: 560,
        radius: 78,
        label: hasTalkedToNetrunner(state, 'null') ? 'TALK: NULL [CHECKED]' : 'TALK: NULL',
        badge: 'RUNNER',
        highlightColor: 0x38bdf8,
        action: () => {
          dialogue.enqueue(
            buildNetrunnerNullDialogue(hasTalkedToNetrunner(state, 'null'), this.callbacks),
          );
        },
      },
      {
        id: 'service_lift_exit',
        x: 112,
        y: 360,
        radius: 76,
        label: canLeaveShortCircuit(state)
          ? 'SERVICE LIFT → STREET EXIT'
          : 'SERVICE LIFT (TALK TO LIVEWIRE FIRST)',
        badge: 'EXIT',
        highlightColor: 0xfbbf24,
        action: () => {
          if (!canLeaveShortCircuit(state)) {
            dialogue.enqueue(buildShortCircuitElevatorHintDialogue());
            return;
          }
          dialogue.enqueue([
            ...buildShortCircuitExitToStreetDialogue(),
            {
              speaker: 'SYSTEM',
              portrait: 'system',
              mode: 'narration',
              sfx: 'elevator_ding',
              text: 'The service lift drops sixty floors back into Baystate City’s rain.',
              onDone: () => {
                this.host.transitionZone('argus_street_exit', 200, 310);
              },
            },
          ]);
        },
      },
    ];
  }

  private handleLivewireTalked(): void {
    const { state } = this.host;
    state.setFlag('ep11.talked.livewire', true);
    state.addEvidence('ep11_hades_streetcred');
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleNetrunnerTalked(id: NetrunnerId): void {
    const { state } = this.host;
    state.setFlag(`ep11.talked.${id}`, true);
    state.addEvidence('ep11_hades_streetcred');
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleAmbushResolved(tone: 'cooperative' | 'guarded'): void {
    const { state } = this.host;
    state.setFlag('act2.princessPickupTone', tone);
    state.setFlag('act2.done.short_circuit', true);
    state.setFlag('ep11.completed', true);
    state.addEvidence('ep11_princess_suv_ambush');
    state.markLevelCompleted('act2_short_circuit');
    this.host.saveManager.save(state.serialize());
    this.host.setPhase('victory');
    eventBus.emit('audio:mode', { mode: 'victory' });
    this.host.refreshHUD();
    eventBus.emit('modal:open', {
      id: 'victory',
      data: this.getVictorySummary(),
    });
  }

  getObjectiveText(): string {
    return getShortCircuitObjectiveText(this.host.state, this.host.getZoneId());
  }

  onUpdate(_dt: number, _zoneId: string): void {
    // Visual animations handled via scene UPDATE handler
  }

  onCallCodec(): void {
    this.host.dialogue.enqueue([
      {
        speaker: 'SYSTEM',
        portrait: 'dex',
        mode: 'codec',
        freq: 'SMS // D. DESHAWN',
        sfx: 'holo_beep',
        text: 'Last message from Dexter DeShawn: “Ask for Livewire atop Argus Inc. Tell him Dex owes him a scotch. Stay sharp.”',
      },
    ]);
  }

  onEnemyKilled(_enemy: Enemy): void {
    // Zero-combat episode
  }

  onTurretDestroyed(): void {
    // Zero-combat episode
  }

  onRestartEncounter(): void {
    this.ambushTriggered = false;
    this.host.transitionZone(SHORT_CIRCUIT_LEVEL_DEFINITION.defaultZoneId, 200, 360);
  }

  getVictorySummary(): VictorySummaryData {
    const { state } = this.host;
    const stats = state.getStats();
    const talkedCount = getTalkedNetrunnerCount(state);
    return {
      levelId: 'act2_short_circuit',
      title: 'SHORT CIRCUIT — COMPLETE',
      nextLeadTitle: 'NEXT: PRINCESS’S GANG & HADES (PHASE 2)',
      debriefParagraph:
        'Livewire—who’s actually met Hades plenty of times—confirmed she’s seriously sharp for her age, though he’s quietly worried since she went dead silent on the net-forums around the start of the year. The regulars call “Hades” top ten on the North American Net (most still assuming she’s a guy) and wonder why anyone’s hunting a relative newcomer. Before you could call another lead, a black SUV slid out of the rain beside Argus Inc. and Princess’s Gang swept the crew off the street.',
      highlights: [
        { label: 'Bar Regulars Questioned', value: `${talkedCount} / 3` },
        { label: 'Hades Intel', value: 'Top 10 NA Newcomer — Silent Since New Year' },
        { label: 'Princess SUV Response', value: describePrincessPickupTone(state) },
      ],
      evidenceFound: state.getEvidenceCount('act2_short_circuit'),
      evidenceTotal: 3,
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      openBaystateMap: true,
    };
  }
}
