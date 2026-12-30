import Phaser from 'phaser';
import type {
  BossBarSnapshot,
  InteractableRuntime,
  VictorySummaryData,
} from '@/core/Types';
import type {
  LevelController,
  LevelHostContext,
  PartySpawnConfig,
} from '@/levels/LevelRegistry';
import type { Enemy } from '@/entities/Enemy';
import { Turret } from '@/entities/Turret';
import { eventBus } from '@/core/EventBus';
import {
  buildAirlinerSavedDialogue,
  buildBridgeEscapeDialogue,
  buildCloisterGrateDialogue,
  buildContextualMitchCodec,
  buildCryptArmoryLockDialogue,
  buildDropCrateDialogue,
  buildEnsBannerDialogue,
  buildEuCordonDialogue,
  buildHoustonSkewerRescueDialogue,
  buildLockedChoirGateDialogue,
  buildMitchInFlightCatchupDialogue,
  buildNaveMedsDialogue,
  buildPartyBanterDialogue,
  buildPlazaArrivalDialogue,
  buildPostVercingetorixClimaxDialogue,
  buildRailCarbinePickupDialogue,
  buildRelayDestructionDialogue,
  buildShrineDialogue,
  buildVercingetorixConfrontationDialogue,
  type NotreDameDialogueCallbacks,
} from '@/data/dialogues/notreDameDialogues';
import {
  AIRLINER_HIJACK_DURATION_SEC,
  C208_DUEL_DURATION_SEC,
  describeAirlinerOutcome,
  describeCryptArmoryStatus,
  describePlazaEntryRoute,
  getCryptRelaysDestroyedCount,
  getHijackConsolesSeveredCount,
  getNotreDameObjectiveText,
  isAirlinerSaved,
  isChoirGateReadyToOpen,
} from './notreDameRules';

const PLAZA_TURRET_POS = { x: 1710, y: 700 };
const VERC_BOSS_POS = { x: 1135, y: 580 };
const C208_TELEPORT_POS = { x: 945, y: 580 };
const HOUSTON_SKEWER_POS = { x: 640, y: 615 };
const SANCTUARY_WEST_EXIT = { x: 110, y: 580 };
const NAVE_WEST_EXIT = { x: 110, y: 750 };
const BRIDGE_ESCAPE_POS = { x: 420, y: 700 };

export class NotreDameController implements LevelController {
  private host: LevelHostContext;
  private callbacks: NotreDameDialogueCallbacks;

  private airlinerSecondsLeft = AIRLINER_HIJACK_DURATION_SEC;
  private duelSecondsLeft = C208_DUEL_DURATION_SEC;
  private bloodDripTimer = 0;
  private vercPhase2Triggered = false;
  private vercBarrierWarnCd = 0;
  private postVercTriggered = false;
  private skewerTriggered = false;
  private zoneEscapeTransitioning = false;
  private bridgeEscapeTriggered = false;
  private animTime = 0;
  private zoneFxGfx: Phaser.GameObjects.Graphics | null = null;
  private transientObjects: Phaser.GameObjects.GameObject[] = [];
  private tickHandler: ((_time: number, deltaMs: number) => void) | null = null;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.callbacks = {
      onUnlockCloister: (withScanner) => this.handleUnlockCloister(withScanner),
      onLootDropCrate: () => this.handleLootDropCrate(),
      onInspectBanner: () => this.handleInspectBanner(),
      onLootNaveMeds: () => this.handleLootNaveMeds(),
      onUnlockCryptArmory: (withScanner) => this.handleUnlockCryptArmory(withScanner),
      onLootRailCarbine: () => this.handleLootRailCarbine(),
      onDestroyRelay: (which) => this.handleDestroyRelay(which),
      onStartVercingetorixFight: () => this.startVercingetorixBossFight(),
      onSeverHijackConsole: (which) => this.handleSeverHijackConsole(which),
      onVercStandUpGlowing: () => this.handleVercStandUpGlowing(),
      onC208PlasmaArrive: () => this.handleC208PlasmaArrive(),
      onC208ExecuteVercingetorix: () => this.handleC208ExecuteVercingetorix(),
      onMitchPlaneExplode: () => this.handleMitchPlaneExplode(),
      onBeginC208Duel: () => this.beginC208UnwinnableDuel(),
      onC208SkewerHouston: () => this.handleC208SkewerHouston(),
      onPliskinStimHouston: () => this.handlePliskinStimHouston(),
      onBeginHoustonDragEscape: () => this.beginHoustonDragEscape(),
      onFinishBridgeEscape: () => this.launchAct1FinaleCinematic(),
    };

    this.host.scene.events?.once?.(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupVisuals();
    });
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation('act1_notre_dame', this.host.getZoneId());

    if (state.getFlag('notreDame.completed')) {
      this.host.getPlayer()?.setDragMode?.(false);
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      this.host.refreshHUD();
      if (state.getFlag('notreDame.pendingVictoryModal')) {
        state.setFlag('notreDame.pendingVictoryModal', false);
        this.host.saveManager.save(state.serialize());
      }
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
      return;
    }

    if (!fromSave && !state.getFlag('notreDame.arrivalDone') && !dialogue.isOpen()) {
      state.setFlag('notreDame.arrivalDone', true);
      state.snapshotCheckpoint();
      this.host.saveManager.save(state.serialize());
      dialogue.enqueue(buildPlazaArrivalDialogue(state));
    }
  }

  onZoneEntered(zoneId: string): void {
    const { state, combat } = this.host;
    state.setCurrentLocation('act1_notre_dame', zoneId);
    this.host.setTurret(null);
    this.host.clearEnemies();
    this.cleanupVisuals();
    combat.clearTransient();

    this.vercBarrierWarnCd = 0;
    this.zoneEscapeTransitioning = false;
    this.bridgeEscapeTriggered = false;
    this.bloodDripTimer = 0;

    if (state.getFlag('notreDame.completed')) {
      this.host.getPlayer()?.setDragMode?.(false);
      this.syncZoneParty(zoneId);
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      return;
    }

    // Active 3-Zone Half-Speed Drag Chase with Injured Houston (Sanctuary -> Nave -> Plaza -> Bridge!)
    if (state.getFlag('notreDame.draggingHouston')) {
      this.createZoneFxRenderer(zoneId);
      this.setupDragChaseForZone(zoneId);
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      return;
    }

    this.host.getPlayer()?.setDragMode?.(false);

    if (zoneId === 'notre_dame_plaza') {
      this.setupPlazaZone();
    } else if (zoneId === 'notre_dame_nave') {
      this.setupNaveZone();
    } else if (zoneId === 'notre_dame_crypt') {
      this.setupCryptZone();
    } else if (zoneId === 'notre_dame_sanctuary') {
      this.setupSanctuaryZone();
    }

    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  onUpdate(dt: number, zoneId: string): void {
    const { state, dialogue, cutscene } = this.host;
    if (dialogue.isOpen() || cutscene.isActive()) return;
    if (state.getFlag('notreDame.completed')) return;

    const player = this.host.getPlayer();

    // ---- ACTIVE HALF-SPEED HOUSTON DRAG CHASE ACROSS SANCTUARY -> NAVE -> PLAZA ----
    if (state.getFlag('notreDame.draggingHouston')) {
      this.updateHoustonDragChase(dt, zoneId);
      return;
    }

    // ---- ZONE 1: Plaza siege proximity aggro ----
    if (zoneId === 'notre_dame_plaza') {
      if (
        this.host.getPhase() === 'explore' &&
        !state.getFlag('notreDame.plazaCleared') &&
        player.x > 820 &&
        player.y < 1015
      ) {
        this.engagePlazaSiege();
      }
      return;
    }

    // ---- ZONE 2: Grand Nave garrison aggro ----
    if (zoneId === 'notre_dame_nave') {
      if (
        this.host.getPhase() === 'explore' &&
        !state.getFlag('notreDame.naveCleared') &&
        player.x > 360
      ) {
        this.engageNaveGarrison();
      }
      return;
    }

    // ---- ZONE 3: Crypt Relay defense aggro ----
    if (zoneId === 'notre_dame_crypt') {
      if (
        this.host.getPhase() === 'explore' &&
        !state.getFlag('notreDame.cryptCleared') &&
        player.x > 460
      ) {
        this.engageCryptDefenders();
      }
      return;
    }

    // ---- ZONE 4: High Altar Sanctuary ----
    if (zoneId === 'notre_dame_sanctuary') {
      // Trigger verbatim Vercingetorix confrontation on approach
      if (!state.getFlag('notreDame.vercConfronted') && player.x > 340) {
        this.triggerVercingetorixConfrontation();
        return;
      }

      // 30-second unwinnable bullet-deflecting survival duel against unmasked C208!
      if (state.getFlag('notreDame.c208DuelActive') && !this.skewerTriggered) {
        this.duelSecondsLeft = Math.max(0, this.duelSecondsLeft - dt);
        if (this.duelSecondsLeft <= 0) {
          this.triggerHoustonSkewerCutscene();
        }
        return;
      }

      // Live Boss Fight monitoring: Airliner Countdown, Phase 2 transition, & Post-Fight Sequence!
      if (state.getFlag('notreDame.bossActive') && !this.postVercTriggered) {
        if (this.vercBarrierWarnCd > 0) {
          this.vercBarrierWarnCd = Math.max(0, this.vercBarrierWarnCd - dt);
        }

        const boss = this.findVercingetorixBoss();
        if (boss && boss.alive) {
          const consolesSaved = isAirlinerSaved(state);

          // Phase 2 at <= 60% HP: Shroud Tempest + backup Zealots!
          if (!this.vercPhase2Triggered && boss.hp <= boss.maxHp * 0.6) {
            this.vercPhase2Triggered = true;
            eventBus.emit('audio:sfx', { name: 'boss_phase' });
            this.host.combat.shake(0.012, 220);
            this.host.combat.spawnFloatingText(
              boss.x,
              boss.y - 42,
              'VERCINGETORIX: SHROUD TEMPEST!',
              '#c084fc',
            );
            this.host.spawnEnemy('sanctuary_p2_psymage', 'ens_psymage', 1020, 310);
            this.host.spawnEnemy('sanctuary_p2_zealot', 'ens_zealot', 1020, 845);
          }

          // Guard against defeating Vercingetorix before both Hijack Consoles are severed
          if (!consolesSaved && boss.hp <= boss.maxHp * 0.14) {
            boss.hp = Math.ceil(boss.maxHp * 0.14);
            if (this.vercBarrierWarnCd <= 0) {
              this.vercBarrierWarnCd = 2.6;
              this.host.combat.spawnFloatingText(
                boss.x,
                boss.y - 36,
                'SHROUD SHIELD! SEVER BOTH CONSOLES!',
                '#00f0ff',
              );
            }
          }

          // Post-Fight trigger: BOTH Hijack Consoles severed + Vercingetorix <= 18% HP!
          if (consolesSaved && boss.hp <= boss.maxHp * 0.18) {
            this.triggerPostVercingetorixSequence();
            return;
          }
        }

        // German Airliner Hijack countdown while either console remains active
        if (!isAirlinerSaved(state)) {
          this.airlinerSecondsLeft = Math.max(0, this.airlinerSecondsLeft - dt);
          if (this.airlinerSecondsLeft <= 0) {
            this.handleAirlinerCountdownExpired();
            return;
          }
        }
      }
    }
  }

  onPlayerFire(zoneId: string): boolean {
    const { state } = this.host;
    if (state.getFlag('notreDame.completed')) return true;

    if (
      zoneId === 'notre_dame_plaza' &&
      this.host.getPhase() === 'explore' &&
      !state.getFlag('notreDame.plazaCleared') &&
      !state.getFlag('notreDame.draggingHouston')
    ) {
      this.engagePlazaSiege();
    } else if (
      zoneId === 'notre_dame_nave' &&
      this.host.getPhase() === 'explore' &&
      !state.getFlag('notreDame.naveCleared') &&
      !state.getFlag('notreDame.draggingHouston')
    ) {
      this.engageNaveGarrison();
    } else if (
      zoneId === 'notre_dame_crypt' &&
      this.host.getPhase() === 'explore' &&
      !state.getFlag('notreDame.cryptCleared')
    ) {
      this.engageCryptDefenders();
    }
    return false;
  }

  getObjectiveText(): string {
    return getNotreDameObjectiveText(
      this.host.state,
      this.host.getZoneId(),
      this.host.getPhase(),
      this.airlinerSecondsLeft,
      this.duelSecondsLeft,
    );
  }

  getBossBarSnapshot(): BossBarSnapshot | null {
    const { state } = this.host;

    if (state.getFlag('notreDame.c208DuelActive')) {
      return {
        name: 'C208',
        subtitle: 'BULLETS DEFLECTED — SURVIVE!',
        hp: 999,
        maxHp: 999,
        phase: 2,
      };
    }

    if (state.getFlag('notreDame.draggingHouston')) {
      return {
        name: 'C208',
        subtitle: 'STALKING — DRAG HOUSTON WEST!',
        hp: 999,
        maxHp: 999,
        phase: 2,
      };
    }

    if (this.host.getZoneId() !== 'notre_dame_sanctuary') return null;
    if (!state.getFlag('notreDame.bossActive')) return null;
    const boss = this.findVercingetorixBoss();
    if (!boss || !boss.alive) return null;

    const consoles = getHijackConsolesSeveredCount(state);
    const phase: 1 | 2 = boss.hp <= boss.maxHp * 0.6 ? 2 : 1;
    const subtitle =
      consoles < 2
        ? `PHASE ${phase} // CONSOLES ${consoles}/2`
        : `PHASE ${phase} // AIRLINER SAVED`;

    return {
      name: 'VERCINGETORIX',
      subtitle,
      hp: boss.hp,
      maxHp: boss.maxHp,
      phase,
    };
  }

  onCallCodec(): void {
    if (this.host.dialogue.isOpen() || this.host.cutscene.isActive()) return;
    this.host.dialogue.enqueue(
      buildContextualMitchCodec(
        this.host.state,
        this.host.getZoneId(),
        this.host.getPhase(),
      ),
    );
  }

  getInteractables(zoneId: string): InteractableRuntime[] {
    const { state, dialogue } = this.host;
    if (this.host.getPhase() === 'cutscene') return [];

    if (state.getFlag('notreDame.completed')) {
      return [
        {
          id: 'review_ep7_debrief',
          x: this.host.getPlayer().x,
          y: this.host.getPlayer().y,
          radius: 140,
          label: 'REVIEW ACT I FINALE DEBRIEF',
          badge: 'SUMMARY',
          throughGlass: true,
          highlightColor: 0xc084fc,
          action: () => {
            eventBus.emit('modal:open', {
              id: 'victory',
              data: this.getVictorySummary(),
            });
          },
        },
      ];
    }

    // Active 3-zone drag escape fallback interactables (in addition to seamless proximity triggers)
    if (state.getFlag('notreDame.draggingHouston')) {
      if (zoneId === 'notre_dame_sanctuary') {
        return [
          {
            id: 'drag_exit_sanctuary_west',
            x: SANCTUARY_WEST_EXIT.x,
            y: SANCTUARY_WEST_EXIT.y,
            radius: 120,
            label: 'DRAG HOUSTON WEST INTO GRAND NAVE!',
            badge: 'ESCAPE ←',
            allowInCombat: true,
            highlightColor: 0xfbbf24,
            action: () => this.advanceDragToNave(),
          },
        ];
      }
      if (zoneId === 'notre_dame_nave') {
        return [
          {
            id: 'drag_exit_nave_west',
            x: NAVE_WEST_EXIT.x,
            y: NAVE_WEST_EXIT.y,
            radius: 120,
            label: 'DRAG HOUSTON OUT TO PARVIS PLAZA!',
            badge: 'ESCAPE ←',
            allowInCombat: true,
            highlightColor: 0xfbbf24,
            action: () => this.advanceDragToPlaza(),
          },
        ];
      }
      if (zoneId === 'notre_dame_plaza') {
        return [
          {
            id: 'drag_escape_bridge',
            x: BRIDGE_ESCAPE_POS.x,
            y: BRIDGE_ESCAPE_POS.y,
            radius: 150,
            label: 'ESCAPE ACROSS PONT AU DOUBLE!',
            badge: 'BRIDGE ←',
            allowInCombat: true,
            highlightColor: 0xff5a1f,
            action: () => this.triggerPontAuDoubleEscape(),
          },
        ];
      }
      return [];
    }

    const list: InteractableRuntime[] = [];

    // Party banter when out of combat
    if (this.host.getPhase() !== 'combat') {
      const allies = this.host.getPartyAllies();
      for (const id of ['marcus', 'skye', 'houston'] as const) {
        const ally = allies.get(id);
        if (!ally) continue;
        list.push({
          id: `talk_${id}`,
          x: ally.x,
          y: ally.y,
          radius: 66,
          label: `TALK TO ${id.toUpperCase()}`,
          badge: 'CREW',
          highlightColor: ally.profile.accentHex,
          action: () => dialogue.enqueue(buildPartyBanterDialogue(id, state)),
        });
      }
    }

    // ---- ZONE 1: PARVIS PLAZA ----
    if (zoneId === 'notre_dame_plaza') {
      list.push({
        id: 'plaza_drop_crate',
        x: 340,
        y: 555,
        radius: 74,
        label: state.getFlag('notreDame.dropCrateLooted')
          ? 'FOREIGNLEGION DROP CRATE (EMPTY)'
          : 'LOOT FOREIGNLEGION DROP CRATE',
        badge: 'GEAR',
        highlightColor: 0x38bdf8,
        action: () => dialogue.enqueue(buildDropCrateDialogue(state, this.callbacks)),
      });

      list.push({
        id: 'plaza_eu_cordon',
        x: 735,
        y: 525,
        radius: 74,
        label: 'INSPECT EU GARRISON CORDON',
        badge: 'LORE',
        highlightColor: 0x00f0ff,
        action: () => dialogue.enqueue(buildEuCordonDialogue()),
      });

      list.push({
        id: 'plaza_ens_banner',
        x: 1290,
        y: 295,
        radius: 78,
        label: 'EXAMINE ENS SIEGE BANNER',
        badge: 'CLUE',
        highlightColor: 0xc084fc,
        action: () => dialogue.enqueue(buildEnsBannerDialogue(this.callbacks)),
      });

      // Route B: South Cloister Flanking Grate (usable even mid-combat!)
      if (!state.getFlag('notreDame.cloisterUnlocked')) {
        list.push({
          id: 'plaza_cloister_lock',
          x: 1865,
          y: 1110,
          radius: 86,
          label: 'SLICE SOUTH CLOISTER GRATE',
          badge: state.getFlag('grotto.techscannerLooted') ? 'TECHSCANNER' : 'FLANK',
          allowInCombat: true,
          highlightColor: 0x00f0ff,
          action: () => dialogue.enqueue(buildCloisterGrateDialogue(state, this.callbacks)),
        });
      } else {
        list.push({
          id: 'enter_nave_cloister',
          x: 1945,
          y: 1138,
          radius: 90,
          label: 'ENTER SOUTH CHAPEL (CLOISTER FLANK)',
          badge: 'ROUTE B',
          allowInCombat: true,
          highlightColor: 0x00f0ff,
          action: () => {
            if (!state.getFlag('notreDame.entryRoute')) {
              state.setFlag(
                'notreDame.entryRoute',
                state.getFlag('notreDame.cloisterScannerUsed')
                  ? 'cloister_scanner'
                  : 'cloister_manual',
              );
            }
            state.addEvidence('ep7_cathedral_siege');
            this.host.transitionZone('notre_dame_nave', 420, 1320);
          },
        });
      }

      // Route A: Grand West Portal (opens once plaza siege is cleared)
      if (state.getFlag('notreDame.plazaCleared')) {
        list.push({
          id: 'enter_nave_portal',
          x: 1945,
          y: 700,
          radius: 96,
          label: 'ENTER NOTRE DAME GRAND NAVE',
          badge: 'PORTAL',
          highlightColor: 0xc084fc,
          action: () => {
            if (!state.getFlag('notreDame.entryRoute')) {
              state.setFlag('notreDame.entryRoute', 'main_portal');
            }
            state.addEvidence('ep7_cathedral_siege');
            this.host.transitionZone('notre_dame_nave', 175, 750);
          },
        });
      }
      return list;
    }

    // ---- ZONE 2: GRAND NAVE ----
    if (zoneId === 'notre_dame_nave') {
      list.push({
        id: 'nave_return_plaza',
        x: 120,
        y: 750,
        radius: 82,
        label: 'EXIT WEST TO PARVIS PLAZA',
        badge: 'EXIT',
        highlightColor: 0x38bdf8,
        action: () => this.host.transitionZone('notre_dame_plaza', 1840, 700),
      });

      list.push({
        id: 'shrine_toutatis',
        x: 940,
        y: 200,
        radius: 82,
        label: 'INSPECT SHRINE OF TOUTATIS',
        badge: 'LORE',
        highlightColor: 0xfbbf24,
        action: () => dialogue.enqueue(buildShrineDialogue('toutatis')),
      });

      list.push({
        id: 'shrine_dis_pater',
        x: 940,
        y: 1300,
        radius: 82,
        label: 'INSPECT SHRINE OF DIS PATER',
        badge: 'LORE',
        highlightColor: 0xc084fc,
        action: () => dialogue.enqueue(buildShrineDialogue('dis_pater')),
      });

      if (!state.getFlag('notreDame.naveSupplyLooted')) {
        list.push({
          id: 'nave_field_meds',
          x: 1120,
          y: 1320,
          radius: 76,
          label: 'LOOT FIELD MED CASE (+2 STIMS)',
          badge: 'STIMS',
          highlightColor: 0x33ff88,
          action: () => dialogue.enqueue(buildNaveMedsDialogue(state, this.callbacks)),
        });
      }

      list.push({
        id: 'descend_to_crypt',
        x: 1620,
        y: 195,
        radius: 90,
        label: 'DESCEND TO OSSUARY CRYPT & RELAYS',
        badge: 'CRYPT ↓',
        highlightColor: 0x00f0ff,
        action: () => this.host.transitionZone('notre_dame_crypt', 215, 630),
      });

      if (state.getFlag('notreDame.choirGateOpen')) {
        list.push({
          id: 'enter_high_altar',
          x: 1945,
          y: 750,
          radius: 98,
          label: 'ENTER HIGH ALTAR SANCTUARY',
          badge: 'FINALE →',
          highlightColor: 0xc084fc,
          action: () => this.host.transitionZone('notre_dame_sanctuary', 175, 580),
        });
      } else {
        list.push({
          id: 'inspect_choir_gate',
          x: 1895,
          y: 750,
          radius: 92,
          label: 'INSPECT SEALED CHOIR GATE',
          badge: 'LOCKED',
          highlightColor: 0xff2a4b,
          action: () => dialogue.enqueue(buildLockedChoirGateDialogue(state)),
        });
      }
      return list;
    }

    // ---- ZONE 3: OSSUARY CRYPT ----
    if (zoneId === 'notre_dame_crypt') {
      list.push({
        id: 'crypt_return_nave',
        x: 155,
        y: 630,
        radius: 86,
        label: 'ASCEND BACK TO GRAND NAVE',
        badge: 'NAVE ↑',
        highlightColor: 0x38bdf8,
        action: () => this.host.transitionZone('notre_dame_nave', 1620, 265),
      });

      if (!state.getFlag('notreDame.relayAlphaDown')) {
        list.push({
          id: 'destroy_relay_alpha',
          x: 1455,
          y: 285,
          radius: 86,
          label: 'DESTROY SHROUD SIGNAL RELAY ALPHA',
          badge: 'RELAY 1',
          allowInCombat: true,
          highlightColor: 0xc084fc,
          action: () =>
            dialogue.enqueue(buildRelayDestructionDialogue('alpha', state, this.callbacks)),
        });
      }

      if (!state.getFlag('notreDame.relayBetaDown')) {
        list.push({
          id: 'destroy_relay_beta',
          x: 1455,
          y: 975,
          radius: 86,
          label: 'DESTROY SHROUD SIGNAL RELAY BETA',
          badge: 'RELAY 2',
          allowInCombat: true,
          highlightColor: 0xc084fc,
          action: () =>
            dialogue.enqueue(buildRelayDestructionDialogue('beta', state, this.callbacks)),
        });
      }

      if (!state.getFlag('notreDame.armoryUnlocked')) {
        list.push({
          id: 'unlock_crypt_armory',
          x: 540,
          y: 838,
          radius: 82,
          label: 'UNLOCK SEALED CRYPT ARMORY VAULT',
          badge: state.getFlag('grotto.techscannerLooted') ? 'TECHSCANNER' : 'VAULT',
          highlightColor: 0x00f0ff,
          action: () => dialogue.enqueue(buildCryptArmoryLockDialogue(state, this.callbacks)),
        });
      } else if (!state.getFlag('notreDame.railCarbineLooted')) {
        list.push({
          id: 'loot_rail_carbine',
          x: 650,
          y: 1045,
          radius: 84,
          label: 'TAKE M-88 RAIL-CARBINE [6] + STIMS',
          badge: 'SLOT [6]',
          highlightColor: 0x00f0ff,
          action: () => dialogue.enqueue(buildRailCarbinePickupDialogue(state, this.callbacks)),
        });
      }
      return list;
    }

    // ---- ZONE 4: HIGH ALTAR SANCTUARY ----
    if (zoneId === 'notre_dame_sanctuary') {
      if (!state.getFlag('notreDame.vercConfronted')) {
        list.push({
          id: 'confront_vercingetorix',
          x: VERC_BOSS_POS.x,
          y: VERC_BOSS_POS.y,
          radius: 130,
          label: 'CONFRONT VERCINGETORIX',
          badge: 'FINALE',
          highlightColor: 0xc084fc,
          action: () => this.triggerVercingetorixConfrontation(),
        });
        return list;
      }

      // Mid-combat West & East Airliner Hijack Consoles (allowInCombat: true!)
      if (state.getFlag('notreDame.bossActive')) {
        if (!state.getFlag('notreDame.consoleWestSevered')) {
          list.push({
            id: 'hijack_console_west',
            x: 760,
            y: 210,
            radius: 88,
            label: 'SEVER WEST AIRLINER HIJACK CONSOLE',
            badge: 'HACK [1/2]',
            allowInCombat: true,
            highlightColor: 0x00f0ff,
            action: () => this.handleSeverHijackConsole('west'),
          });
        }
        if (!state.getFlag('notreDame.consoleEastSevered')) {
          list.push({
            id: 'hijack_console_east',
            x: 1140,
            y: 945,
            radius: 88,
            label: 'SEVER EAST AIRLINER HIJACK CONSOLE',
            badge: 'HACK [2/2]',
            allowInCombat: true,
            highlightColor: 0x00f0ff,
            action: () => this.handleSeverHijackConsole('east'),
          });
        }
      }
    }

    return list;
  }

  onEnemyKilled(enemy: Enemy): void {
    const { state } = this.host;
    const zoneId = this.host.getZoneId();
    const aliveEnemies = this.host.getEnemies().filter((e) => e.alive);

    if (zoneId === 'notre_dame_plaza') {
      const turret = this.host.getTurret();
      const turretAlive = Boolean(turret && turret.alive);
      if (aliveEnemies.length === 0 && !turretAlive && !state.getFlag('notreDame.plazaCleared')) {
        this.completePlazaSiege();
      }
      return;
    }

    if (zoneId === 'notre_dame_nave') {
      if (aliveEnemies.length === 0 && !state.getFlag('notreDame.naveCleared')) {
        this.completeNaveGarrison();
      }
      return;
    }

    if (zoneId === 'notre_dame_crypt') {
      if (aliveEnemies.length === 0 && !state.getFlag('notreDame.cryptCleared')) {
        state.setFlag('notreDame.cryptCleared', true);
        this.host.setPhase('explore');
        eventBus.emit('audio:mode', { mode: 'notre_dame_siege' });
        this.host.saveManager.save(state.serialize());
        this.host.refreshHUD();
      }
      return;
    }

    if (zoneId === 'notre_dame_sanctuary') {
      // Safety fallback if a piercing railgun shot drops Vercingetorix straight to 0 after consoles saved
      if (
        enemy.spec.type === 'vercingetorix_boss' &&
        !this.postVercTriggered &&
        isAirlinerSaved(state)
      ) {
        this.triggerPostVercingetorixSequence();
      }
    }
  }

  onTurretDestroyed(): void {
    const { state } = this.host;
    if (this.host.getZoneId() !== 'notre_dame_plaza') return;
    state.setFlag('notreDame.plazaTurretDown', true);
    const aliveEnemies = this.host.getEnemies().filter((e) => e.alive);
    if (aliveEnemies.length === 0 && !state.getFlag('notreDame.plazaCleared')) {
      this.completePlazaSiege();
    }
  }

  onRestartEncounter(): void {
    const { state, combat } = this.host;
    combat.clearTransient();
    this.host.clearEnemies();
    this.host.setTurret(null);

    const restored = state.restoreCheckpoint();
    if (!restored) {
      const p = state.getPlayer();
      p.hp = p.maxHp;
      p.ammo.pistol_9mm = 12;
    }

    const zoneId = state.getCurrentZoneId();
    this.vercPhase2Triggered = false;
    this.postVercTriggered = false;
    this.skewerTriggered = false;
    this.zoneEscapeTransitioning = false;
    this.bridgeEscapeTriggered = false;
    this.airlinerSecondsLeft = AIRLINER_HIJACK_DURATION_SEC;
    this.duelSecondsLeft = C208_DUEL_DURATION_SEC;

    // 1) Restart active 3-zone Houston drag chase right at the current zone entry!
    if (state.getFlag('notreDame.draggingHouston')) {
      if (zoneId === 'notre_dame_sanctuary') {
        this.host.getPlayer().setPosition(630, 580);
      } else if (zoneId === 'notre_dame_nave') {
        this.host.getPlayer().setPosition(1835, 750);
      } else if (zoneId === 'notre_dame_plaza') {
        this.host.getPlayer().setPosition(1845, 700);
      }
      this.onZoneEntered(zoneId);
      return;
    }

    // 2) Restart 30-second unwinnable C208 Sanctuary duel cleanly!
    if (zoneId === 'notre_dame_sanctuary' && state.getFlag('notreDame.c208DuelActive')) {
      this.host.getPlayer().setPosition(745, 580);
      this.beginC208UnwinnableDuel();
      return;
    }

    // 3) Restart Vercingetorix Boss Fight cleanly!
    if (zoneId === 'notre_dame_sanctuary' && state.getFlag('notreDame.bossActive')) {
      this.host.getPlayer().setPosition(340, 580);
      this.startVercingetorixBossFight();
      return;
    }

    this.onZoneEntered(zoneId);
    if (zoneId === 'notre_dame_plaza') {
      this.host.getPlayer().setPosition(380, 700);
    } else if (zoneId === 'notre_dame_nave') {
      this.host.getPlayer().setPosition(220, 750);
    } else if (zoneId === 'notre_dame_crypt') {
      this.host.getPlayer().setPosition(215, 630);
    }
    this.host.refreshHUD();
  }

  getVictorySummary(): VictorySummaryData {
    const { state } = this.host;
    const stats = state.getStats();
    return {
      levelId: 'act1_notre_dame',
      title: 'ACT I COMPLETE — NOTRE DAME FINALE',
      nextLeadTitle: 'NEXT: ACT II — BAYSTATE CITY (FIND HADES)',
      debriefParagraph:
        'Storming rain-lashed Cathédrale Notre-Dame de Paris at midnight, the Renegades smashed the ENS Crypt Shroud Relays, confronted Vercingetorix beneath the ruined High Altar, and severed both PROJECT: Athena Hijack Consoles to save German Flight 714 and France’s Parliament. Defeated, Vercingetorix tried to seize their minds—only for C208, unmasked, to emerge from a sphere of plasma, decapitating him in one cross-blade stroke as Detective Mitch screamed his final cutoff (“It’s Ol—”) before a fireball ended Codec 140.85 forever. Surviving her bullet-deflecting onslaught until she skewered Houston, Pliskin stabilized him with an emergency stim and dragged him at half speed all the way back through the Grand Nave and Parvis Plaza to Pont au Double—where Skye’s virus flared online with netrunner Hades challenging them to find her in Baystate City.',
      highlights: [
        { label: 'NOTRE DAME ENTRY ROUTE', value: describePlazaEntryRoute(state) },
        { label: 'CRYPT ARMORY VAULT', value: describeCryptArmoryStatus(state) },
        { label: 'GERMAN AIRLINER HIJACK', value: describeAirlinerOutcome(state) },
        {
          label: 'CODEC 140.85 // MITCH',
          value: 'Lost Over the Atlantic — Final Warning Cut Off ("It’s Ol—")',
        },
        {
          label: 'ACT II LEAD',
          value: 'Hades Online via Skye’s Virus → Air-Rich Flight to Baystate City',
        },
      ],
      evidenceFound: state.getEvidenceCount('act1_notre_dame'),
      evidenceTotal: state.getTotalEvidenceForLevel('act1_notre_dame'),
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      nextLevelId: 'act2_atlantic_crossing',
      nextLevelLabel: 'CONTINUE → ACT II, EP. 08: ACROSS THE ATLANTIC',
    };
  }

  // =========================================================================
  // ZONE SETUP & STANDARD COMBAT ENCOUNTERS
  // =========================================================================

  private setupPlazaZone(): void {
    const { state } = this.host;
    this.syncZoneParty('notre_dame_plaza');
    this.host.setPhase('explore');
    eventBus.emit('audio:mode', { mode: 'notre_dame_siege' });

    if (!state.getFlag('notreDame.plazaCleared')) {
      this.spawnPlazaTurretIfNeeded();
    }
  }

  private spawnPlazaTurretIfNeeded(): void {
    if (this.host.state.getFlag('notreDame.plazaTurretDown')) return;
    if (typeof this.host.scene.add?.image !== 'function') return;
    const turret = new Turret(
      this.host.scene,
      PLAZA_TURRET_POS.x,
      PLAZA_TURRET_POS.y,
      true,
    );
    this.host.setTurret(turret);
  }

  private engagePlazaSiege(): void {
    const { state } = this.host;
    state.snapshotCheckpoint();
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    eventBus.emit('audio:sfx', { name: 'alarm' });

    this.spawnPlazaTurretIfNeeded();
    this.host.spawnEnemy('plaza_rifle_1', 'ens_rifle', 1120, 560);
    this.host.spawnEnemy('plaza_breacher_1', 'ens_breacher', 1245, 795);
    this.host.spawnEnemy('plaza_zealot_1', 'ens_zealot', 1475, 455);
    this.host.spawnEnemy('plaza_psymage_1', 'ens_psymage', 1595, 710);

    this.host.combat.spawnFloatingText(
      this.host.getPlayer().x,
      this.host.getPlayer().y - 34,
      'ENS SIEGE PERIMETER ALERTED!',
      '#ff2a4b',
    );
    this.host.refreshHUD();
  }

  private completePlazaSiege(): void {
    const { state } = this.host;
    state.setFlag('notreDame.plazaCleared', true);
    state.addEvidence('ep7_cathedral_siege');
    this.host.setPhase('explore');
    eventBus.emit('audio:mode', { mode: 'notre_dame_siege' });
    eventBus.emit('audio:sfx', { name: 'door' });
    eventBus.emit('toast:show', {
      text: 'PARVIS CLEARED — GRAND PORTAL BREACHED!',
      color: '#33ff88',
    });
    this.host.rebuildZoneWallsAndProps();
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private setupNaveZone(): void {
    this.syncZoneParty('notre_dame_nave');
    this.host.setPhase('explore');
    eventBus.emit('audio:mode', { mode: 'notre_dame_siege' });
  }

  private engageNaveGarrison(): void {
    const { state } = this.host;
    state.snapshotCheckpoint();
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    eventBus.emit('audio:sfx', { name: 'psy_charge' });

    this.host.spawnEnemy('nave_zealot_1', 'ens_zealot', 810, 610);
    this.host.spawnEnemy('nave_breacher_1', 'ens_breacher', 950, 885);
    this.host.spawnEnemy('nave_zealot_2', 'ens_zealot', 1235, 620);
    this.host.spawnEnemy('nave_psymage_1', 'ens_psymage', 1420, 750);
    this.host.spawnEnemy('nave_heavy_1', 'ens_heavy', 1580, 750);

    this.host.combat.spawnFloatingText(
      this.host.getPlayer().x,
      this.host.getPlayer().y - 34,
      'ENS CATHEDRAL GARRISON ENGAGED!',
      '#c084fc',
    );
    this.host.refreshHUD();
  }

  private completeNaveGarrison(): void {
    const { state, dialogue } = this.host;
    state.setFlag('notreDame.naveCleared', true);
    this.host.setPhase('explore');
    eventBus.emit('audio:mode', { mode: 'notre_dame_siege' });
    state.snapshotCheckpoint();
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();

    if (!state.getFlag('notreDame.mitchCatchupDone')) {
      state.setFlag('notreDame.mitchCatchupDone', true);
      this.host.saveManager.save(state.serialize());
      dialogue.enqueue(buildMitchInFlightCatchupDialogue());
    }
  }

  private setupCryptZone(): void {
    this.syncZoneParty('notre_dame_crypt');
    this.host.setPhase('explore');
    eventBus.emit('audio:mode', { mode: 'notre_dame_siege' });
  }

  private engageCryptDefenders(): void {
    const { state } = this.host;
    state.snapshotCheckpoint();
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    eventBus.emit('audio:sfx', { name: 'alarm' });

    if (!state.getFlag('notreDame.relayAlphaDown')) {
      this.host.spawnEnemy('crypt_zealot_n', 'ens_zealot', 1185, 225);
      this.host.spawnEnemy('crypt_psymage_n', 'ens_psymage', 1350, 355);
    }
    if (!state.getFlag('notreDame.relayBetaDown')) {
      this.host.spawnEnemy('crypt_breacher_s', 'ens_breacher', 1185, 915);
      this.host.spawnEnemy('crypt_heavy_s', 'ens_heavy', 1350, 1020);
    }

    if (this.host.getEnemies().length === 0) {
      state.setFlag('notreDame.cryptCleared', true);
      this.host.setPhase('explore');
    }
    this.host.refreshHUD();
  }

  private setupSanctuaryZone(): void {
    const { state } = this.host;
    this.createZoneFxRenderer('notre_dame_sanctuary');
    this.syncZoneParty('notre_dame_sanctuary');

    if (state.getFlag('notreDame.c208DuelActive')) {
      this.beginC208UnwinnableDuel();
      return;
    }

    if (state.getFlag('notreDame.bossActive')) {
      this.startVercingetorixBossFight();
      return;
    }

    this.host.setPhase('explore');
    eventBus.emit('audio:mode', { mode: 'notre_dame_siege' });
  }

  // =========================================================================
  // INTERACTABLE & STORY CALLBACK HANDLERS
  // =========================================================================

  private handleUnlockCloister(withScanner: boolean): void {
    const { state } = this.host;
    state.setFlag('notreDame.cloisterUnlocked', true);
    state.setFlag('notreDame.cloisterScannerUsed', withScanner);
    if (withScanner) {
      state.addStims(1);
    }
    eventBus.emit('toast:show', {
      text: withScanner
        ? 'CLOISTER GRATE SLICED (+1 STIM RECOVERED)'
        : 'SOUTH CLOISTER FLANK UNLOCKED',
      color: '#00f0ff',
    });
    this.host.rebuildZoneWallsAndProps();
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleLootDropCrate(): void {
    const { state } = this.host;
    if (state.getFlag('notreDame.dropCrateLooted')) return;
    state.setFlag('notreDame.dropCrateLooted', true);
    state.addStims(1);
    this.refillUnlockedAmmo();
    eventBus.emit('toast:show', {
      text: 'RESUPPLIED: FULL MAGS & +1 STIM',
      color: '#38bdf8',
    });
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleInspectBanner(): void {
    const { state } = this.host;
    if (state.addEvidence('ep7_cathedral_siege')) {
      eventBus.emit('toast:show', {
        text: 'CLUE LOGGED: ENS CATHEDRAL LOCKDOWN',
        color: '#c084fc',
      });
    }
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleLootNaveMeds(): void {
    const { state } = this.host;
    if (state.getFlag('notreDame.naveSupplyLooted')) return;
    state.setFlag('notreDame.naveSupplyLooted', true);
    state.addStims(2);
    this.refillUnlockedAmmo();
    eventBus.emit('toast:show', {
      text: 'RECOVERED +2 NANO-STIMS & SPARE AMMO',
      color: '#33ff88',
    });
    this.host.rebuildZoneWallsAndProps();
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleUnlockCryptArmory(withScanner: boolean): void {
    const { state } = this.host;
    state.setFlag('notreDame.armoryUnlocked', true);
    eventBus.emit('toast:show', {
      text: withScanner
        ? 'TECHSCANNER BYPASS: CRYPT ARMORY OPEN'
        : 'CRYPT ARMORY SHUTTER UNLOCKED',
      color: '#00f0ff',
    });
    this.host.rebuildZoneWallsAndProps();
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleLootRailCarbine(): void {
    const { state } = this.host;
    if (state.getFlag('notreDame.railCarbineLooted')) return;
    state.setFlag('notreDame.railCarbineLooted', true);
    state.unlockWeapon('rail_carbine_m88', 10);
    state.getPlayer().ammo.rail_carbine_m88 = 10;
    state.addStims(2);
    this.refillUnlockedAmmo();
    eventBus.emit('toast:show', {
      text: 'WEAPON UNLOCKED: M-88 RAIL-CARBINE [6] +2 STIMS!',
      color: '#00f0ff',
    });
    this.host.rebuildZoneWallsAndProps();
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleDestroyRelay(which: 'alpha' | 'beta'): void {
    const { state } = this.host;
    const key = which === 'alpha' ? 'notreDame.relayAlphaDown' : 'notreDame.relayBetaDown';
    if (state.getFlag(key)) return;
    state.setFlag(key, true);

    const pos = which === 'alpha' ? { x: 1455, y: 285 } : { x: 1455, y: 975 };
    this.host.combat.shake(0.01, 180);
    this.host.combat.spawnSparks(pos.x, pos.y, 0xc084fc, 20, 240);
    this.host.combat.spawnDecal(pos.x, pos.y, 'fx_scorch');

    if (isChoirGateReadyToOpen(state)) {
      state.setFlag('notreDame.choirGateOpen', true);
      eventBus.emit('audio:sfx', { name: 'door' });
      eventBus.emit('toast:show', {
        text: 'BOTH RELAYS DESTROYED — CHOIR GATE UNLOCKED UPSTAIRS!',
        color: '#33ff88',
      });
    } else {
      eventBus.emit('toast:show', {
        text: `SHROUD RELAY DESTROYED (${getCryptRelaysDestroyedCount(state)}/2)`,
        color: '#c084fc',
      });
    }

    this.host.rebuildZoneWallsAndProps();
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  // =========================================================================
  // HIGH ALTAR VERBATIM CONFRONTATION, BOSS FIGHT & AIRLINER HIJACK RESCUE
  // =========================================================================

  private triggerVercingetorixConfrontation(): void {
    const { state, dialogue, cutscene } = this.host;
    if (state.getFlag('notreDame.vercConfronted')) return;
    state.setFlag('notreDame.vercConfronted', true);
    state.addEvidence('ep7_athena_shroud_nature');

    this.host.getPlayer().setPosition(760, 580);
    const allies = this.host.getPartyAllies();
    allies.get('marcus')?.setPosition(720, 510);
    allies.get('skye')?.setPosition(690, 645);
    allies.get('houston')?.setPosition(745, 625);
    this.host.saveManager.save(state.serialize());

    let started = false;
    const openTalk = () => {
      if (started) return;
      started = true;
      this.host.setCameraOverride(955, 580);
      dialogue.enqueue(buildVercingetorixConfrontationDialogue(this.callbacks));
    };

    cutscene.start(
      [
        {
          durationSec: 0.45,
          onUpdate: (_dt, _el, progress) => {
            this.host.setCameraOverride(Phaser.Math.Linear(760, 955, progress), 580);
          },
        },
      ],
      openTalk,
      openTalk,
    );
  }

  private startVercingetorixBossFight(): void {
    const { state } = this.host;
    this.host.clearCameraOverride();
    state.setFlag('notreDame.bossActive', true);
    state.setFlag('notreDame.consoleWestSevered', false);
    state.setFlag('notreDame.consoleEastSevered', false);
    state.setFlag('notreDame.airlinerSaved', false);
    this.airlinerSecondsLeft = AIRLINER_HIJACK_DURATION_SEC;
    this.vercPhase2Triggered = false;
    this.postVercTriggered = false;

    state.snapshotCheckpoint();
    this.host.saveManager.save(state.serialize());

    this.host.clearEnemies();
    this.syncZoneParty('notre_dame_sanctuary');

    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'boss_vercingetorix' });
    eventBus.emit('audio:sfx', { name: 'boss_phase' });

    this.host.spawnEnemy(
      'vercingetorix_boss',
      'vercingetorix_boss',
      VERC_BOSS_POS.x,
      VERC_BOSS_POS.y,
    );
    this.host.spawnEnemy('sanctuary_zealot_n', 'ens_zealot', 960, 360);
    this.host.spawnEnemy('sanctuary_zealot_s', 'ens_zealot', 960, 800);

    this.host.combat.spawnFloatingText(
      VERC_BOSS_POS.x,
      VERC_BOSS_POS.y - 44,
      'SEVER BOTH CONSOLES TO SAVE THE AIRLINER!',
      '#00f0ff',
    );
    this.host.refreshHUD();
  }

  private handleSeverHijackConsole(which: 'west' | 'east'): void {
    const { state, dialogue } = this.host;
    const flag =
      which === 'west' ? 'notreDame.consoleWestSevered' : 'notreDame.consoleEastSevered';
    if (state.getFlag(flag)) return;
    state.setFlag(flag, true);

    const pos = which === 'west' ? { x: 760, y: 210 } : { x: 1140, y: 945 };
    eventBus.emit('audio:sfx', { name: 'console_hack' });
    this.host.combat.shake(0.009, 150);
    this.host.combat.spawnSparks(pos.x, pos.y, 0x00f0ff, 20, 220);
    this.host.combat.spawnDecal(pos.x, pos.y, 'fx_scorch');

    const count = getHijackConsolesSeveredCount(state);
    if (count >= 2) {
      state.setFlag('notreDame.airlinerSaved', true);
      state.addEvidence('ep7_airliner_saved');
      this.host.combat.spawnFloatingText(
        pos.x,
        pos.y - 32,
        'ATHENA LINK SEVERED — AIRLINER SAVED!',
        '#33ff88',
      );
      eventBus.emit('toast:show', {
        text: 'BOTH CONSOLES SEVERED — GERMAN AIRLINER & PARLIAMENT SAVED!',
        color: '#33ff88',
      });
      this.host.saveManager.save(state.serialize());
      this.host.refreshHUD();

      const boss = this.findVercingetorixBoss();
      const shouldFinishAfter = !boss || !boss.alive || boss.hp <= boss.maxHp * 0.18;
      const radioNodes = buildAirlinerSavedDialogue();
      if (shouldFinishAfter && radioNodes.length > 0) {
        radioNodes[radioNodes.length - 1].onDone = () =>
          this.triggerPostVercingetorixSequence();
      }
      dialogue.enqueue(radioNodes);
    } else {
      this.host.combat.spawnFloatingText(
        pos.x,
        pos.y - 32,
        `HIJACK CONSOLE SEVERED (${count}/2)`,
        '#00f0ff',
      );
      eventBus.emit('toast:show', {
        text: `ATHENA HIJACK LINK SEVERED (${count}/2) — HIT THE SECOND CONSOLE!`,
        color: '#00f0ff',
      });
      this.host.saveManager.save(state.serialize());
      this.host.refreshHUD();
    }
  }

  private handleAirlinerCountdownExpired(): void {
    const { state } = this.host;
    state.getPlayer().hp = 0;
    this.host.setPhase('dead');
    eventBus.emit('audio:sfx', { name: 'explosion_massive' });
    this.host.combat.shake(0.018, 300);
    this.host.refreshHUD();
    eventBus.emit('modal:open', { id: 'death' });
  }

  // =========================================================================
  // REVAMPED POST-VERCINGETORIX SEQUENCE:
  //   1) Post-Fight Verc Monologue -> Plasma C208 -> Decapitation -> Mitch Cutoff -> "I know."
  //   2) 30-Second Unwinnable Bullet-Deflecting Duel
  //   3) Houston Skewer & Emergency Stimpack Cutscene
  //   4) Full 3-Zone Half-Speed Drag Chase (Sanctuary -> Nave -> Plaza -> Pont au Double)
  // =========================================================================

  private triggerPostVercingetorixSequence(): void {
    if (this.postVercTriggered) return;
    this.postVercTriggered = true;

    const { state, combat, cutscene, dialogue } = this.host;
    state.setFlag('notreDame.bossActive', false);
    combat.clearTransient();
    this.host.clearEnemies();
    this.host.setPhase('cutscene');

    // Stage the crew facing beaten Vercingetorix near the High Altar
    this.host.getPlayer().setPosition(760, 580);
    this.syncSanctuaryClimaxActors(true, false);

    let finished = false;
    const openPostFight = () => {
      if (finished) return;
      finished = true;
      this.host.setCameraOverride(955, 580);
      this.host.setPhase('explore');
      dialogue.enqueue(buildPostVercingetorixClimaxDialogue(this.callbacks));
    };

    cutscene.start(
      [
        {
          durationSec: 0.6,
          onStart: () => {
            this.host.combat.shake(0.01, 180);
            this.host.combat.spawnSparks(VERC_BOSS_POS.x, VERC_BOSS_POS.y, 0xc084fc, 16, 200);
          },
          onUpdate: (_dt, _el, progress) => {
            this.host.setCameraOverride(Phaser.Math.Linear(760, 955, progress), 580);
          },
        },
      ],
      openPostFight,
      openPostFight,
    );
  }

  private handleVercStandUpGlowing(): void {
    this.host.combat.shake(0.008, 160);
    this.host.combat.spawnSparks(VERC_BOSS_POS.x, VERC_BOSS_POS.y, 0xc84bff, 22, 210);
  }

  private handleC208PlasmaArrive(): void {
    this.host.combat.shake(0.015, 280);
    this.host.combat.spawnSparks(C208_TELEPORT_POS.x, C208_TELEPORT_POS.y, 0x00f0ff, 26, 250);
    this.host.combat.spawnSparks(C208_TELEPORT_POS.x, C208_TELEPORT_POS.y, 0xc84bff, 18, 220);

    if (typeof this.host.scene.add?.circle === 'function') {
      const ring = this.host.scene.add
        .circle(C208_TELEPORT_POS.x, C208_TELEPORT_POS.y, 18, 0x00f0ff, 0.45)
        .setDepth(52);
      ring.setStrokeStyle?.(4, 0xc84bff, 0.95);
      this.host.scene.tweens?.add?.({
        targets: ring,
        scale: 5.5,
        alpha: 0,
        duration: 520,
        onComplete: () => ring.destroy(),
      });
    }

    // Spawn unmasked C208 kneeling in the plasma ring as Vercingetorix lunges forward!
    this.syncSanctuaryClimaxActors(true, true);
    this.host.getPartyAllies().get('npc_vercingetorix')?.setPosition(1008, 580);
  }

  private handleC208ExecuteVercingetorix(): void {
    const { state, combat } = this.host;
    state.setFlag('notreDame.vercExecuted', true);
    combat.shake(0.014, 220);
    combat.spawnSparks(1008, 580, 0x00f0ff, 24, 260);
    combat.spawnSparks(1008, 580, 0xd946ef, 18, 220);
    combat.spawnDecal(1008, 580, 'fx_blood');
    combat.spawnDecal(1008, 580, 'fx_scorch');

    // Remove Vercingetorix immediately as twin blades lock across his neck
    this.syncSanctuaryClimaxActors(false, true);
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleMitchPlaneExplode(): void {
    const { state } = this.host;
    state.setFlag('notreDame.mitchLost', true);
    state.addEvidence('ep7_mitch_last_call');
    this.host.combat.shake(0.018, 320);
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private beginC208UnwinnableDuel(): void {
    const { state } = this.host;
    this.host.clearCameraOverride();
    this.host.getPlayer()?.setDragMode?.(false);

    state.setFlag('notreDame.c208DuelActive', true);
    state.setFlag('notreDame.draggingHouston', false);
    this.duelSecondsLeft = C208_DUEL_DURATION_SEC;
    this.skewerTriggered = false;

    const player = this.host.getPlayer();
    player.setPosition(745, 580);

    // Snapshot checkpoint right before the 30-second survival duel
    state.snapshotCheckpoint();
    this.host.saveManager.save(state.serialize());

    this.host.clearEnemies();
    this.syncZoneParty('notre_dame_sanctuary');
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'c208_pursuit' });
    eventBus.emit('audio:sfx', { name: 'katana_slash' });

    const hunter = this.host.spawnEnemy('c208_hunter', 'c208_hunter', 1040, 580);
    hunter.setPursuitTuning?.(0.95, 1.0);

    this.host.combat.spawnFloatingText(
      player.x,
      player.y - 36,
      'UNWINNABLE — SURVIVE 30 SECONDS!',
      '#00f0ff',
    );
    eventBus.emit('toast:show', {
      text: 'C208 DEFLECTS EVERY SHOT — DODGE & SURVIVE 30 SECONDS!',
      color: '#ff2a4b',
    });
    this.host.refreshHUD();
  }

  private triggerHoustonSkewerCutscene(): void {
    if (this.skewerTriggered) return;
    this.skewerTriggered = true;

    const { state, combat, dialogue } = this.host;
    state.setFlag('notreDame.c208DuelActive', false);
    combat.clearTransient();
    this.host.clearEnemies();
    this.host.setPhase('explore');

    // Stage crew around Houston for the skewer & stimpack rescue cutscene
    this.host.getPlayer().setPosition(760, 580);
    this.syncSanctuaryClimaxActors(false, true);
    const allies = this.host.getPartyAllies();
    allies.get('houston')?.setPosition(HOUSTON_SKEWER_POS.x, HOUSTON_SKEWER_POS.y);
    allies.get('marcus')?.setPosition(710, 485);
    allies.get('skye')?.setPosition(710, 675);
    allies.get('npc_c208')?.setPosition(895, 580);
    this.host.setCameraOverride(740, 580);

    this.host.saveManager.save(state.serialize());
    dialogue.enqueue(buildHoustonSkewerRescueDialogue(this.callbacks));
  }

  private handleC208SkewerHouston(): void {
    const { state, combat } = this.host;
    state.setPartyStatus(
      'houston',
      'injured',
      'Skewered by C208 inside Notre Dame — barely stabilized via emergency Nano-Stim.',
    );

    const allies = this.host.getPartyAllies();
    allies.get('npc_c208')?.setPosition(HOUSTON_SKEWER_POS.x + 28, HOUSTON_SKEWER_POS.y - 12);
    allies.get('houston')?.setKO?.(true);

    combat.shake(0.018, 280);
    combat.spawnSparks(HOUSTON_SKEWER_POS.x, HOUSTON_SKEWER_POS.y, 0xff2a4b, 26, 230);
    combat.spawnSparks(HOUSTON_SKEWER_POS.x, HOUSTON_SKEWER_POS.y, 0x00f0ff, 14, 210);
    combat.spawnDecal(HOUSTON_SKEWER_POS.x, HOUSTON_SKEWER_POS.y, 'fx_blood');
    this.host.refreshHUD();
  }

  private handlePliskinStimHouston(): void {
    const { combat } = this.host;
    this.host.getPlayer().setPosition(HOUSTON_SKEWER_POS.x + 26, HOUSTON_SKEWER_POS.y);
    const allies = this.host.getPartyAllies();
    // Marcus & Skye draw C208 back east toward the altar while Pliskin stims Houston!
    allies.get('npc_c208')?.setPosition(995, 520);
    allies.get('marcus')?.setPosition(850, 470);
    allies.get('skye')?.setPosition(850, 645);

    combat.spawnSparks(HOUSTON_SKEWER_POS.x, HOUSTON_SKEWER_POS.y, 0x33ff88, 20, 175);
    if (typeof this.host.scene.add?.circle === 'function') {
      const ring = this.host.scene.add
        .circle(HOUSTON_SKEWER_POS.x, HOUSTON_SKEWER_POS.y, 12, 0x33ff88, 0.35)
        .setDepth(52);
      ring.setStrokeStyle?.(3, 0x33ff88, 0.95);
      this.host.scene.tweens?.add?.({
        targets: ring,
        scale: 3.4,
        alpha: 0,
        duration: 420,
        onComplete: () => ring.destroy(),
      });
    }
  }

  private beginHoustonDragEscape(): void {
    const { state } = this.host;
    this.host.clearCameraOverride();

    // ENS scatters across the cathedral once Vercingetorix falls; clear outer portals for reverse drag!
    state.setFlag('notreDame.draggingHouston', true);
    state.setFlag('notreDame.choirGateOpen', true);
    state.setFlag('notreDame.plazaCleared', true);
    state.setFlag('notreDame.plazaTurretDown', true);

    const player = this.host.getPlayer();
    player.setPosition(620, 580);
    player.setDragMode?.(true);

    // Snapshot checkpoint at start of Sanctuary drag leg
    state.snapshotCheckpoint();
    this.host.saveManager.save(state.serialize());

    this.setupDragChaseForZone('notre_dame_sanctuary');
    this.host.rebuildZoneWallsAndProps();

    this.host.combat.spawnFloatingText(
      player.x,
      player.y - 36,
      'SPEED HALVED — DRAG HOUSTON WEST!',
      '#fbbf24',
    );
    eventBus.emit('toast:show', {
      text: 'DRAGGING HOUSTON (HALF SPEED) — RETREAT WEST OUT OF NOTRE DAME!',
      color: '#fbbf24',
    });
    this.host.refreshHUD();
  }

  private setupDragChaseForZone(zoneId: string): void {
    const { state } = this.host;
    const player = this.host.getPlayer();

    // If resuming from a save (which initially places Pliskin at the west defaultSpawn),
    // reposition Pliskin to the east drag-entry of this zone so he doesn't auto-exit west!
    if (zoneId === 'notre_dame_sanctuary' && player.x < 300) {
      player.setPosition(630, 580);
    } else if (zoneId === 'notre_dame_nave' && player.x < 1000) {
      player.setPosition(1835, 750);
    } else if (zoneId === 'notre_dame_plaza' && player.x < 1000) {
      player.setPosition(1845, 700);
    }

    player.setDragMode?.(true);

    this.host.clearEnemies();
    this.host.setTurret(null);
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'c208_pursuit' });

    // Snapshot checkpoint upon entering each new escape zone so flatlining stays fair!
    state.snapshotCheckpoint();
    this.host.saveManager.save(state.serialize());

    // Position rear-guard Marcus & Skye + injured Houston anchored beside Pliskin
    const marcusPos =
      zoneId === 'notre_dame_sanctuary'
        ? { x: 800, y: 470 }
        : zoneId === 'notre_dame_nave'
          ? { x: 1120, y: 585 }
          : { x: 1180, y: 560 };
    const skyePos =
      zoneId === 'notre_dame_sanctuary'
        ? { x: 800, y: 690 }
        : zoneId === 'notre_dame_nave'
          ? { x: 1120, y: 915 }
          : { x: 1180, y: 840 };

    const spawns: PartySpawnConfig[] = [
      { id: 'marcus', x: marcusPos.x, y: marcusPos.y, angle: 0 },
      { id: 'skye', x: skyePos.x, y: skyePos.y, angle: 0 },
      {
        id: 'houston',
        x: player.x + 16,
        y: player.y + 12,
        angle: Math.PI,
        ko: true,
        customProfile: {
          name: 'Houston [INJURED]',
          accentColor: '#ff2a4b',
          accentHex: 0xff2a4b,
          textureKey: 'char_houston_ko',
          combatCapable: false,
        },
      },
    ];
    this.host.syncPartyAllies(spawns);

    // Spawn stalking C208 behind Pliskin (paced at 0.59x = ~130 px/s: slightly faster than
    // Pliskin's 117.5 px/s drag walk, forcing well-timed heave-dashes [~151 px/s] to escape!)
    const hunterStart =
      zoneId === 'notre_dame_sanctuary'
        ? { x: 950, y: 580 }
        : zoneId === 'notre_dame_nave'
          ? { x: 2050, y: 750 }
          : { x: 2110, y: 700 };

    const hunter = this.host.spawnEnemy(
      `c208_hunter_${zoneId}`,
      'c208_hunter',
      hunterStart.x,
      hunterStart.y,
    );
    hunter.setPursuitTuning?.(0.59, 1.35);
  }

  private updateHoustonDragChase(dt: number, zoneId: string): void {
    const player = this.host.getPlayer();

    // Keep bleeding Houston visually hauled right over Pliskin's shoulder
    const houstonAlly = this.host.getPartyAllies().get('houston');
    houstonAlly?.setPosition(player.x + 16, player.y + 12);

    // Subtle blood trail as Pliskin drags Houston west
    this.bloodDripTimer -= dt;
    if (this.bloodDripTimer <= 0) {
      this.bloodDripTimer = 1.05;
      this.host.combat.spawnDecal(player.x + 12, player.y + 10, 'fx_blood');
    }

    if (this.zoneEscapeTransitioning || this.bridgeEscapeTriggered) return;

    // Seamless auto-proximity west transitions back out the exact path entered!
    if (
      zoneId === 'notre_dame_sanctuary' &&
      player.x <= 135 &&
      Math.abs(player.y - SANCTUARY_WEST_EXIT.y) <= 145
    ) {
      this.advanceDragToNave();
    } else if (
      zoneId === 'notre_dame_nave' &&
      player.x <= 135 &&
      Math.abs(player.y - NAVE_WEST_EXIT.y) <= 155
    ) {
      this.advanceDragToPlaza();
    } else if (
      zoneId === 'notre_dame_plaza' &&
      player.x <= 460 &&
      Math.abs(player.y - BRIDGE_ESCAPE_POS.y) <= 215
    ) {
      this.triggerPontAuDoubleEscape();
    }
  }

  private advanceDragToNave(): void {
    if (this.zoneEscapeTransitioning) return;
    this.zoneEscapeTransitioning = true;
    this.host.combat.clearTransient();
    this.host.clearEnemies();
    this.host.transitionZone('notre_dame_nave', 1835, 750);
  }

  private advanceDragToPlaza(): void {
    if (this.zoneEscapeTransitioning) return;
    this.zoneEscapeTransitioning = true;
    this.host.combat.clearTransient();
    this.host.clearEnemies();
    this.host.transitionZone('notre_dame_plaza', 1845, 700);
  }

  private triggerPontAuDoubleEscape(): void {
    if (this.bridgeEscapeTriggered) return;
    this.bridgeEscapeTriggered = true;

    const { state, combat, dialogue } = this.host;
    state.setFlag('notreDame.draggingHouston', false);
    this.host.getPlayer()?.setDragMode?.(false);
    combat.clearTransient();
    this.host.clearEnemies();
    this.host.setPhase('explore');

    combat.shake(0.016, 260);
    combat.spawnSparks(BRIDGE_ESCAPE_POS.x + 120, BRIDGE_ESCAPE_POS.y, 0xffffff, 26, 240);
    combat.spawnSparks(BRIDGE_ESCAPE_POS.x + 120, BRIDGE_ESCAPE_POS.y, 0xff5a1f, 22, 220);

    dialogue.enqueue(buildBridgeEscapeDialogue(this.callbacks));
  }

  private launchAct1FinaleCinematic(): void {
    const { state } = this.host;
    this.host.getPlayer()?.setDragMode?.(false);
    state.addEvidence('ep7_hades_lifeline');
    state.setFlag('notreDame.completed', true);
    state.setFlag('notreDame.pendingVictoryModal', true);
    state.markLevelCompleted('act1_notre_dame');
    this.host.saveManager.save(state.serialize());

    eventBus.emit('scene:launch-cinematic', {
      cinematicId: 'ep7_act1_finale',
      nextLevelId: 'act1_notre_dame',
      preserveState: true,
    });
  }

  // =========================================================================
  // PARTY STAGING, HELPERS & ANIMATED SANCTUARY / DRAG BEACON VFX
  // =========================================================================

  private findVercingetorixBoss(): Enemy | undefined {
    return this.host
      .getEnemies()
      .find((e) => e.alive && e.spec.type === 'vercingetorix_boss');
  }

  private refillUnlockedAmmo(): void {
    const p = this.host.state.getPlayer();
    p.ammo.pistol_9mm = 12;
    if (p.unlockedWeapons.includes('ens_shotgun')) p.ammo.ens_shotgun = Math.max(p.ammo.ens_shotgun ?? 0, 6);
    if (p.unlockedWeapons.includes('smg_tech_assault')) p.ammo.smg_tech_assault = 25;
    if (p.unlockedWeapons.includes('rifle_fn_ral')) p.ammo.rifle_fn_ral = 20;
    if (p.unlockedWeapons.includes('rail_carbine_m88')) p.ammo.rail_carbine_m88 = 10;
  }

  private syncZoneParty(zoneId: string): void {
    const { state } = this.host;
    const spawns: PartySpawnConfig[] = [];

    if (zoneId === 'notre_dame_plaza') {
      spawns.push(
        { id: 'marcus', x: 295, y: 650, angle: 0 },
        { id: 'skye', x: 265, y: 745, angle: 0 },
        { id: 'houston', x: 325, y: 720, angle: 0 },
        {
          id: 'npc_rayner',
          x: 215,
          y: 615,
          angle: 0.25,
          customProfile: {
            name: 'Rayner',
            accentColor: '#ff2a4b',
            accentHex: 0xff2a4b,
            textureKey: 'char_rayner',
            combatCapable: false,
          },
        },
      );
    } else if (zoneId === 'notre_dame_nave') {
      spawns.push(
        { id: 'marcus', x: 280, y: 685, angle: 0 },
        { id: 'skye', x: 245, y: 810, angle: 0 },
        { id: 'houston', x: 315, y: 775, angle: 0 },
      );
    } else if (zoneId === 'notre_dame_crypt') {
      spawns.push(
        { id: 'marcus', x: 300, y: 580, angle: 0 },
        { id: 'skye', x: 270, y: 685, angle: 0 },
        { id: 'houston', x: 335, y: 645, angle: 0 },
      );
    } else if (zoneId === 'notre_dame_sanctuary') {
      const dueling = Boolean(state.getFlag('notreDame.c208DuelActive'));
      spawns.push(
        { id: 'marcus', x: dueling ? 610 : 270, y: 495, angle: 0 },
        { id: 'skye', x: dueling ? 590 : 240, y: 665, angle: 0 },
        { id: 'houston', x: dueling ? 640 : 300, y: 615, angle: 0 },
      );

      if (
        !state.getFlag('notreDame.bossActive') &&
        !state.getFlag('notreDame.vercExecuted') &&
        !dueling
      ) {
        spawns.push({
          id: 'npc_vercingetorix',
          x: VERC_BOSS_POS.x,
          y: VERC_BOSS_POS.y,
          angle: Math.PI,
          customProfile: {
            name: 'Vercingetorix',
            accentColor: '#c084fc',
            accentHex: 0xc084fc,
            textureKey: 'char_vercingetorix',
            combatCapable: false,
          },
        });
      }
    }

    this.host.syncPartyAllies(spawns);
  }

  private syncSanctuaryClimaxActors(showVerc: boolean, showC208: boolean): void {
    const spawns: PartySpawnConfig[] = [
      { id: 'marcus', x: 710, y: 495, angle: 0 },
      { id: 'skye', x: 690, y: 665, angle: 0 },
      { id: 'houston', x: HOUSTON_SKEWER_POS.x, y: HOUSTON_SKEWER_POS.y, angle: 0 },
    ];
    if (showVerc) {
      spawns.push({
        id: 'npc_vercingetorix',
        x: VERC_BOSS_POS.x,
        y: VERC_BOSS_POS.y,
        angle: Math.PI,
        customProfile: {
          name: 'Vercingetorix',
          accentColor: '#c084fc',
          accentHex: 0xc084fc,
          textureKey: 'char_vercingetorix',
          combatCapable: false,
        },
      });
    }
    if (showC208) {
      spawns.push({
        id: 'npc_c208',
        x: C208_TELEPORT_POS.x,
        y: C208_TELEPORT_POS.y,
        angle: Math.PI,
        customProfile: {
          name: 'C208',
          accentColor: '#00f0ff',
          accentHex: 0x00f0ff,
          textureKey: 'char_c208_unmasked',
          combatCapable: false,
        },
      });
    }
    this.host.syncPartyAllies(spawns);
  }

  private createZoneFxRenderer(zoneId: string): void {
    const { scene } = this.host;
    if (typeof scene.add?.graphics !== 'function') return;

    this.zoneFxGfx = scene.add.graphics().setDepth(18);
    this.transientObjects.push(this.zoneFxGfx);
    this.renderZoneFx(zoneId);

    if (typeof scene.events?.on === 'function') {
      this.tickHandler = (_time: number, deltaMs: number) => {
        if (this.host.getZoneId() !== zoneId) return;
        this.animTime += Math.min(0.05, deltaMs / 1000);
        this.renderZoneFx(zoneId);
      };
      scene.events.on('update', this.tickHandler);
    }
  }

  private renderZoneFx(zoneId: string): void {
    const g = this.zoneFxGfx;
    if (!g) return;
    const { state } = this.host;
    g.clear();

    const pulse = 0.45 + 0.45 * Math.sin(this.animTime * 4.2);

    if (zoneId === 'notre_dame_sanctuary') {
      const westDown = Boolean(state.getFlag('notreDame.consoleWestSevered'));
      const eastDown = Boolean(state.getFlag('notreDame.consoleEastSevered'));

      g.lineStyle(3, westDown ? 0x334155 : 0x00f0ff, westDown ? 0.35 : 0.45 + pulse * 0.45);
      g.lineBetween(1180, 550, 760, 210);
      g.lineStyle(3, eastDown ? 0x334155 : 0x00f0ff, eastDown ? 0.35 : 0.45 + pulse * 0.45);
      g.lineBetween(1180, 610, 1140, 945);

      if (!state.getFlag('notreDame.vercExecuted')) {
        g.lineStyle(2, 0xc84bff, 0.3 + pulse * 0.4);
        g.strokeCircle(1185, 580, 130 + Math.sin(this.animTime * 2.5) * 6);
      }
    }

    // Fiery amber-orange west-exit guide beacons during the 3-zone Houston drag chase!
    if (state.getFlag('notreDame.draggingHouston')) {
      const flare = 0.55 + 0.45 * Math.sin(this.animTime * 8.5);
      const target =
        zoneId === 'notre_dame_sanctuary'
          ? SANCTUARY_WEST_EXIT
          : zoneId === 'notre_dame_nave'
            ? NAVE_WEST_EXIT
            : BRIDGE_ESCAPE_POS;

      g.lineStyle(4, 0xfbbf24, flare);
      g.strokeCircle(target.x, target.y, 44 + flare * 18);
      g.fillStyle(0xff5a1f, 0.18 * flare);
      g.fillCircle(target.x, target.y, 50);
    }
  }

  private cleanupVisuals(): void {
    if (this.tickHandler && typeof this.host.scene.events?.off === 'function') {
      this.host.scene.events.off('update', this.tickHandler);
    }
    this.tickHandler = null;
    for (const obj of this.transientObjects) {
      if (obj && typeof obj.destroy === 'function') {
        obj.destroy();
      }
    }
    this.transientObjects = [];
    this.zoneFxGfx = null;
  }
}
