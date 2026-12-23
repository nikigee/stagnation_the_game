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
  buildC208TeleportClimaxDialogue,
  buildCloisterGrateDialogue,
  buildContextualMitchCodec,
  buildCryptArmoryLockDialogue,
  buildDropCrateDialogue,
  buildEnsBannerDialogue,
  buildEscapeBreachDialogue,
  buildEuCordonDialogue,
  buildLockedChoirGateDialogue,
  buildMitchInFlightCatchupDialogue,
  buildNaveMedsDialogue,
  buildPartyBanterDialogue,
  buildPlazaArrivalDialogue,
  buildRailCarbinePickupDialogue,
  buildRelayDestructionDialogue,
  buildShrineDialogue,
  buildVercingetorixConfrontationDialogue,
  type NotreDameDialogueCallbacks,
} from '@/data/dialogues/notreDameDialogues';
import {
  AIRLINER_HIJACK_DURATION_SEC,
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
const ESCAPE_BREACH_POS = { x: 820, y: 1068 };

export class NotreDameController implements LevelController {
  private host: LevelHostContext;
  private callbacks: NotreDameDialogueCallbacks;

  private airlinerSecondsLeft = AIRLINER_HIJACK_DURATION_SEC;
  private vercPhase2Triggered = false;
  private vercBarrierWarnCd = 0;
  private c208ClimaxTriggered = false;
  private escapeTriggered = false;
  private animTime = 0;
  private sanctuaryFxGfx: Phaser.GameObjects.Graphics | null = null;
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
      onMitchPlaneExplode: () => this.handleMitchPlaneExplode(),
      onC208ExecuteVercingetorix: () => this.handleC208ExecuteVercingetorix(),
      onBeginC208Escape: () => this.beginC208PlayableEscape(),
      onFinishEscapeBreach: () => this.launchAct1FinaleCinematic(),
    };

    this.host.scene.events?.once?.(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupVisuals();
    });
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation('act1_notre_dame', this.host.getZoneId());

    if (state.getFlag('notreDame.completed')) {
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
    this.escapeTriggered = false;

    if (state.getFlag('notreDame.completed')) {
      this.syncZoneParty(zoneId);
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      return;
    }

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

      // Live Boss Fight monitoring: Airliner Countdown, Phase 2 transition, & C208 Climax threshold!
      if (state.getFlag('notreDame.bossActive') && !this.c208ClimaxTriggered) {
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

          // Guard against killing Vercingetorix before both Hijack Consoles are severed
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

          // Climax trigger: BOTH Hijack Consoles severed + Vercingetorix <= 25% HP!
          if (consolesSaved && boss.hp <= boss.maxHp * 0.25) {
            this.triggerC208TeleportClimax();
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

      // Playable C208 Escape: trigger flash-smoke extraction on reaching the South Breach!
      if (
        state.getFlag('notreDame.c208EscapeActive') &&
        !this.escapeTriggered &&
        player.y >= 980 &&
        Math.abs(player.x - ESCAPE_BREACH_POS.x) <= 155
      ) {
        this.triggerSouthBreachEscape();
      }
    }
  }

  onPlayerFire(zoneId: string): boolean {
    const { state } = this.host;
    if (state.getFlag('notreDame.completed')) return true;

    if (
      zoneId === 'notre_dame_plaza' &&
      this.host.getPhase() === 'explore' &&
      !state.getFlag('notreDame.plazaCleared')
    ) {
      this.engagePlazaSiege();
    } else if (
      zoneId === 'notre_dame_nave' &&
      this.host.getPhase() === 'explore' &&
      !state.getFlag('notreDame.naveCleared')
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
    );
  }

  getBossBarSnapshot(): BossBarSnapshot | null {
    const { state } = this.host;
    if (this.host.getZoneId() !== 'notre_dame_sanctuary') return null;

    if (state.getFlag('notreDame.c208EscapeActive')) {
      return {
        name: 'UNMASKED ASSASSIN',
        subtitle: 'DEFLECTS BULLETS — RUN!',
        hp: 999,
        maxHp: 999,
        phase: 2,
      };
    }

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

      // North Transept Staircase down into Ossuary Crypt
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

      // East Choir Gate -> High Altar Sanctuary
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

      // Shroud Signal Relay ALPHA (allowInCombat: true so players can blitz relays!)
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

      // Shroud Signal Relay BETA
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

      // Optional Hidden ForeignLegion Crypt Armory Vault -> Slot [6] M-88 Rail-Carbine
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

      // Playable C208 Escape South Breach interactable fallback (in addition to proximity trigger)
      if (state.getFlag('notreDame.c208EscapeActive')) {
        list.push({
          id: 'escape_south_breach',
          x: ESCAPE_BREACH_POS.x,
          y: ESCAPE_BREACH_POS.y,
          radius: 120,
          label: 'ESCAPE THROUGH SOUTH BREACH!',
          badge: 'ESCAPE!',
          allowInCombat: true,
          highlightColor: 0xff5a1f,
          action: () => this.triggerSouthBreachEscape(),
        });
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
      // Safety fallback if a massive piercing railgun shot drops Vercingetorix directly to 0 after consoles saved
      if (
        enemy.spec.type === 'vercingetorix_boss' &&
        !this.c208ClimaxTriggered &&
        isAirlinerSaved(state)
      ) {
        this.triggerC208TeleportClimax();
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
    this.c208ClimaxTriggered = false;
    this.escapeTriggered = false;
    this.airlinerSecondsLeft = AIRLINER_HIJACK_DURATION_SEC;

    if (zoneId === 'notre_dame_sanctuary' && state.getFlag('notreDame.c208EscapeActive')) {
      this.host.getPlayer().setPosition(780, 560);
      this.beginC208PlayableEscape();
      return;
    }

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
        'Storming rain-lashed Cathédrale Notre-Dame de Paris at midnight, the Renegades smashed the ENS Crypt Shroud Relays, confronted Vercingetorix beneath the ruined High Altar, and severed both PROJECT: Athena Hijack Consoles in time to return manual control to German Flight 714 and save France’s Parliament. Before Vercingetorix could fall, an unmasked cybernetic assassin teleported into the sanctuary inside a sphere of blue-white plasma—triggering Detective Mitch’s frantic final warning over Codec 140.85 (“It’s Ol—”) moments before his transatlantic flight vanished in fire. Watching Notre Dame burn as ForeignLegion AVs claimed credit, Skye’s neural virus chat window flared online: netrunner Hades confirmed NanoDigital is behind everything and challenged the hunted crew to find her in Baystate City—leaving Pliskin to call Air-Rich for a no-questions-asked flight across the Atlantic.',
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
      nextLevelLabel: 'END OF ACT I — ACT II: BAYSTATE CITY (COMING NEXT)',
    };
  }

  // =========================================================================
  // ZONE SETUP & COMBAT ENCOUNTERS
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

    // Warm in-flight catch-up Codec call with Mitch right in the quiet pause after clearing the Nave!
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

    // North Relay Chamber defenders
    if (!state.getFlag('notreDame.relayAlphaDown')) {
      this.host.spawnEnemy('crypt_zealot_n', 'ens_zealot', 1185, 225);
      this.host.spawnEnemy('crypt_psymage_n', 'ens_psymage', 1350, 355);
    }
    // South Relay Chamber defenders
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
    this.createSanctuaryFxRenderer();
    this.syncZoneParty('notre_dame_sanctuary');

    if (state.getFlag('notreDame.c208EscapeActive')) {
      this.beginC208PlayableEscape();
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

    // Frame the Renegades facing Vercingetorix beside the glowing High Altar!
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
    this.c208ClimaxTriggered = false;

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

      // Check if Vercingetorix is already low enough to trigger C208 right after pilot radio!
      const boss = this.findVercingetorixBoss();
      const shouldClimaxAfter = !boss || !boss.alive || boss.hp <= boss.maxHp * 0.25;
      const radioNodes = buildAirlinerSavedDialogue();
      if (shouldClimaxAfter && radioNodes.length > 0) {
        radioNodes[radioNodes.length - 1].onDone = () => this.triggerC208TeleportClimax();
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
  // UNMASKED C208 PLASMA TELEPORTATION, MITCH CUTOFF & PLAYABLE ESCAPE
  // =========================================================================

  private triggerC208TeleportClimax(): void {
    if (this.c208ClimaxTriggered) return;
    this.c208ClimaxTriggered = true;

    const { state, combat, cutscene, dialogue } = this.host;
    state.setFlag('notreDame.bossActive', false);
    combat.clearTransient();
    this.host.clearEnemies();
    this.host.setPhase('cutscene');

    // Stage Vercingetorix staggered near the altar & unmasked C208 materializing in plasma!
    this.syncSanctuaryClimaxActors(true, true);

    let plasmaRing: Phaser.GameObjects.Arc | null = null;
    if (typeof this.host.scene.add?.circle === 'function') {
      plasmaRing = this.host.scene.add
        .circle(C208_TELEPORT_POS.x, C208_TELEPORT_POS.y, 18, 0x00f0ff, 0.42)
        .setDepth(52);
      plasmaRing.setStrokeStyle?.(4, 0xc84bff, 0.95);
    }

    let finished = false;
    const startDialogue = () => {
      if (finished) return;
      finished = true;
      plasmaRing?.destroy?.();
      this.host.clearCameraOverride();
      this.host.setPhase('explore');
      dialogue.enqueue(buildC208TeleportClimaxDialogue(this.callbacks));
    };

    cutscene.start(
      [
        {
          durationSec: 1.35,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'plasma_teleport' });
            this.host.combat.shake(0.015, 280);
            this.host.setCameraOverride(C208_TELEPORT_POS.x + 60, C208_TELEPORT_POS.y);
          },
          onUpdate: (_dt, _el, progress) => {
            if (plasmaRing) {
              const scale = progress < 0.55 ? 1 + progress * 8.5 : Math.max(0.1, (1 - progress) * 11);
              plasmaRing.setScale?.(scale);
              plasmaRing.setAlpha?.(Math.max(0, 0.9 - progress * 0.85));
            }
          },
        },
      ],
      startDialogue,
      startDialogue,
    );
  }

  private handleMitchPlaneExplode(): void {
    const { state } = this.host;
    state.setFlag('notreDame.mitchLost', true);
    state.addEvidence('ep7_mitch_last_call');
    this.host.combat.shake(0.018, 320);
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleC208ExecuteVercingetorix(): void {
    const { state, combat } = this.host;
    state.setFlag('notreDame.vercExecuted', true);
    state.setFlag('notreDame.escapeBreachOpen', true);
    combat.shake(0.014, 220);
    combat.spawnSparks(VERC_BOSS_POS.x, VERC_BOSS_POS.y, 0x00f0ff, 22, 260);
    combat.spawnSparks(VERC_BOSS_POS.x, VERC_BOSS_POS.y, 0xd946ef, 18, 220);
    combat.spawnDecal(VERC_BOSS_POS.x, VERC_BOSS_POS.y, 'fx_blood');
    combat.spawnDecal(VERC_BOSS_POS.x, VERC_BOSS_POS.y, 'fx_scorch');

    // Remove Vercingetorix actor and open the South Escape Breach!
    this.syncSanctuaryClimaxActors(false, true);
    this.host.rebuildZoneWallsAndProps();
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private beginC208PlayableEscape(): void {
    const { state } = this.host;
    state.setFlag('notreDame.c208EscapeActive', true);
    state.setFlag('notreDame.escapeBreachOpen', true);
    this.escapeTriggered = false;

    // Position Pliskin in the middle sanctuary with a fair sprint lane straight south!
    const player = this.host.getPlayer();
    player.setPosition(760, 600);

    // Snapshot checkpoint right at the start of the playable C208 escape!
    state.snapshotCheckpoint();
    this.host.saveManager.save(state.serialize());

    this.host.clearEnemies();
    this.syncZoneParty('notre_dame_sanctuary');
    this.host.rebuildZoneWallsAndProps();

    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'c208_pursuit' });
    eventBus.emit('audio:sfx', { name: 'katana_slash' });

    // Spawn unstoppable bullet-deflecting C208 Hunter back near the High Altar!
    this.host.spawnEnemy('c208_hunter', 'c208_hunter', 1080, 440);

    this.host.combat.spawnFloatingText(
      player.x,
      player.y - 36,
      'BULLETS DEFLECTED — SPRINT SOUTH TO BREACH!',
      '#ff5a1f',
    );
    eventBus.emit('toast:show', {
      text: 'UNSTOPPABLE PURSUIT — RUN & DASH SOUTH TO THE ESCAPE BREACH!',
      color: '#ff2a4b',
    });
    this.host.refreshHUD();
  }

  private triggerSouthBreachEscape(): void {
    if (this.escapeTriggered) return;
    this.escapeTriggered = true;

    const { state, combat, dialogue } = this.host;
    state.setFlag('notreDame.c208EscapeActive', false);
    combat.clearTransient();
    this.host.clearEnemies();
    this.host.setPhase('explore');

    combat.shake(0.016, 260);
    combat.spawnSparks(ESCAPE_BREACH_POS.x, ESCAPE_BREACH_POS.y - 30, 0xffffff, 24, 240);
    combat.spawnSparks(ESCAPE_BREACH_POS.x, ESCAPE_BREACH_POS.y - 30, 0xff5a1f, 20, 220);

    dialogue.enqueue(buildEscapeBreachDialogue(this.callbacks));
  }

  private launchAct1FinaleCinematic(): void {
    const { state } = this.host;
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
  // PARTY STAGING, HELPERS & ANIMATED SANCTUARY SHROUD CONDUITS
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
      const escaping = Boolean(state.getFlag('notreDame.c208EscapeActive'));
      spawns.push(
        {
          id: 'marcus',
          x: escaping ? 765 : 270,
          y: escaping ? 1052 : 515,
          angle: escaping ? -Math.PI / 2 : 0,
        },
        {
          id: 'skye',
          x: escaping ? 820 : 240,
          y: escaping ? 1068 : 645,
          angle: escaping ? -Math.PI / 2 : 0,
        },
        {
          id: 'houston',
          x: escaping ? 875 : 300,
          y: escaping ? 1052 : 600,
          angle: escaping ? -Math.PI / 2 : 0,
        },
      );

      // Show Vercingetorix waiting at the High Altar before combat begins
      if (
        !state.getFlag('notreDame.bossActive') &&
        !state.getFlag('notreDame.vercExecuted') &&
        !escaping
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
      { id: 'marcus', x: 560, y: 515, angle: 0 },
      { id: 'skye', x: 530, y: 640, angle: 0 },
      { id: 'houston', x: 590, y: 600, angle: 0 },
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
        angle: 0,
        customProfile: {
          name: '???',
          accentColor: '#00f0ff',
          accentHex: 0x00f0ff,
          textureKey: 'char_c208_unmasked',
          combatCapable: false,
        },
      });
    }
    this.host.syncPartyAllies(spawns);
  }

  private createSanctuaryFxRenderer(): void {
    const { scene } = this.host;
    if (typeof scene.add?.graphics !== 'function') return;

    this.sanctuaryFxGfx = scene.add.graphics().setDepth(18);
    this.transientObjects.push(this.sanctuaryFxGfx);
    this.renderSanctuaryConduits();

    if (typeof scene.events?.on === 'function') {
      this.tickHandler = (_time: number, deltaMs: number) => {
        if (this.host.getZoneId() !== 'notre_dame_sanctuary') return;
        this.animTime += Math.min(0.05, deltaMs / 1000);
        this.renderSanctuaryConduits();
      };
      scene.events.on('update', this.tickHandler);
    }
  }

  private renderSanctuaryConduits(): void {
    const g = this.sanctuaryFxGfx;
    if (!g) return;
    const { state } = this.host;
    g.clear();

    const pulse = 0.45 + 0.45 * Math.sin(this.animTime * 4.2);

    // Glowing Shroud-Athena conduit cables running from High Altar to West & East Hijack Consoles
    const westDown = Boolean(state.getFlag('notreDame.consoleWestSevered'));
    const eastDown = Boolean(state.getFlag('notreDame.consoleEastSevered'));

    g.lineStyle(3, westDown ? 0x334155 : 0x00f0ff, westDown ? 0.35 : 0.45 + pulse * 0.45);
    g.lineBetween(1180, 550, 760, 210);
    g.lineStyle(3, eastDown ? 0x334155 : 0x00f0ff, eastDown ? 0.35 : 0.45 + pulse * 0.45);
    g.lineBetween(1180, 610, 1140, 945);

    // Pulsing violet Shroud ritual circle around the High Altar
    if (!state.getFlag('notreDame.vercExecuted')) {
      g.lineStyle(2, 0xc84bff, 0.3 + pulse * 0.4);
      g.strokeCircle(1185, 580, 130 + Math.sin(this.animTime * 2.5) * 6);
    }

    // Fiery escape beacon arrow guiding Pliskin south during playable C208 Escape!
    if (state.getFlag('notreDame.c208EscapeActive')) {
      const flare = 0.55 + 0.45 * Math.sin(this.animTime * 9);
      g.lineStyle(4, 0xff5a1f, flare);
      g.strokeCircle(ESCAPE_BREACH_POS.x, ESCAPE_BREACH_POS.y, 48 + flare * 18);
      g.fillStyle(0xff5a1f, 0.16 * flare);
      g.fillCircle(ESCAPE_BREACH_POS.x, ESCAPE_BREACH_POS.y, 52);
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
    this.sanctuaryFxGfx = null;
  }
}
