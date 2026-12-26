import Phaser from 'phaser';
import type { EnemyType, InteractableRuntime, VictorySummaryData } from '@/core/Types';
import type { LevelController, LevelHostContext, PartySpawnConfig } from '@/levels/LevelRegistry';
import type { Enemy } from '@/entities/Enemy';
import { eventBus } from '@/core/EventBus';
import {
  buildAndroidKioskDialogue,
  buildArrivalBanterDialogue,
  buildBillboardDialogue,
  buildC208FinalSilenceDialogue,
  buildC208SilentUploadDialogue,
  buildC208StandoffDialogue,
  buildContextualMitchCodec,
  buildCurfewTerminalDialogue,
  buildGarageDoorDialogue,
  buildHammerheadEntranceCutsceneDialogue,
  buildHammerheadHologramDialogue,
  buildHotelScreamDialogue,
  buildJadeBlockerDialogue,
  buildNomadFrontConfrontationDialogue,
  buildNomadVisasDialogue,
  buildPartyBanterDialogue,
  buildPostC208ReactionDialogue,
  buildRooftopPsychoDialogue,
  buildTraumaSurvivalStartDialogue,
  buildTraumaTeamBreachDialogue,
  buildVagrantsDialogue,
  type CombatZoneDialogueCallbacks,
} from '@/data/dialogues/combatZoneDialogues';
import {
  TRAUMA_SURVIVAL_DURATION_SEC,
  canEnterHammerheadSquare,
  describeC208Standoff,
  describeShelterApproach,
  formatCountdownMMSS,
  getCombatZoneObjectiveText,
  isInsideHammerheadSquare,
} from './combatZoneRules';
import { COMBAT_ZONE_LEVEL_DEFINITION } from './combatZoneMapData';

const KOSTIKA_ARREST_NOTE =
  'Arrested by EU Police after the Suites La Rosière lobby shootout.';

const HOL_PEDESTAL_X = 2860;
const HOL_PEDESTAL_Y = 740;
const C208_X = 2770;
const C208_Y = 780;
const MAX_CONCURRENT_SURVIVAL_ENEMIES = 6;

export class CombatZoneController implements LevelController {
  private host: LevelHostContext;
  private dialogueCallbacks: CombatZoneDialogueCallbacks;

  private inHammerheadSquare = false;
  private distantGunfireTimer = 6.5;
  private holoGfx: Phaser.GameObjects.Graphics | null = null;
  private holoLabel: Phaser.GameObjects.Text | null = null;
  private holoTime = 0;
  private holoLookX = 0;
  private holoLookY = 0;
  private transientSprites: Phaser.GameObjects.GameObject[] = [];
  private droppedPistolSprite: Phaser.GameObjects.Sprite | null = null;

  // 90-second Trauma Team wave survival runtime state
  private survivalRemainingSec = TRAUMA_SURVIVAL_DURATION_SEC;
  private survivalWave = 0;
  private survivalSpawnCounter = 0;
  private survivalReplenishCooldown = 0;
  private survivalTimerText: Phaser.GameObjects.Text | null = null;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.dialogueCallbacks = {
      onLogStateOfEmergency: () => this.handleLogStateOfEmergency(),
      onHelpVagrants: (method) => this.handleHelpVagrants(method),
      onUnlockGarageDoor: () => this.handleUnlockGarageDoor(),
      onStartExteriorNomadFight: () => this.handleStartExteriorNomadFight(),
      onInspectNomadVisas: () => this.handleInspectNomadVisas(),
      onHostageIdentified: () => this.handleHostageIdentified(),
      onPullJadeBlocker: () => this.handlePullJadeBlocker(),
      onBeginSurvivalWaves: () => this.handleBeginSurvivalWaves(),
      onFinalizeTraumaBreach: () => this.handleFinalizeTraumaBreach(),
      onRevealHammerhead: () => this.handleRevealHammerhead(),
      onFocusAttentionOnC208: () => this.handleFocusAttentionOnC208(),
      onFinishHologramIntro: () => this.handleFinishHologramIntro(),
      onStartC208Disarm: (approach) => this.startC208DisarmSequence(approach),
      onContinueAfterC208Pause: () => this.continueC208UploadAndPromptVanish(),
      onC208Vanish: () => this.animateC208VanishAndReact(),
      onCompleteChapter: () => this.completeChapter(),
    };

    this.host.scene.events?.once?.(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupZoneVisuals();
    });
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation(
      'act1_combat_zone',
      state.getCurrentZoneId() || COMBAT_ZONE_LEVEL_DEFINITION.defaultZoneId,
    );

    if (state.getPartyMember('kostika').status !== 'absent') {
      state.setPartyStatus('kostika', 'absent', KOSTIKA_ARREST_NOTE);
    }

    if (state.getFlag('combatZone.jadeRescued') && !state.hasEvidence('ep4_jade_vip_card')) {
      state.addEvidence('ep4_jade_vip_card');
      this.host.saveManager.save(state.serialize());
    }

    if (state.getFlag('combatZone.pendingVictoryModal')) {
      state.setFlag('combatZone.pendingVictoryModal', false);
      this.inHammerheadSquare = false;
      this.host.setRainOverride?.(null);
      this.host.saveManager.save(state.serialize());
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
      return;
    }

    if (
      fromSave &&
      state.getFlag('combatZone.c208Disarmed') &&
      !state.getFlag('combatZone.completed') &&
      !dialogue.isOpen()
    ) {
      dialogue.enqueue(buildPostC208ReactionDialogue(this.dialogueCallbacks));
    } else if (!fromSave && !state.getFlag('combatZone.arrivalPlayed') && !dialogue.isOpen()) {
      state.setFlag('combatZone.arrivalPlayed', true);
      dialogue.enqueue(buildArrivalBanterDialogue(state));
    }

    this.host.saveManager.save(state.serialize());
  }

  onZoneEntered(zoneId: string): void {
    const { state, combat } = this.host;
    state.setCurrentLocation('act1_combat_zone', zoneId);
    this.host.setTurret(null);
    this.cleanupZoneVisuals();
    this.syncZoneParty(zoneId);

    const player = this.host.getPlayer();
    const activeEncounter = state.getFlag<string>('combatZone.activeEncounter', '');

    if (zoneId === 'combat_zone_streets') {
      this.createHammerheadHologram();

      if (state.getFlag('combatZone.completed')) {
        this.inHammerheadSquare = false;
        this.host.setRainOverride?.(null);
        this.host.setPhase('victory');
        eventBus.emit('audio:mode', { mode: 'victory' });
      } else if (
        activeEncounter === 'exterior_nomads' &&
        !state.getFlag('combatZone.exteriorNomadsDefeated')
      ) {
        this.inHammerheadSquare = false;
        this.host.setRainOverride?.(null);
        this.spawnExteriorNomads();
        this.host.setPhase('combat');
        eventBus.emit('audio:mode', { mode: 'combat' });
      } else {
        this.host.setPhase('explore');
        const inSquare =
          canEnterHammerheadSquare(state) && isInsideHammerheadSquare(player.x, player.y);
        if (inSquare) {
          this.inHammerheadSquare = true;
          eventBus.emit('audio:mode', { mode: 'c208_hologram' });
          this.host.setRainOverride?.(
            state.getFlag('combatZone.hologramMonologueDone') ? 2.1 : 1.65,
          );
        } else {
          this.inHammerheadSquare = false;
          eventBus.emit('audio:mode', { mode: 'combat_zone_ambient' });
          this.host.setRainOverride?.(null);
        }
      }
    } else if (zoneId === 'shelter_paris_east') {
      this.inHammerheadSquare = false;
      this.host.setRainOverride?.(null);

      if (state.getFlag('combatZone.completed')) {
        this.host.setPhase('victory');
        eventBus.emit('audio:mode', { mode: 'victory' });
      } else if (
        !state.getFlag('combatZone.jadeRescued') &&
        (activeEncounter === 'trauma_survival' || state.getFlag('combatZone.survivalActive'))
      ) {
        // Place Pliskin cleanly at the MRI doorway when resuming a mid-survival save
        if (player.y > 500) {
          player.setPosition(560, 195);
        }
        this.startOrResumeSurvivalState();
      } else if (
        !state.getFlag('combatZone.jadeRescued') &&
        (activeEncounter === 'shelter_nomads' || state.getFlag('combatZone.shelterAlerted')) &&
        !state.getFlag('combatZone.shelterCleared')
      ) {
        this.spawnInteriorNomads();
        this.host.setPhase('combat');
        eventBus.emit('audio:mode', { mode: 'combat' });
      } else {
        this.host.setPhase('explore');
        eventBus.emit('audio:mode', { mode: 'apartment' });
      }
    }

    combat.clearTransient();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  onUpdate(dt: number, zoneId: string): void {
    const { state, dialogue, cutscene } = this.host;
    const phase = this.host.getPhase();
    const player = this.host.getPlayer();

    if (zoneId === 'combat_zone_streets') {
      this.updateHammerheadHologram(dt, player.x, player.y);

      // Ambient distant gunfire in the Combat Zone streets
      if (
        phase === 'explore' &&
        !this.inHammerheadSquare &&
        !dialogue.isOpen() &&
        !cutscene.isActive()
      ) {
        this.distantGunfireTimer -= dt;
        if (this.distantGunfireTimer <= 0) {
          this.distantGunfireTimer = 9 + Math.random() * 6;
          eventBus.emit('audio:sfx', { name: 'distant_gunfire' });
        }
      }

      // Dynamic Eastern Square audio (Rite Of Passage.mp3) & rain override tracking
      if (!state.getFlag('combatZone.completed') && canEnterHammerheadSquare(state)) {
        const nowInSquare = isInsideHammerheadSquare(player.x, player.y);
        if (nowInSquare && !this.inHammerheadSquare) {
          this.inHammerheadSquare = true;
          eventBus.emit('audio:mode', { mode: 'c208_hologram' });
          this.host.setRainOverride?.(
            state.getFlag('combatZone.hologramMonologueDone') ? 2.1 : 1.65,
          );
        } else if (!nowInSquare && this.inHammerheadSquare) {
          this.inHammerheadSquare = false;
          eventBus.emit('audio:mode', { mode: 'combat_zone_ambient' });
          this.host.setRainOverride?.(null);
        }
      }

      if (phase === 'explore' && !dialogue.isOpen() && !cutscene.isActive()) {
        // Mandatory Hologram Lecture -> C208 Attention Cutscene on stepping into the Eastern Square
        if (
          canEnterHammerheadSquare(state) &&
          !state.getFlag('combatZone.hologramMonologueDone') &&
          !state.getFlag('combatZone.c208Disarmed') &&
          player.x >= 2545
        ) {
          this.triggerHammerheadEntranceCutscene();
          return;
        }

        // Block 2: Scripted leaping rooftop cyberpsycho silhouette spook down the dark avenue
        if (!state.getFlag('combatZone.rooftopPsychoSeen') && player.x >= 1140) {
          this.triggerRooftopPsychoScare();
          return;
        }

        // Block 3: Echoing woman's scream approaching Shelter Paris East (117 Rue de Bagnolet)
        if (
          !state.getFlag('combatZone.screamHeard') &&
          player.x >= 1460 &&
          player.y <= 1120
        ) {
          state.setFlag('combatZone.screamHeard', true);
          eventBus.emit('audio:sfx', { name: 'scream_echo' });
          this.host.combat.spawnFloatingText(2095, 220, '“AIEEE—!!”', '#e879f9');
          this.host.saveManager.save(state.serialize());
          dialogue.enqueue(buildHotelScreamDialogue());
          return;
        }

        // Auto-enter Shelter Paris East when walking through unlocked doorways
        if (
          state.getFlag('combatZone.garageUnlocked') &&
          player.x >= 1712 &&
          player.x <= 1785 &&
          player.y >= 358 &&
          player.y <= 438
        ) {
          this.enterShelterViaGarage();
          return;
        }
        if (
          state.getFlag('combatZone.frontDoorUnlocked') &&
          player.x >= 1880 &&
          player.x <= 1980 &&
          player.y >= 575 &&
          player.y <= 614
        ) {
          this.enterShelterViaFront();
          return;
        }
      }
    } else if (zoneId === 'shelter_paris_east') {
      // Active 90-second Trauma Team wave survival countdown
      if (
        phase === 'combat' &&
        !dialogue.isOpen() &&
        !cutscene.isActive() &&
        state.getFlag('combatZone.survivalActive') &&
        !state.getFlag('combatZone.jadeRescued')
      ) {
        this.updateTraumaSurvival(dt);
        return;
      }

      if (
        phase === 'explore' &&
        !dialogue.isOpen() &&
        !cutscene.isActive() &&
        !state.getFlag('combatZone.jadeRescued') &&
        !state.getFlag('combatZone.shelterAlerted')
      ) {
        const spottedInHall =
          (player.x >= 352 && player.y <= 530) || player.y <= 240;
        if (spottedInHall) {
          this.alertShelterNomads('NOMADS SPOTTED YOU! WEAPONS FREE!');
        }
      }
    }
  }

  onPlayerFire(zoneId: string): boolean {
    const { state } = this.host;
    const player = this.host.getPlayer();

    if (zoneId === 'shelter_paris_east') {
      if (
        !state.getFlag('combatZone.jadeRescued') &&
        !state.getFlag('combatZone.survivalActive') &&
        !state.getFlag('combatZone.shelterCleared') &&
        !state.getFlag('combatZone.shelterAlerted')
      ) {
        this.alertShelterNomads('GUNFIRE! INTERIOR NOMADS ALERTED!');
      }
      return false;
    }

    if (zoneId === 'combat_zone_streets') {
      const inSquareOrGate =
        isInsideHammerheadSquare(player.x, player.y) ||
        (player.x >= 2340 && player.y >= 840 && player.y <= 1080);
      if (
        canEnterHammerheadSquare(state) &&
        !state.getFlag('combatZone.c208Disarmed') &&
        inSquareOrGate
      ) {
        state.setFlag('combatZone.hammerheadRevealed', true);
        state.setFlag('combatZone.hologramMonologueDone', true);
        this.host.combat.spawnSparks(C208_X, C208_Y, 0x00f0ff, 12, 160);
        this.host.combat.spawnFloatingText(
          player.x,
          player.y - 34,
          'SHOT INTERCEPTED!',
          '#00f0ff',
        );
        this.startC208DisarmSequence('shot_intercepted');
        return true;
      }

      if (
        this.host.getPhase() === 'explore' &&
        !state.getFlag('combatZone.exteriorNomadsDefeated') &&
        !state.getFlag('combatZone.frontDoorUnlocked') &&
        Math.hypot(player.x - 1930, player.y - 665) <= 310
      ) {
        this.handleStartExteriorNomadFight();
      }
    }

    return false;
  }

  getObjectiveText(): string {
    return getCombatZoneObjectiveText(
      this.host.state,
      this.host.getPhase(),
      this.host.getZoneId(),
      this.survivalRemainingSec,
      this.survivalWave,
    );
  }

  onCallCodec(): void {
    if (this.host.dialogue.isOpen() || this.host.cutscene.isActive()) return;
    this.host.dialogue.enqueue(
      buildContextualMitchCodec(
        this.host.state,
        this.host.getPhase(),
        this.host.getZoneId(),
      ),
    );
  }

  getInteractables(zoneId: string): InteractableRuntime[] {
    const { state } = this.host;
    const phase = this.host.getPhase();
    const list: InteractableRuntime[] = [];

    if (phase === 'cutscene') {
      return list;
    }

    if (zoneId === 'shelter_paris_east') {
      // Mid-combat OR post-combat: MRI Captive / Jade's neck blocker is ALWAYS interactable until survival starts!
      if (!state.getFlag('combatZone.jadeRescued') && !state.getFlag('combatZone.survivalActive')) {
        const hostageKnown = Boolean(state.getFlag('combatZone.hostageIdentified'));
        list.push({
          id: 'remove_jade_blocker',
          x: 595,
          y: 132,
          radius: 88,
          label: hostageKnown
            ? 'PULL JADE PARKER’S NECK SIGNAL BLOCKER'
            : 'INSPECT CAPTIVE IN MRI MACHINE',
          badge: phase === 'combat' ? 'URGENT' : hostageKnown ? '90s HOLDOUT' : 'INVESTIGATE',
          allowInCombat: true,
          highlightColor: 0xff2a4b,
          action: () => {
            this.host.dialogue.enqueue(
              buildJadeBlockerDialogue(state, this.dialogueCallbacks),
            );
          },
        });
      }

      if (phase === 'combat') {
        return list;
      }

      // East Nomad Quarters: Fake VISAs, passports & ENS displacement logs
      list.push({
        id: 'inspect_nomad_visas',
        x: 935,
        y: 520,
        radius: 76,
        label: state.hasEvidence('ep4_nomad_visas')
          ? 'RE-READ NOMAD VISAS & LOGS'
          : 'INSPECT FAKE VISAS & LOGS',
        badge: state.hasEvidence('ep4_nomad_visas') ? 'LOGGED' : 'CLUE',
        highlightColor: 0x33ff88,
        action: () => {
          this.host.dialogue.enqueue(buildNomadVisasDialogue(this.dialogueCallbacks));
        },
      });

      // Exits back to Combat Zone Streets (locked during active survival since phase === 'combat' returned above)
      list.push({
        id: 'exit_garage_door',
        x: 98,
        y: 395,
        radius: 60,
        label: 'EXIT VIA WEST GARAGE DOOR',
        highlightColor: 0x33ff88,
        action: () => {
          state.setFlag('combatZone.garageUnlocked', true);
          eventBus.emit('audio:sfx', { name: 'door' });
          this.host.transitionZone('combat_zone_streets', 1645, 398);
        },
      });

      list.push({
        id: 'exit_front_door',
        x: 560,
        y: 732,
        radius: 64,
        label: 'EXIT VIA FRONT DOUBLE DOORS',
        highlightColor: 0x00f0ff,
        action: () => {
          state.setFlag('combatZone.frontDoorUnlocked', true);
          eventBus.emit('audio:sfx', { name: 'door' });
          this.host.transitionZone('combat_zone_streets', 1930, 675);
        },
      });

      return list;
    }

    // Combat Zone Streets
    if (phase === 'combat') {
      return list;
    }

    // Block 1: West EU Checkpoint Curfew Terminal (logs ep4_state_of_emergency)
    list.push({
      id: 'inspect_curfew_terminal',
      x: 355,
      y: 915,
      radius: 76,
      label: state.hasEvidence('ep4_state_of_emergency')
        ? 'REVIEW 10 PM CURFEW TERMINAL'
        : 'INSPECT EU CURFEW TERMINAL',
      badge: state.hasEvidence('ep4_state_of_emergency') ? 'LOGGED' : 'CLUE',
      highlightColor: 0x00f0ff,
      action: () => {
        this.host.dialogue.enqueue(buildCurfewTerminalDialogue(this.dialogueCallbacks));
      },
    });

    // Block 2 & Block 3: ForeignLegion & Trauma Team Billboards
    list.push({
      id: 'inspect_billboard_fl',
      x: 840,
      y: 1396,
      radius: 76,
      label: 'EXAMINE FOREIGNLEGION BILLBOARD',
      highlightColor: 0xffb000,
      action: () => {
        this.host.dialogue.enqueue(buildBillboardDialogue('fl'));
      },
    });

    list.push({
      id: 'inspect_billboard_tt',
      x: 1860,
      y: 1396,
      radius: 76,
      label: 'EXAMINE TRAUMA TEAM BILLBOARD',
      highlightColor: 0x2dd4bf,
      action: () => {
        this.host.dialogue.enqueue(buildBillboardDialogue('tt'));
      },
    });

    // Block 2: Huddled Vagrants in South Overpass Alcove
    list.push({
      id: 'talk_vagrants',
      x: 1240,
      y: 1412,
      radius: 76,
      label: 'TALK TO HUDDLED VAGRANTS',
      badge: state.getFlag('combatZone.vagrantsHelped') ? 'HELPED' : 'MERCY',
      highlightColor: 0x38bdf8,
      action: () => {
        this.host.dialogue.enqueue(buildVagrantsDialogue(state, this.dialogueCallbacks));
      },
    });

    // Block 2: Automated Robotic Kiosk with Android Clerk behind security bars
    list.push({
      id: 'talk_android_kiosk',
      x: 845,
      y: 750,
      radius: 112,
      label: 'SPEAK TO ANDROID CLERK',
      badge: 'AUTOMATED MART',
      throughGlass: true,
      highlightColor: 0x33ff88,
      action: () => {
        this.host.dialogue.enqueue(buildAndroidKioskDialogue(state));
      },
    });

    // Block 3: Shelter Paris East — Left-side Garage Door
    if (!state.getFlag('combatZone.garageUnlocked')) {
      list.push({
        id: 'hotel_garage_hack',
        x: 1676,
        y: 398,
        radius: 70,
        label: state.getFlag('grotto.techscannerLooted')
          ? 'SLICE GARAGE LOCK (TECHSCANNER)'
          : 'HACK GARAGE DOOR KEYPAD',
        badge: state.getFlag('grotto.techscannerLooted') ? 'TECHSCANNER' : 'STEALTH',
        highlightColor: 0x33ff88,
        action: () => {
          this.host.dialogue.enqueue(
            buildGarageDoorDialogue(state, this.dialogueCallbacks),
          );
        },
      });
    } else {
      list.push({
        id: 'enter_shelter_garage',
        x: 1712,
        y: 398,
        radius: 66,
        label: 'ENTER SHELTER PARIS EAST (GARAGE)',
        badge: 'STEALTH',
        highlightColor: 0x33ff88,
        action: () => this.enterShelterViaGarage(),
      });
    }

    // Block 3: Shelter Paris East — Front Double Doors / Nomad Guards
    if (
      !state.getFlag('combatZone.exteriorNomadsDefeated') &&
      !state.getFlag('combatZone.frontDoorUnlocked')
    ) {
      list.push({
        id: 'hotel_front_confront',
        x: 1930,
        y: 650,
        radius: 84,
        label: 'CONFRONT NOMAD FRONT GUARDS',
        badge: 'ASSAULT',
        highlightColor: 0xff2a4b,
        action: () => {
          this.host.dialogue.enqueue(
            buildNomadFrontConfrontationDialogue(this.dialogueCallbacks),
          );
        },
      });
    } else {
      list.push({
        id: 'enter_shelter_front',
        x: 1930,
        y: 622,
        radius: 68,
        label: 'ENTER SHELTER PARIS EAST (LOBBY)',
        highlightColor: 0x00f0ff,
        action: () => this.enterShelterViaFront(),
      });
    }

    // Block 4: Locked East Sector Security Shutter before Shelter Paris East rescue
    if (!canEnterHammerheadSquare(state)) {
      list.push({
        id: 'inspect_hammerhead_gate',
        x: 2318,
        y: 960,
        radius: 72,
        label: 'EAST SECTOR SECURITY SHUTTER',
        badge: 'LOCKED',
        highlightColor: 0xffb000,
        action: () => {
          this.host.dialogue.enqueue([
            {
              speaker: 'PLISKIN',
              portrait: 'pliskin',
              mode: 'narration',
              freq: 'EAST SHUTTER',
              text: 'Heavy security shutters seal off the eastern avenue—and somebody inside Shelter Paris East just screamed for help. Check the hotel at 117 Rue de Bagnolet first.',
            },
          ]);
        },
      });
    }

    // Block 5: Old Town Square interactables (unlocked after Jade's rescue + mandatory hologram intro)
    if (canEnterHammerheadSquare(state)) {
      if (state.getFlag('combatZone.hammerheadRevealed')) {
        list.push({
          id: 'listen_hammerhead_hologram',
          x: HOL_PEDESTAL_X,
          y: HOL_PEDESTAL_Y,
          radius: 90,
          label: 'LISTEN TO MR. DUNCAN HAMMERHEAD',
          badge: 'HOLOGRAM',
          highlightColor: 0x00f0ff,
          action: () => {
            this.host.dialogue.enqueue(buildHammerheadHologramDialogue());
          },
        });
      }

      if (state.getFlag('combatZone.hologramMonologueDone') && !state.getFlag('combatZone.c208Disarmed')) {
        list.push({
          id: 'talk_c208_poncho',
          x: C208_X,
          y: C208_Y,
          radius: 82,
          label: 'APPROACH GREY-PONCHO FIGURE',
          badge: 'OBJECTIVE',
          highlightColor: 0xd946ef,
          action: () => {
            this.host.dialogue.enqueue(
              buildC208StandoffDialogue(this.dialogueCallbacks),
            );
          },
        });
      } else if (state.getFlag('combatZone.completed')) {
        list.push({
          id: 'review_ep4_debrief',
          x: C208_X,
          y: C208_Y,
          radius: 82,
          label: 'REVIEW EPISODE 4 DEBRIEF',
          badge: 'SUMMARY',
          highlightColor: 0x33ff88,
          action: () => {
            eventBus.emit('modal:open', {
              id: 'victory',
              data: this.getVictorySummary(),
            });
          },
        });
      }
    }

    // Party banter
    const allies = this.host.getPartyAllies();
    for (const id of ['marcus', 'skye', 'houston'] as const) {
      const ally = allies.get(id);
      if (!ally) continue;
      list.push({
        id: `talk_${id}`,
        x: ally.x,
        y: ally.y,
        radius: 56,
        label: `TALK TO ${ally.profile.name.toUpperCase()}`,
        highlightColor: ally.profile.accentHex,
        action: () => {
          this.host.dialogue.enqueue(buildPartyBanterDialogue(id, state));
        },
      });
    }

    return list;
  }

  onEnemyKilled(_enemy: Enemy): void {
    const { state } = this.host;
    const remaining = this.host.getEnemies().filter((e) => e.alive);
    if (this.host.getPhase() !== 'combat') return;

    // During the 90-second Trauma Team wave survival, combat stays live until the clock hits 00:00!
    if (
      state.getFlag('combatZone.survivalActive') &&
      !state.getFlag('combatZone.jadeRescued')
    ) {
      if (remaining.length === 0 && this.survivalRemainingSec > 8) {
        this.survivalReplenishCooldown = 3.0;
      }
      return;
    }

    if (remaining.length > 0) return;

    const enc = state.getFlag<string>('combatZone.activeEncounter', '');
    state.setFlag('combatZone.activeEncounter', '');

    if (enc === 'exterior_nomads') {
      state.setFlag('combatZone.exteriorNomadsDefeated', true);
      state.setFlag('combatZone.frontDoorUnlocked', true);
      this.host.setPhase('explore');
      eventBus.emit('audio:mode', { mode: 'combat_zone_ambient' });
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());

      this.host.dialogue.enqueue([
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'SHELTER ENTRANCE',
          text: '“Front guards are down and the double doors are unlocked! Let’s push inside and follow that purple magnetic glow!”',
        },
      ]);
    } else if (enc === 'shelter_nomads') {
      state.setFlag('combatZone.shelterCleared', true);
      this.host.setPhase('explore');
      eventBus.emit('audio:mode', { mode: 'apartment' });
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());

      const hostageKnown = Boolean(state.getFlag('combatZone.hostageIdentified'));
      this.host.dialogue.enqueue([
        {
          speaker: 'HOUSTON [VERGE]',
          portrait: 'houston',
          mode: 'npc',
          freq: 'SHELTER PARIS EAST',
          text: hostageKnown
            ? '“Room’s clear! Get up to that MRI chamber and pull the signal blocker off Jade Parker’s neck!”'
            : '“Room’s clear! Get into that north chamber and check who they’ve got strapped inside that machine!”',
        },
      ]);
    } else {
      this.host.setPhase('explore');
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
    }
  }

  onTurretDestroyed(): void {
    // No turrets in Episode 4.
  }

  onRestartEncounter(): void {
    const { state, combat } = this.host;
    const restored = state.restoreCheckpoint();
    if (!restored) {
      const p = state.getPlayer();
      p.hp = p.maxHp;
      p.ammo.pistol_9mm = 12;
      state.recordRestart();
    }

    combat.clearTransient();
    this.host.clearEnemies();

    const zoneId = this.host.getZoneId();
    const activeEncounter = state.getFlag<string>('combatZone.activeEncounter', '');
    const player = this.host.getPlayer();

    if (zoneId === 'combat_zone_streets' && activeEncounter === 'exterior_nomads') {
      player.setPosition(1930, 755);
      this.spawnExteriorNomads();
      this.host.setPhase('combat');
      eventBus.emit('audio:mode', { mode: 'combat' });
    } else if (
      zoneId === 'shelter_paris_east' &&
      (activeEncounter === 'trauma_survival' || state.getFlag('combatZone.survivalActive'))
    ) {
      player.setPosition(560, 195);
      this.startOrResumeSurvivalState();
    } else if (zoneId === 'shelter_paris_east' && activeEncounter === 'shelter_nomads') {
      const fromGarage = state.getFlag<string>('combatZone.shelterEntryMethod') === 'garage';
      player.setPosition(fromGarage ? 185 : 560, fromGarage ? 395 : 645);
      this.spawnInteriorNomads();
      this.host.setPhase('combat');
      eventBus.emit('audio:mode', { mode: 'combat' });
    } else {
      const defZone = COMBAT_ZONE_LEVEL_DEFINITION.zones[zoneId];
      player.setPosition(defZone.defaultSpawn.x, defZone.defaultSpawn.y);
      this.host.setPhase('explore');
      eventBus.emit('audio:mode', {
        mode: zoneId === 'shelter_paris_east' ? 'apartment' : 'combat_zone_ambient',
      });
    }

    player.syncWeaponTexture();
    this.syncZoneParty(zoneId);
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  getVictorySummary(): VictorySummaryData {
    const { state } = this.host;
    const stats = state.getStats();
    return {
      levelId: 'act1_combat_zone',
      title: 'EASTERN COMBAT ZONE — CLEARED',
      nextLeadTitle: 'NEXT LEAD: LA PITT — EAST SIDE COMBAT ZONE',
      debriefParagraph:
        'Under Paris’s 10:00 PM State of Emergency curfew, you crossed the desolate blocks of the Eastern Combat Zone to Shelter Paris East, pulled the neck signal blocker off A-list popstar Jade Parker, and held off waves of Outlands Nomads for 90 seconds until Trauma Team breached on her Platinum biosig. Across the rain-soaked expanse of Place de l’Est beneath Mr. Duncan Hammerhead’s towering hologram, a silent grey-poncho figure disarmed Pliskin in an instant, beamed La Pitt’s coordinates directly into his optics, and vanished into the downpour.',
      highlights: [
        { label: 'SHELTER PARIS EAST', value: describeShelterApproach(state) },
        {
          label: 'JADE PARKER & TRAUMA TEAM',
          value: state.hasEvidence('ep4_jade_vip_card')
            ? '90s Holdout Survived — Extracted by Trauma Team'
            : 'Extracted by Trauma Team',
        },
        {
          label: 'NOMAD VISAS & ENS LOGS',
          value: state.hasEvidence('ep4_nomad_visas')
            ? 'Recovered (Vercingetorix War Displacement)'
            : 'Uninspected',
        },
        { label: 'PLACE DE L’EST STANDOFF', value: describeC208Standoff(state) },
      ],
      evidenceFound: state.getEvidenceCount('act1_combat_zone'),
      evidenceTotal: state.getTotalEvidenceForLevel('act1_combat_zone'),
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      nextLevelId: 'act1_la_pitt',
      nextLevelLabel: 'CONTINUE TO EP. 5: LA PITT ▶',
    };
  }

  // =========================================================================
  // ZONE PARTY SYNC & ENEMY SPAWNS
  // =========================================================================

  private syncZoneParty(zoneId: string): void {
    const { state } = this.host;
    const spawns: PartySpawnConfig[] = [];

    if (zoneId === 'combat_zone_streets') {
      const jadeRescued = Boolean(state.getFlag('combatZone.jadeRescued'));
      const inSquareCutsceneOrAfter =
        Boolean(state.getFlag('combatZone.hammerheadRevealed')) ||
        Boolean(state.getFlag('combatZone.hologramMonologueDone'));
      const c208Disarmed = Boolean(state.getFlag('combatZone.c208Disarmed'));
      const completed = Boolean(state.getFlag('combatZone.completed'));

      spawns.push(
        {
          id: 'marcus',
          x: completed || inSquareCutsceneOrAfter ? 2560 : jadeRescued ? 2255 : 215,
          y: completed || inSquareCutsceneOrAfter ? 840 : jadeRescued ? 930 : 1100,
          angle: 0,
        },
        {
          id: 'skye',
          x: completed || inSquareCutsceneOrAfter ? 2535 : jadeRescued ? 2235 : 195,
          y: completed || inSquareCutsceneOrAfter ? 780 : jadeRescued ? 990 : 1185,
          angle: 0,
        },
        {
          id: 'houston',
          x: completed || inSquareCutsceneOrAfter ? 2570 : jadeRescued ? 2275 : 235,
          y: completed || inSquareCutsceneOrAfter ? 725 : jadeRescued ? 975 : 1170,
          angle: 0,
        },
        {
          id: 'eu_trooper_1',
          x: 395,
          y: 1080,
          angle: 0,
          customProfile: {
            name: 'EU Trooper',
            accentColor: '#38bdf8',
            accentHex: 0x38bdf8,
            textureKey: 'char_eu_soldier',
            combatCapable: false,
          },
        },
        {
          id: 'eu_trooper_2',
          x: 395,
          y: 1210,
          angle: 0,
          customProfile: {
            name: 'EU Trooper',
            accentColor: '#38bdf8',
            accentHex: 0x38bdf8,
            textureKey: 'char_eu_soldier',
            combatCapable: false,
          },
        },
        {
          id: 'vagrant_1',
          x: 1218,
          y: 1410,
          angle: -Math.PI / 2,
          customProfile: {
            name: 'Vagrant',
            accentColor: '#94a3b8',
            accentHex: 0x94a3b8,
            textureKey: 'char_vagrant',
            combatCapable: false,
          },
        },
        {
          id: 'vagrant_2',
          x: 1262,
          y: 1422,
          angle: -Math.PI / 2,
          customProfile: {
            name: 'Vagrant',
            accentColor: '#94a3b8',
            accentHex: 0x94a3b8,
            textureKey: 'char_vagrant',
            combatCapable: false,
          },
        },
        {
          id: 'android_clerk',
          x: 845,
          y: 750,
          angle: Math.PI / 2,
          customProfile: {
            name: 'Android Clerk',
            accentColor: '#33ff88',
            accentHex: 0x33ff88,
            textureKey: 'char_android_clerk',
            combatCapable: false,
          },
        },
      );

      // Exterior Nomad guards shown peacefully before confrontation/combat
      if (
        !state.getFlag('combatZone.exteriorNomadsDefeated') &&
        state.getFlag<string>('combatZone.activeEncounter', '') !== 'exterior_nomads'
      ) {
        spawns.push(
          {
            id: 'ext_nomad_nvg',
            x: 1860,
            y: 665,
            angle: Math.PI / 2,
            customProfile: {
              name: 'Outlands Guard',
              accentColor: '#ff2a4b',
              accentHex: 0xff2a4b,
              textureKey: 'char_nomad_nvg',
              combatCapable: false,
            },
          },
          {
            id: 'ext_nomad_scrapper',
            x: 2000,
            y: 665,
            angle: Math.PI / 2,
            customProfile: {
              name: 'Nomad Scrapper',
              accentColor: '#ffb000',
              accentHex: 0xffb000,
              textureKey: 'char_nomad_scrapper',
              combatCapable: false,
            },
          },
        );
      }

      // C208 in Place de l'Est: NEVER spawned as an Enemy!
      if (jadeRescued && !c208Disarmed) {
        spawns.push({
          id: 'c208',
          x: C208_X,
          y: C208_Y,
          angle: Math.atan2(HOL_PEDESTAL_Y - C208_Y, HOL_PEDESTAL_X - C208_X),
          customProfile: {
            name: '???',
            accentColor: '#d946ef',
            accentHex: 0xd946ef,
            textureKey: 'char_c208_poncho',
            combatCapable: false,
          },
        });
      }
    } else if (zoneId === 'shelter_paris_east') {
      const jadeRescued = Boolean(state.getFlag('combatZone.jadeRescued'));
      const hostageKnown =
        Boolean(state.getFlag('combatZone.hostageIdentified')) || jadeRescued;
      const survivalActive = Boolean(state.getFlag('combatZone.survivalActive')) && !jadeRescued;
      const alerted = Boolean(state.getFlag('combatZone.shelterAlerted'));
      const cleared = Boolean(state.getFlag('combatZone.shelterCleared'));

      spawns.push(
        {
          id: 'marcus',
          x: survivalActive ? 470 : 515,
          y: survivalActive ? 355 : 690,
          angle: survivalActive ? Math.PI / 2 : -Math.PI / 2,
        },
        {
          id: 'skye',
          x: survivalActive ? 560 : 245,
          y: survivalActive ? 190 : 420,
          angle: survivalActive ? Math.PI / 2 : 0,
        },
        {
          id: 'houston',
          x: survivalActive ? 650 : 605,
          y: survivalActive ? 355 : 690,
          angle: survivalActive ? Math.PI / 2 : -Math.PI / 2,
        },
        {
          id: 'jade_parker',
          x: 595,
          y: 132,
          angle: Math.PI / 2,
          customProfile: {
            // Do NOT leak Jade Parker's name above her sprite before Pliskin inspects the MRI machine!
            name: hostageKnown ? 'Jade Parker' : 'Captive',
            accentColor: '#f472b6',
            accentHex: 0xf472b6,
            textureKey: 'char_jade_parker',
            combatCapable: false,
          },
        },
      );

      // Unalerted stealth Nomad silhouettes before combat triggers
      if (!jadeRescued && !survivalActive && !alerted && !cleared) {
        spawns.push(
          {
            id: 'stealth_nomad_tech',
            x: 505,
            y: 165,
            angle: 0,
            customProfile: {
              name: 'Nomad MRI Tech',
              accentColor: '#c84bff',
              accentHex: 0xc84bff,
              textureKey: 'char_nomad_tech',
              combatCapable: false,
            },
          },
          {
            id: 'stealth_nomad_nvg1',
            x: 640,
            y: 195,
            angle: Math.PI / 2,
            customProfile: {
              name: 'Outlands Guard',
              accentColor: '#ff2a4b',
              accentHex: 0xff2a4b,
              textureKey: 'char_nomad_nvg',
              combatCapable: false,
            },
          },
          {
            id: 'stealth_nomad_scrapper',
            x: 470,
            y: 375,
            angle: Math.PI,
            customProfile: {
              name: 'Nomad Scrapper',
              accentColor: '#ffb000',
              accentHex: 0xffb000,
              textureKey: 'char_nomad_scrapper',
              combatCapable: false,
            },
          },
          {
            id: 'stealth_nomad_nvg2',
            x: 660,
            y: 410,
            angle: -Math.PI / 2,
            customProfile: {
              name: 'Outlands Guard',
              accentColor: '#ff2a4b',
              accentHex: 0xff2a4b,
              textureKey: 'char_nomad_nvg',
              combatCapable: false,
            },
          },
        );
      }

      if (jadeRescued) {
        spawns.push(
          {
            id: 'tt_medic_1',
            x: 460,
            y: 195,
            angle: -0.4,
            customProfile: {
              name: 'Trauma Medic',
              accentColor: '#2dd4bf',
              accentHex: 0x2dd4bf,
              textureKey: 'char_trauma_medic',
              combatCapable: false,
            },
          },
          {
            id: 'tt_medic_2',
            x: 675,
            y: 195,
            angle: -2.6,
            customProfile: {
              name: 'Trauma Medic',
              accentColor: '#2dd4bf',
              accentHex: 0x2dd4bf,
              textureKey: 'char_trauma_medic',
              combatCapable: false,
            },
          },
          {
            id: 'tt_medic_3',
            x: 495,
            y: 280,
            angle: Math.PI / 2,
            customProfile: {
              name: 'Trauma Lead',
              accentColor: '#2dd4bf',
              accentHex: 0x2dd4bf,
              textureKey: 'char_trauma_medic',
              combatCapable: false,
            },
          },
          {
            id: 'tt_medic_4',
            x: 635,
            y: 280,
            angle: Math.PI / 2,
            customProfile: {
              name: 'Trauma Medic',
              accentColor: '#2dd4bf',
              accentHex: 0x2dd4bf,
              textureKey: 'char_trauma_medic',
              combatCapable: false,
            },
          },
        );
      }
    }

    this.host.syncPartyAllies(spawns);
  }

  private spawnExteriorNomads(): void {
    this.host.clearEnemies();
    this.host.spawnEnemy('ext_nomad_nvg', 'nomad_nvg', 1860, 665);
    this.host.spawnEnemy('ext_nomad_scrapper', 'nomad_scrapper', 2000, 665);
  }

  private spawnInteriorNomads(): void {
    this.host.clearEnemies();
    this.host.spawnEnemy('shelter_tech', 'nomad_tech', 505, 165);
    this.host.spawnEnemy('shelter_nvg_1', 'nomad_nvg', 640, 195);
    this.host.spawnEnemy('shelter_scrapper_1', 'nomad_scrapper', 470, 375);
    this.host.spawnEnemy('shelter_nvg_2', 'nomad_nvg', 660, 410);
  }

  private alertShelterNomads(callout: string): void {
    const { state } = this.host;
    state.setFlag('combatZone.shelterAlerted', true);
    state.setFlag('combatZone.activeEncounter', 'shelter_nomads');
    state.snapshotCheckpoint();
    this.syncZoneParty('shelter_paris_east');
    this.spawnInteriorNomads();
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    eventBus.emit('audio:sfx', { name: 'alarm' });
    this.host.combat.spawnFloatingText(
      this.host.getPlayer().x,
      this.host.getPlayer().y - 34,
      callout,
      '#ff2a4b',
    );
    this.host.refreshHUD();
  }

  // =========================================================================
  // 90-SECOND TRAUMA TEAM WAVE SURVIVAL SYSTEM
  // =========================================================================

  private createSurvivalTimerDisplay(): void {
    this.survivalTimerText?.destroy();
    this.survivalTimerText = null;
    if (typeof this.host.scene?.add?.text !== 'function') return;
    this.survivalTimerText = this.host.scene.add
      .text(560, 214, 'TRAUMA TEAM AV-4 ETA: 01:30', {
        fontFamily: 'Courier New, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#2dd4bf',
        backgroundColor: 'rgba(4, 10, 18, 0.86)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(58);
  }

  private updateSurvivalTimerDisplay(): void {
    if (!this.survivalTimerText) return;
    const formatted = formatCountdownMMSS(this.survivalRemainingSec);
    this.survivalTimerText.setText(
      `TRAUMA TEAM AV-4 ETA: ${formatted}  [WAVE ${Math.max(1, this.survivalWave)}/4]`,
    );
    if (this.survivalRemainingSec <= 10) {
      this.survivalTimerText.setColor('#33ff88');
    } else if (this.survivalRemainingSec <= 30) {
      this.survivalTimerText.setColor('#ffb000');
    } else {
      this.survivalTimerText.setColor('#2dd4bf');
    }
  }

  private spawnSurvivalWaveBatch(
    entries: Array<{ type: EnemyType; x: number; y: number }>,
    callout?: string,
  ): void {
    const aliveCount = this.host.getEnemies().filter((e) => e.alive).length;
    let availableSlots = Math.max(0, MAX_CONCURRENT_SURVIVAL_ENEMIES - aliveCount);

    for (const entry of entries) {
      if (availableSlots <= 0) break;
      this.survivalSpawnCounter++;
      this.host.spawnEnemy(
        `survival_nomad_${this.survivalSpawnCounter}`,
        entry.type,
        entry.x,
        entry.y,
      );
      availableSlots--;
    }

    if (callout) {
      eventBus.emit('audio:sfx', { name: 'alarm' });
      this.host.combat.spawnFloatingText(560, 265, callout, '#ff2a4b');
      eventBus.emit('toast:show', { text: callout, color: '#ffb000' });
    }
  }

  private startOrResumeSurvivalState(): void {
    const { state } = this.host;
    state.setFlag('combatZone.hostageIdentified', true);
    state.setFlag('combatZone.survivalActive', true);
    state.setFlag('combatZone.shelterAlerted', true);
    state.setFlag('combatZone.activeEncounter', 'trauma_survival');

    this.survivalRemainingSec = TRAUMA_SURVIVAL_DURATION_SEC;
    this.survivalWave = 1;
    this.survivalReplenishCooldown = 0;

    this.syncZoneParty('shelter_paris_east');
    this.createSurvivalTimerDisplay();
    this.updateSurvivalTimerDisplay();

    // Keep any already-alive Nomads and reinforce up to Wave 1 strength
    this.spawnSurvivalWaveBatch(
      [
        { type: 'nomad_nvg', x: 520, y: 650 },
        { type: 'nomad_scrapper', x: 185, y: 395 },
        { type: 'nomad_nvg', x: 610, y: 655 },
      ],
      'WAVE 1/4 // HOLD OUT 90 SECONDS FOR TRAUMA TEAM!',
    );

    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    this.host.refreshHUD();
  }

  private updateTraumaSurvival(dt: number): void {
    this.survivalRemainingSec = Math.max(0, this.survivalRemainingSec - dt);
    this.updateSurvivalTimerDisplay();

    // Escalating timed waves across the 90-second Trauma Team ETA
    if (this.survivalRemainingSec <= 68 && this.survivalWave < 2) {
      this.survivalWave = 2;
      this.spawnSurvivalWaveBatch(
        [
          { type: 'nomad_scrapper', x: 560, y: 670 },
          { type: 'nomad_nvg', x: 185, y: 395 },
          { type: 'nomad_tech', x: 875, y: 400 },
        ],
        'WAVE 2/4 // NOMADS BREACHING FROM GARAGE & EAST QUARTERS!',
      );
    } else if (this.survivalRemainingSec <= 45 && this.survivalWave < 3) {
      this.survivalWave = 3;
      this.spawnSurvivalWaveBatch(
        [
          { type: 'nomad_scrapper', x: 185, y: 395 },
          { type: 'nomad_nvg', x: 560, y: 675 },
          { type: 'nomad_tech', x: 875, y: 400 },
          { type: 'nomad_scrapper', x: 625, y: 660 },
        ],
        'WAVE 3/4 // 45 SECONDS LEFT — HOLD THE MRI CHAMBER!',
      );
    } else if (this.survivalRemainingSec <= 22 && this.survivalWave < 4) {
      this.survivalWave = 4;
      eventBus.emit('audio:sfx', { name: 'av_thrusters' });
      this.host.combat.shake(0.004, 300);
      this.spawnSurvivalWaveBatch(
        [
          { type: 'nomad_nvg', x: 525, y: 675 },
          { type: 'nomad_scrapper', x: 185, y: 395 },
          { type: 'nomad_tech', x: 875, y: 400 },
          { type: 'nomad_nvg', x: 615, y: 675 },
        ],
        'FINAL WAVE 4/4 // TRAUMA TEAM AV-4 ON FINAL APPROACH!',
      );
    }

    // Replenish if player clears the hall early so pressure stays tense until AV-4 lands
    const alive = this.host.getEnemies().filter((e) => e.alive).length;
    if (alive === 0 && this.survivalRemainingSec > 8) {
      if (this.survivalReplenishCooldown <= 0) {
        this.survivalReplenishCooldown = 3.0;
      } else {
        this.survivalReplenishCooldown -= dt;
        if (this.survivalReplenishCooldown <= 0) {
          this.spawnSurvivalWaveBatch([
            { type: 'nomad_nvg', x: 560, y: 680 },
            { type: 'nomad_scrapper', x: 185, y: 395 },
          ]);
        }
      }
    }

    // Zero hour: Trauma Team AV-4 arrives and wipes every remaining Nomad!
    if (this.survivalRemainingSec <= 0) {
      this.triggerTraumaTeamBreach();
    }
  }

  // =========================================================================
  // HAMMERHEAD HOLOGRAM (3-4 STORY FLICKERING BLUE PROJECTION + EYE TRACKING)
  // =========================================================================

  private createHammerheadHologram(): void {
    if (typeof this.host.scene?.add?.graphics !== 'function') return;
    this.holoGfx = this.host.scene.add.graphics().setDepth(52);
    this.holoLabel = this.host.scene.add
      .text(HOL_PEDESTAL_X, HOL_PEDESTAL_Y - 270, 'MR. DUNCAN HAMMERHEAD // NANODIGITAL', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#38bdf8',
        backgroundColor: 'rgba(4, 10, 20, 0.72)',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(53);

    // Hide the CEO's name tag until the square entrance hologram reveal actually happens!
    if (!this.host.state.getFlag('combatZone.hammerheadRevealed')) {
      this.holoLabel.setAlpha(0);
    }
  }

  private updateHammerheadHologram(dt: number, playerX: number, playerY: number): void {
    if (!this.holoGfx) return;
    this.holoTime += dt;

    const headCenterX = HOL_PEDESTAL_X;
    const headCenterY = HOL_PEDESTAL_Y - 196;
    const dx = playerX - headCenterX;
    const dy = playerY - headCenterY;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const targetLookX = Phaser.Math.Clamp((dx / dist) * 10, -10, 10);
    const targetLookY = Phaser.Math.Clamp((dy / dist) * 6, -6, 6);

    const lerp = Math.min(1, dt * 8);
    this.holoLookX += (targetLookX - this.holoLookX) * lerp;
    this.holoLookY += (targetLookY - this.holoLookY) * lerp;

    const flicker = 0.78 + 0.22 * Math.sin(this.holoTime * 17) * Math.cos(this.holoTime * 7);
    const gfx = this.holoGfx;
    gfx.clear();

    // Hologram projection beam cone from pedestal up to giant silhouette
    gfx.fillStyle(0x00f0ff, 0.1 * flicker);
    gfx.beginPath();
    gfx.moveTo(HOL_PEDESTAL_X - 24, HOL_PEDESTAL_Y - 6);
    gfx.lineTo(HOL_PEDESTAL_X + 24, HOL_PEDESTAL_Y - 6);
    gfx.lineTo(HOL_PEDESTAL_X + 78, HOL_PEDESTAL_Y - 248);
    gfx.lineTo(HOL_PEDESTAL_X - 78, HOL_PEDESTAL_Y - 248);
    gfx.closePath();
    gfx.fillPath();

    // Long blue trench coat & tailored suit silhouette (3-4 story scale)
    gfx.fillStyle(0x0284c7, 0.28 * flicker);
    gfx.fillRoundedRect(HOL_PEDESTAL_X - 52, HOL_PEDESTAL_Y - 165, 104, 150, 10);
    gfx.lineStyle(2, 0x38bdf8, 0.68 * flicker);
    gfx.strokeRoundedRect(HOL_PEDESTAL_X - 52, HOL_PEDESTAL_Y - 165, 104, 150, 10);

    // Suit lapels & tie highlight
    gfx.lineStyle(2, 0x7dd3fc, 0.62 * flicker);
    gfx.beginPath();
    gfx.moveTo(HOL_PEDESTAL_X - 18, HOL_PEDESTAL_Y - 162);
    gfx.lineTo(HOL_PEDESTAL_X, HOL_PEDESTAL_Y - 115);
    gfx.lineTo(HOL_PEDESTAL_X + 18, HOL_PEDESTAL_Y - 162);
    gfx.strokePath();

    // Dynamic head tracking Pliskin's coordinates
    const hx = HOL_PEDESTAL_X + this.holoLookX * 0.65;
    const hy = HOL_PEDESTAL_Y - 196 + this.holoLookY * 0.45;
    gfx.fillStyle(0x0ea5e9, 0.34 * flicker);
    gfx.fillCircle(hx, hy, 26);
    gfx.lineStyle(2, 0x38bdf8, 0.85 * flicker);
    gfx.strokeCircle(hx, hy, 26);

    // Slicked-back black hair crown
    gfx.fillStyle(0x082f49, 0.72 * flicker);
    gfx.fillEllipse(hx, hy - 18, 44, 18);

    // Glowing holographic eyes locked onto Pliskin
    const eyeX = hx + this.holoLookX * 0.75;
    const eyeY = hy + this.holoLookY * 0.65;
    gfx.fillStyle(0xe0f2fe, 0.95 * flicker);
    gfx.fillCircle(eyeX - 8, eyeY - 2, 3.2);
    gfx.fillCircle(eyeX + 8, eyeY - 2, 3.2);

    // Horizontal holo scanlines
    gfx.lineStyle(1, 0x7dd3fc, 0.28 * flicker);
    for (let sy = HOL_PEDESTAL_Y - 235; sy < HOL_PEDESTAL_Y - 15; sy += 12) {
      const jitter = Math.sin(this.holoTime * 11 + sy) * 3;
      gfx.beginPath();
      gfx.moveTo(HOL_PEDESTAL_X - 54 + jitter, sy);
      gfx.lineTo(HOL_PEDESTAL_X + 54 + jitter, sy);
      gfx.strokePath();
    }

    if (this.holoLabel) {
      if (this.host.state.getFlag('combatZone.hammerheadRevealed')) {
        this.holoLabel.setAlpha(0.7 + 0.3 * flicker);
      } else {
        this.holoLabel.setAlpha(0);
      }
    }
  }

  private cleanupZoneVisuals(): void {
    this.holoGfx?.destroy();
    this.holoGfx = null;
    this.holoLabel?.destroy();
    this.holoLabel = null;
    this.survivalTimerText?.destroy();
    this.survivalTimerText = null;
    this.droppedPistolSprite?.destroy();
    this.droppedPistolSprite = null;
    for (const obj of this.transientSprites) {
      obj.destroy();
    }
    this.transientSprites = [];
  }

  // =========================================================================
  // SCRIPTED EVENTS, SURVIVAL BREACH & DRAWN-OUT C208 DISARM CHOREOGRAPHY
  // =========================================================================

  private handleLogStateOfEmergency(): void {
    const { state } = this.host;
    state.addEvidence('ep4_state_of_emergency');
    eventBus.emit('audio:sfx', { name: 'pickup' });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleHelpVagrants(method: 'credits' | 'stim'): void {
    const { state, combat } = this.host;
    if (method === 'credits') {
      if (!state.spendCredits(50)) return;
      combat.spawnFloatingText(1240, 1370, '-$50 TO VAGRANTS', '#ffb000');
    } else {
      if (state.getStims() < 1) return;
      state.addStims(-1);
      combat.spawnFloatingText(1240, 1370, '-1 STIM TO VAGRANTS', '#33ff88');
    }
    state.setFlag('combatZone.vagrantsHelped', true);
    eventBus.emit('audio:sfx', { name: 'pickup' });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private triggerRooftopPsychoScare(): void {
    const { state, cutscene, combat, scene } = this.host;
    state.setFlag('combatZone.rooftopPsychoSeen', true);
    this.host.setPhase('cutscene');

    const psychoSilhouette = scene.add
      .sprite(1080, 680, 'char_psycho_rooftop')
      .setDepth(58)
      .setScale(1.15);
    this.transientSprites.push(psychoSilhouette);

    let finalized = false;
    const finalize = () => {
      if (finalized) return;
      finalized = true;
      psychoSilhouette.destroy();
      this.host.setPhase('explore');
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());
      this.host.dialogue.enqueue(buildRooftopPsychoDialogue());
    };

    cutscene.start(
      [
        {
          durationSec: 1.1,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'psycho_laugh' });
            combat.shake(0.004, 220);
            combat.spawnFloatingText(1220, 620, 'ROOFTOP SILHOUETTE!', '#ff007f');
          },
          onUpdate: (_dt, _el, progress) => {
            psychoSilhouette.setPosition(
              Phaser.Math.Linear(1080, 1480, progress),
              Phaser.Math.Linear(680, 540, progress) - Math.sin(progress * Math.PI) * 65,
            );
            psychoSilhouette.setRotation(Math.sin(progress * 12) * 0.2);
          },
        },
      ],
      finalize,
      finalize,
    );
  }

  private handleUnlockGarageDoor(): void {
    const { state, combat } = this.host;
    const hasScanner = Boolean(state.getFlag('grotto.techscannerLooted'));
    state.setFlag('combatZone.garageUnlocked', true);
    if (hasScanner) {
      state.setFlag('combatZone.garageSlicedWithScanner', true);
    }
    eventBus.emit('audio:sfx', { name: 'hack' });
    combat.spawnFloatingText(
      1685,
      368,
      hasScanner ? 'GARAGE SLICED [TECHSCANNER]' : 'GARAGE DOOR OPEN',
      '#33ff88',
    );
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private enterShelterViaGarage(): void {
    const { state } = this.host;
    if (!state.getFlag('combatZone.shelterEntryMethod')) {
      state.setFlag('combatZone.shelterEntryMethod', 'garage');
    }
    eventBus.emit('audio:sfx', { name: 'door' });
    this.host.transitionZone('shelter_paris_east', 135, 395);
  }

  private enterShelterViaFront(): void {
    const { state } = this.host;
    if (!state.getFlag('combatZone.shelterEntryMethod')) {
      state.setFlag('combatZone.shelterEntryMethod', 'front');
    }
    if (state.getFlag('combatZone.exteriorNomadsDefeated')) {
      state.setFlag('combatZone.shelterAlerted', true);
      state.setFlag('combatZone.activeEncounter', 'shelter_nomads');
    }
    eventBus.emit('audio:sfx', { name: 'door' });
    this.host.transitionZone('shelter_paris_east', 560, 695);
  }

  private handleStartExteriorNomadFight(): void {
    const { state } = this.host;
    state.setFlag('combatZone.shelterEntryMethod', 'front');
    state.setFlag('combatZone.activeEncounter', 'exterior_nomads');
    state.snapshotCheckpoint();
    this.syncZoneParty('combat_zone_streets');
    this.spawnExteriorNomads();
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    this.host.refreshHUD();
  }

  private handleInspectNomadVisas(): void {
    const { state } = this.host;
    state.addEvidence('ep4_nomad_visas');
    eventBus.emit('audio:sfx', { name: 'pickup' });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleHostageIdentified(): void {
    const { state } = this.host;
    if (state.getFlag('combatZone.hostageIdentified')) return;
    state.setFlag('combatZone.hostageIdentified', true);
    this.syncZoneParty('shelter_paris_east');
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handlePullJadeBlocker(): void {
    const { state, combat } = this.host;
    if (
      state.getFlag('combatZone.jadeRescued') ||
      state.getFlag('combatZone.survivalActive')
    ) {
      return;
    }

    const hadLiveNomads = this.host.getEnemies().some((e) => e.alive);
    if (hadLiveNomads) {
      state.setFlag('combatZone.hadMidCombatBreach', true);
    }

    state.setFlag('combatZone.hostageIdentified', true);
    state.setFlag('combatZone.survivalActive', true);
    state.setFlag('combatZone.shelterAlerted', true);
    state.setFlag('combatZone.activeEncounter', 'trauma_survival');
    this.survivalRemainingSec = TRAUMA_SURVIVAL_DURATION_SEC;
    this.survivalWave = 0;

    eventBus.emit('audio:sfx', { name: 'trauma_beacon' });
    combat.spawnFloatingText(595, 100, 'PLATINUM BIOSIG RESTORED — ETA 01:30!', '#2dd4bf');
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();

    this.host.dialogue.enqueue(
      buildTraumaSurvivalStartDialogue(this.dialogueCallbacks),
    );
  }

  private handleBeginSurvivalWaves(): void {
    const { state } = this.host;
    state.snapshotCheckpoint();
    this.startOrResumeSurvivalState();
    this.host.saveManager.save(state.serialize());
  }

  private triggerTraumaTeamBreach(): void {
    const { state, combat, cutscene, scene } = this.host;
    if (state.getFlag('combatZone.jadeRescued') || this.host.getPhase() === 'cutscene') return;

    const liveNomads = [...this.host.getEnemies()].filter((e) => e.alive);
    const hadLiveNomads = liveNomads.length > 0;

    state.setFlag('combatZone.survivalActive', false);
    state.setFlag('combatZone.activeEncounter', '');
    this.survivalTimerText?.destroy();
    this.survivalTimerText = null;
    combat.clearTransient();
    this.host.setPhase('cutscene');

    const beaconRing =
      typeof scene.add?.circle === 'function'
        ? scene.add.circle(595, 132, 14, 0x2dd4bf, 0.3).setDepth(55)
        : null;
    const beamGfx =
      typeof scene.add?.graphics === 'function'
        ? scene.add.graphics().setDepth(56)
        : null;
    if (beaconRing) this.transientSprites.push(beaconRing);
    if (beamGfx) this.transientSprites.push(beamGfx);

    let medicsSpawned = false;
    let breachFinalized = false;

    const finishBreachCutscene = () => {
      if (breachFinalized) return;
      breachFinalized = true;
      for (const e of [...this.host.getEnemies()]) {
        if (e.alive) {
          e.applyDamage(9999, 0, 0);
          state.recordKill();
        }
      }
      this.host.clearEnemies();
      beaconRing?.destroy();
      beamGfx?.destroy();
      state.setFlag('combatZone.shelterCleared', true);
      state.setFlag('combatZone.traumaBreached', true);
      state.setFlag('combatZone.jadeRescued', true);
      state.addEvidence('ep4_jade_vip_card');
      this.syncZoneParty('shelter_paris_east');
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());
      this.host.dialogue.enqueue(
        buildTraumaTeamBreachDialogue(hadLiveNomads, this.dialogueCallbacks),
      );
    };

    cutscene.start(
      [
        {
          durationSec: 0.75,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'trauma_beacon' });
            combat.spawnFloatingText(560, 100, 'ETA 00:00 — AV-4 ON STATION!', '#33ff88');
          },
          onUpdate: (_dt, _el, progress) => {
            if (beaconRing) {
              beaconRing.setScale(1 + progress * 4.2);
              beaconRing.setAlpha(0.75 * (1 - progress));
            }
          },
        },
        {
          durationSec: 1.35,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'av_thrusters' });
            combat.shake(0.012, 700);
            combat.spawnFloatingText(560, 210, 'TRAUMA TEAM AV-4 BREACH!', '#2dd4bf');

            if (!medicsSpawned) {
              medicsSpawned = true;
              state.setFlag('combatZone.jadeRescued', true);
              this.syncZoneParty('shelter_paris_east');
              const medicCoords: Array<[number, number]> = [
                [460, 195],
                [675, 195],
                [495, 280],
                [635, 280],
              ];
              // Draw suppression laser beams wiping every remaining live Nomad on screen
              if (beamGfx && liveNomads.length > 0) {
                beamGfx.lineStyle(3, 0x2dd4bf, 0.95);
                liveNomads.forEach((enemy, idx) => {
                  const [mx, my] = medicCoords[idx % medicCoords.length];
                  if (enemy.alive) {
                    beamGfx.beginPath();
                    beamGfx.moveTo(mx, my);
                    beamGfx.lineTo(enemy.x, enemy.y);
                    beamGfx.strokePath();
                    combat.spawnSparks(enemy.x, enemy.y, 0x2dd4bf, 14, 190);
                    combat.spawnDecal(enemy.x, enemy.y, 'fx_blood');
                    combat.spawnFloatingText(enemy.x, enemy.y - 22, 'NEUTRALIZED', '#2dd4bf');
                    enemy.applyDamage(9999, 0, 0);
                    state.recordKill();
                  }
                });
                this.host.clearEnemies();
              }
            }
          },
          onUpdate: (_dt, _el, progress) => {
            if (beamGfx) {
              beamGfx.setAlpha(Math.max(0, 1 - progress * 1.15));
            }
          },
        },
      ],
      finishBreachCutscene,
      finishBreachCutscene,
    );
  }

  private handleFinalizeTraumaBreach(): void {
    const { state, combat } = this.host;
    combat.clearTransient();
    state.addEvidence('ep4_jade_vip_card');
    eventBus.emit('audio:sfx', { name: 'pickup' });
    this.host.setPhase('explore');
    eventBus.emit('audio:mode', { mode: 'apartment' });
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
    eventBus.emit('toast:show', {
      text: 'JADE RESCUED — EAST SECTOR SHUTTER UNLOCKED',
      color: '#2dd4bf',
    });
  }

  // =========================================================================
  // MANDATORY HOLOGRAM ENTRANCE -> POINT ATTENTION TO C208 -> DRAWN-OUT DISARM
  // =========================================================================

  private triggerHammerheadEntranceCutscene(): void {
    const { state } = this.host;
    this.inHammerheadSquare = true;
    eventBus.emit('audio:mode', { mode: 'c208_hologram' });
    this.host.setRainOverride?.(1.65);

    this.syncZoneParty('combat_zone_streets');
    this.host.dialogue.enqueue(
      buildHammerheadEntranceCutsceneDialogue(this.dialogueCallbacks),
    );
    this.host.saveManager.save(state.serialize());
  }

  private handleRevealHammerhead(): void {
    const { state } = this.host;
    state.setFlag('combatZone.hammerheadRevealed', true);
    this.syncZoneParty('combat_zone_streets');
    // Frame the towering 3-4 story hologram as Mr. Duncan Hammerhead locks onto Pliskin
    this.host.setCameraOverride(HOL_PEDESTAL_X - 30, HOL_PEDESTAL_Y - 125);
    this.host.refreshHUD();
  }

  private handleFocusAttentionOnC208(): void {
    const { combat } = this.host;
    // Shift camera down from the towering hologram onto the grey-poncho figure in the pouring rain
    this.host.setCameraOverride(C208_X - 10, C208_Y - 10);
    this.host.setRainOverride?.(2.15);
    combat.spawnFloatingText(C208_X, C208_Y - 38, '???', '#d946ef');
  }

  private handleFinishHologramIntro(): void {
    const { state } = this.host;
    state.setFlag('combatZone.hammerheadRevealed', true);
    state.setFlag('combatZone.hologramMonologueDone', true);
    this.host.clearCameraOverride();
    this.syncZoneParty('combat_zone_streets');
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private startC208DisarmSequence(
    approach: 'call_out' | 'draw_weapon' | 'step_closer' | 'shot_intercepted',
  ): void {
    const { state, cutscene, combat, scene } = this.host;
    if (state.getFlag('combatZone.c208Disarmed')) return;

    state.setFlag('combatZone.c208Approach', approach);
    this.host.setPhase('cutscene');

    const player = this.host.getPlayer();
    const c208Ally = this.host.getPartyAllies().get('c208');
    const startX = c208Ally?.x ?? C208_X;
    const startY = c208Ally?.y ?? C208_Y;
    const targetX = player.x + 28;
    const targetY = player.y;
    const pistolDropX = Math.max(2550, player.x - 84);
    const pistolDropY = player.y + 42;

    this.host.setCameraOverride((player.x + startX) * 0.5, (player.y + startY) * 0.5);

    if (typeof scene.add?.sprite === 'function') {
      this.droppedPistolSprite = scene.add
        .sprite(player.x, player.y, 'prop_dropped_pistol')
        .setDepth(32);
    }

    let dashEchoesSpawned = false;
    let skipped = false;

    const finishDisarmPhase = () => {
      if (skipped) return;
      if (c208Ally) {
        c208Ally.setPosition(targetX, targetY);
        c208Ally.setRotation(Math.atan2(player.y - targetY, player.x - targetX));
      }
      this.droppedPistolSprite?.setPosition(pistolDropX, pistolDropY);
      this.host.dialogue.enqueue(
        buildC208SilentUploadDialogue(this.dialogueCallbacks),
      );
    };

    const skipDisarmAll = () => {
      if (skipped) return;
      skipped = true;
      this.finalizeC208DisarmAndReact();
    };

    cutscene.start(
      [
        // Beat 1: Tense stillness as she turns slowly to face Pliskin in the rain
        {
          durationSec: 0.75,
          onStart: () => {
            if (c208Ally) {
              c208Ally.setRotation(Math.atan2(player.y - startY, player.x - startX));
            }
          },
          onUpdate: () => {},
        },
        // Beat 2: Blurring cyan-magenta CQC dash & effortless pistol strip
        {
          durationSec: 1.35,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'cqc_disarm' });
            combat.shake(0.008, 300);
            combat.spawnSparks(player.x + 12, player.y, 0x00f0ff, 14, 185);
            combat.spawnFloatingText(player.x, player.y - 36, 'DISARMED!', '#d946ef');

            if (!dashEchoesSpawned && typeof scene.add?.sprite === 'function') {
              dashEchoesSpawned = true;
              for (let i = 0; i < 5; i++) {
                const t = i / 5;
                const echo = scene.add
                  .sprite(
                    Phaser.Math.Linear(startX, targetX, t),
                    Phaser.Math.Linear(startY, targetY, t),
                    'char_c208_poncho',
                  )
                  .setAlpha(0.58 - i * 0.09)
                  .setTint(i % 2 === 0 ? 0x00f0ff : 0xd946ef)
                  .setDepth(29);
                this.transientSprites.push(echo);
                scene.tweens?.add?.({
                  targets: echo,
                  alpha: 0,
                  duration: 720,
                  onComplete: () => echo.destroy(),
                });
              }
            }
          },
          onUpdate: (_dt, _el, progress) => {
            const ease = 1 - Math.pow(1 - progress, 3);
            if (c208Ally) {
              c208Ally.setPosition(
                Phaser.Math.Linear(startX, targetX, ease),
                Phaser.Math.Linear(startY, targetY, ease),
              );
              c208Ally.setRotation(Math.atan2(player.y - targetY, player.x - targetX));
            }
            if (this.droppedPistolSprite) {
              this.droppedPistolSprite.setPosition(
                Phaser.Math.Linear(player.x, pistolDropX, ease),
                Phaser.Math.Linear(player.y, pistolDropY, ease),
              );
              this.droppedPistolSprite.setRotation(progress * Math.PI * 6);
            }
          },
        },
      ],
      finishDisarmPhase,
      skipDisarmAll,
    );
  }

  private continueC208UploadAndPromptVanish(): void {
    const { cutscene, combat, scene } = this.host;
    const player = this.host.getPlayer();

    const uploadRing =
      typeof scene.add?.circle === 'function'
        ? scene.add.circle(player.x, player.y, 12, 0x00f0ff, 0.25).setDepth(58)
        : null;
    if (uploadRing) this.transientSprites.push(uploadRing);

    let finished = false;
    const proceed = () => {
      if (finished) return;
      finished = true;
      uploadRing?.destroy();
      this.host.dialogue.enqueue(
        buildC208FinalSilenceDialogue(this.dialogueCallbacks),
      );
    };

    cutscene.start(
      [
        {
          durationSec: 1.55,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'cyber_upload' });
            combat.spawnFloatingText(
              player.x,
              player.y - 44,
              '>> PACKET: LA PITT // COORD LOCKED',
              '#00f0ff',
            );
            this.host.state.addEvidence('ep4_c208_coordinates');
            this.host.refreshHUD();
          },
          onUpdate: (_dt, _el, progress) => {
            if (uploadRing) {
              uploadRing.setScale(1 + progress * 3.8);
              uploadRing.setAlpha(0.75 * (1 - progress));
            }
          },
        },
      ],
      proceed,
      () => {
        if (finished) return;
        finished = true;
        uploadRing?.destroy();
        this.finalizeC208DisarmAndReact();
      },
    );
  }

  private animateC208VanishAndReact(): void {
    const { cutscene, scene } = this.host;
    const player = this.host.getPlayer();
    const c208Ally = this.host.getPartyAllies().get('c208');
    const curX = c208Ally?.x ?? player.x + 28;
    const curY = c208Ally?.y ?? player.y;
    const pistolStartX = this.droppedPistolSprite?.x ?? Math.max(2550, player.x - 84);
    const pistolStartY = this.droppedPistolSprite?.y ?? player.y + 42;
    const pistolReturnX = player.x - 14;
    const pistolReturnY = player.y + 12;

    let finalized = false;
    const finalize = () => {
      if (finalized) return;
      finalized = true;
      this.finalizeC208DisarmAndReact();
    };

    cutscene.start(
      [
        // Beat 1: Calmly kicks Pliskin's 9mm back across the puddles toward his boots
        {
          durationSec: 0.75,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'impact' });
          },
          onUpdate: (_dt, _el, progress) => {
            if (this.droppedPistolSprite) {
              this.droppedPistolSprite.setPosition(
                Phaser.Math.Linear(pistolStartX, pistolReturnX, progress),
                Phaser.Math.Linear(pistolStartY, pistolReturnY, progress),
              );
            }
          },
        },
        // Beat 2: Steps backward into Hammerhead's blinding cyan hologram glare and dissolves into the rain
        {
          durationSec: 1.25,
          onStart: () => {
            if (typeof scene.add?.sprite === 'function') {
              for (let i = 0; i < 3; i++) {
                const ghost = scene.add
                  .sprite(curX + i * 32, curY - i * 14, 'char_c208_poncho')
                  .setAlpha(0.45 - i * 0.1)
                  .setTint(0x00f0ff)
                  .setDepth(29);
                this.transientSprites.push(ghost);
                scene.tweens?.add?.({
                  targets: ghost,
                  alpha: 0,
                  duration: 950,
                  onComplete: () => ghost.destroy(),
                });
              }
            }
          },
          onUpdate: (_dt, _el, progress) => {
            if (c208Ally) {
              c208Ally.setPosition(
                Phaser.Math.Linear(curX, 2990, progress),
                Phaser.Math.Linear(curY, 710, progress),
              );
              c208Ally.sprite.setAlpha(Math.max(0, 1 - progress));
            }
          },
        },
      ],
      finalize,
      finalize,
    );
  }

  private finalizeC208DisarmAndReact(): void {
    const { state } = this.host;
    state.addEvidence('ep4_c208_coordinates');
    state.setFlag('combatZone.c208Disarmed', true);
    this.droppedPistolSprite?.destroy();
    this.droppedPistolSprite = null;
    this.host.clearCameraOverride();
    this.syncZoneParty('combat_zone_streets');
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());

    this.host.dialogue.enqueue(
      buildPostC208ReactionDialogue(this.dialogueCallbacks),
    );
  }

  private completeChapter(): void {
    const { state } = this.host;
    state.addEvidence('ep4_c208_coordinates');
    state.setFlag('combatZone.c208Disarmed', true);
    state.setFlag('combatZone.completed', true);
    state.setFlag('combatZone.pendingVictoryModal', false);
    state.markLevelCompleted('act1_combat_zone');
    this.inHammerheadSquare = false;
    this.host.setRainOverride?.(null);
    this.host.setPhase('victory');
    eventBus.emit('audio:mode', { mode: 'victory' });
    this.syncZoneParty(this.host.getZoneId());
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());

    eventBus.emit('modal:open', {
      id: 'victory',
      data: this.getVictorySummary(),
    });
  }
}
