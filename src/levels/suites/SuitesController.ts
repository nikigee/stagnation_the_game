import Phaser from 'phaser';
import type {
  DialogueNode,
  InteractableRuntime,
  VictorySummaryData,
} from '@/core/Types';
import type { LevelController, LevelHostContext } from '@/levels/LevelRegistry';
import type { Enemy } from '@/entities/Enemy';
import { Turret } from '@/entities/Turret';
import { EVIDENCE_BY_ID } from '@/data/evidence';
import { eventBus } from '@/core/EventBus';
import {
  buildBurnerPhoneDialogue,
  buildContextualMitchCodec,
  buildElevatorDialogue,
  buildEliseStandoffDialogue,
  buildIntroCodec,
  buildPartyDialogue,
  buildSavDialogue,
  buildVendingDialogue,
  type SuitesDialogueCallbacks,
} from '@/data/dialogues/suitesDialogues';
import {
  describeEliseOutcome,
  describeSuitesEntryRoute,
  getSuitesObjectiveText,
  shouldTriggerSuitesBreach,
} from './suitesRules';

export class SuitesController implements LevelController {
  private host: LevelHostContext;
  private dialogueCallbacks: SuitesDialogueCallbacks;
  private psyWaveRing: Phaser.GameObjects.Arc | null = null;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.dialogueCallbacks = {
      onUnlockFrontDoor: (route) => this.handleUnlockFrontDoor(route),
      onBuyStim: () => this.handleBuyStim(),
      onTakeElevatorToFloor2: () => this.goToFloor2FromLobby(),
      onEliseCalm: () => this.handleEliseResolved('calm'),
      onEliseThreaten: () => this.handleEliseResolved('threaten'),
      onEliseFight: () => this.handleEliseHostile(),
      onFinishChapter: () => this.completeChapter(),
    };
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation('act1_suites_la_rosiere', state.getCurrentZoneId() || 'floor1_street_lobby');

    if (!fromSave && !state.getFlag('suites.introPlayed')) {
      state.setFlag('suites.introPlayed', true);
      dialogue.enqueue(buildIntroCodec());
    } else if (fromSave && state.getFlag('suites.completed')) {
      // Returning to a completed Episode 2 save: reopen debrief so player can advance to Ep. 3
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
    } else if (
      fromSave &&
      state.getFlag('suites.ensDefeated') &&
      state.getFlag('suites.leaderPhoneLooted') &&
      !state.getFlag('suites.completed')
    ) {
      // Returning to a save taken after looting the burner phone but before the debrief fired
      dialogue.enqueue(buildBurnerPhoneDialogue(this.dialogueCallbacks));
    }
    this.host.saveManager.save(state.serialize());
  }

  onZoneEntered(zoneId: string): void {
    const { state, combat, dialogue } = this.host;
    state.setCurrentLocation('act1_suites_la_rosiere', zoneId);

    if (zoneId === 'floor1_street_lobby') {
      this.host.setTurret(null);
      this.syncFloor1Party();

      if (state.getFlag('suites.breachAlerted') && !state.getFlag('suites.breachDone')) {
        this.startBreachCutscene();
      } else if (state.getFlag('suites.breachDone') && !state.getFlag('suites.ensDefeated')) {
        // Resuming mid-combat or post-restart
        this.spawnEnsHitSquad();
        this.host.setPhase('combat');
        eventBus.emit('audio:mode', { mode: 'combat' });
      } else if (state.getFlag('suites.ensDefeated')) {
        if (!state.getFlag('suites.leaderPhoneLooted') && !state.getFlag('suites.burnerPhoneVisible')) {
          state.setFlag('suites.burnerPhoneVisible', true);
        }
        this.host.setPhase(state.getFlag('suites.completed') ? 'victory' : 'postcombat');
      }
    } else if (zoneId === 'floor2_apartment') {
      this.host.syncPartyAllies([]);
      const turretAlive = !state.getFlag('suites.turretDestroyed');
      const turret = new Turret(this.host.scene, 445, 180, turretAlive);
      this.host.setTurret(turret);

      if (state.getFlag<string>('suites.eliseOutcome') === 'hostile') {
        this.host.spawnEnemy('elise', 'elise_hostile', 665, 345);
      }

      if (!state.getFlag('suites.floor2IntroPlayed')) {
        state.setFlag('suites.floor2IntroPlayed', true);
        const viaBalcony = state.getFlag<string>('suites.entryRoute') === 'balcony_bridge';
        dialogue.enqueue([
          {
            speaker: 'MITCH [CODEC]',
            portrait: 'mitch',
            mode: 'codec',
            freq: 'FREQ 140.85',
            text: viaBalcony
              ? 'Smooth climb, Pliskin. You’re on the overpass right outside Damian’s open balcony. Vault across—just stay alert, paranoid hackers never leave doors unlocked for nothing.'
              : 'You’re in Damian’s apartment. Place is drenched in red neon from Arasake Noodle Soup across the street. Keep your head on a swivel—hackers love booby traps.',
          },
        ]);
      }

      combat.clearTransient();
    }

    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  onUpdate(_dt: number, zoneId: string): void {
    const { state } = this.host;
    const player = this.host.getPlayer();
    const phase = this.host.getPhase();

    if (zoneId === 'floor2_apartment' && phase === 'explore' && !this.host.dialogue.isOpen()) {
      // Auto-trigger Elise standoff when Pliskin enters Damian's bedroom (from kitchen OR balcony!)
      if (!state.getFlag('suites.eliseMet')) {
        const inBedroom = player.x >= 565 && player.x <= 785 && player.y >= 245 && player.y <= 470;
        if (inBedroom) {
          this.triggerEliseStandoff(player.x > 730);
        }
      }
    }
  }

  getObjectiveText(): string {
    return getSuitesObjectiveText(
      this.host.state,
      this.host.getZoneId(),
      this.host.getPhase(),
    );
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
    const { state } = this.host;
    const phase = this.host.getPhase();
    const list: InteractableRuntime[] = [];

    if (zoneId === 'floor1_street_lobby') {
      // Sav at Exterior Security Intercom (accessible from street OR inside lobby before breach!)
      if (!state.getFlag('suites.breachDone') && phase === 'explore') {
        list.push({
          id: 'sav_intercom',
          x: 720,
          y: 445,
          radius: 76,
          label: 'BUZZ SAV (SECURITY INTERCOM)',
          throughGlass: true,
          highlightColor: 0xff2a4b,
          action: () => {
            this.host.dialogue.enqueue(buildSavDialogue(state, this.dialogueCallbacks));
          },
        });
      }

      // West Side Alley Electronic Lock
      if (!state.getFlag('suites.sideDoorUnlocked') && phase === 'explore') {
        list.push({
          id: 'side_alley_hack',
          x: 132,
          y: 320,
          radius: 56,
          label: 'HACK SIDE ALLEY LOCK',
          badge: 'BYPASS',
          highlightColor: 0x33ff88,
          action: () => this.handleSideAlleyHack(),
        });
      }

      // Route 3: Arasake Noodle Soup Back Access -> Overpass Bridge (Floor 2)
      if (phase === 'explore' || phase === 'postcombat' || phase === 'victory') {
        list.push({
          id: 'overpass_climb',
          x: 965,
          y: 590,
          radius: 62,
          label: 'CLIMB OVERPASS ACCESS TO FLOOR 2',
          badge: 'BALCONY ROUTE',
          highlightColor: 0xffb000,
          action: () => {
            if (!state.getFlag('suites.entryRoute')) {
              state.setFlag('suites.entryRoute', 'balcony_bridge');
            }
            eventBus.emit('audio:sfx', { name: 'door' });
            this.host.transitionZone('floor2_apartment', 1015, 540);
          },
        });
      }

      // Inside Lobby Fixtures
      if (phase === 'explore' || phase === 'postcombat' || phase === 'victory') {
        list.push({
          id: 'elevator',
          x: 775,
          y: 122,
          radius: 54,
          label: 'ELEVATOR (FLOOR 2)',
          highlightColor: 0x00f0ff,
          action: () => {
            this.host.dialogue.enqueue(buildElevatorDialogue(this.dialogueCallbacks));
          },
        });

        list.push({
          id: 'stairs_up',
          x: 675,
          y: 122,
          radius: 54,
          label: 'STAIRS TO FLOOR 2',
          highlightColor: 0x00f0ff,
          action: () => this.goToFloor2FromLobby(),
        });

        list.push({
          id: 'zetatech_vending',
          x: 205,
          y: 145,
          radius: 56,
          label: 'ZETATECH VENDING MACHINE',
          badge: '€75 STIM',
          highlightColor: 0x38bdf8,
          action: () => {
            this.host.dialogue.enqueue(buildVendingDialogue(state, this.dialogueCallbacks));
          },
        });
      }

      // Party Members (available when not in active gunfire)
      if (phase !== 'combat' && phase !== 'cutscene') {
        const allies = this.host.getPartyAllies();
        for (const id of ['marcus', 'houston', 'skye', 'kostika'] as const) {
          const ally = allies.get(id);
          if (!ally) continue;
          const isKo = id === 'kostika' && state.getPartyMember('kostika').status === 'ko';
          list.push({
            id: `talk_${id}`,
            x: ally.x,
            y: ally.y,
            radius: 54,
            label: isKo ? 'CHECK ON KOSTIKA' : `TALK TO ${ally.profile.name.toUpperCase()}`,
            highlightColor: ally.profile.accentHex,
            action: () => {
              this.host.dialogue.enqueue(buildPartyDialogue(id, state, phase));
            },
          });
        }
      }

      // Post-combat ENS Squad Leader Burner Phone (or persistent Ep. 3 debrief/continue trigger)
      if (phase === 'postcombat' && !state.getFlag('suites.leaderPhoneLooted')) {
        list.push({
          id: 'loot_burner_phone',
          x: 455,
          y: 315,
          radius: 60,
          label: 'LOOT ENS LEADER’S BURNER PHONE',
          badge: 'OBJECTIVE',
          highlightColor: 0xffb000,
          action: () => {
            state.setFlag('suites.leaderPhoneLooted', true);
            state.unlockLore('bituitus_oxxo');
            eventBus.emit('audio:sfx', { name: 'pickup' });
            this.host.rebuildZoneWallsAndProps();
            this.host.refreshHUD();
            this.host.dialogue.enqueue(buildBurnerPhoneDialogue(this.dialogueCallbacks));
          },
        });
      } else if (
        (phase === 'postcombat' || phase === 'victory') &&
        state.getFlag('suites.leaderPhoneLooted')
      ) {
        list.push({
          id: 'reopen_ep2_debrief',
          x: 455,
          y: 315,
          radius: 64,
          label: 'OPEN DEBRIEF // CONTINUE TO EP. 3',
          badge: 'NEXT EPISODE',
          highlightColor: 0x33ff88,
          action: () => this.completeChapter(),
        });
      }
    } else if (zoneId === 'floor2_apartment') {
      // Stairs down to Floor 1 Lobby
      list.push({
        id: 'stairs_down',
        x: 215,
        y: 535,
        radius: 56,
        label: 'STAIRS TO FLOOR 1 (LOBBY)',
        highlightColor: state.getFlag('suites.breachAlerted') ? 0xff2a4b : 0x00f0ff,
        action: () => {
          state.setFlag('suites.lobbyEntered', true);
          state.setFlag('suites.frontDoorUnlocked', true);
          eventBus.emit('audio:sfx', { name: 'door' });
          this.host.transitionZone('floor1_street_lobby', 675, 165);
        },
      });

      // Overpass ladder down to Street (Arasake back alley)
      list.push({
        id: 'overpass_down',
        x: 1015,
        y: 565,
        radius: 56,
        label: 'CLIMB DOWN TO STREET',
        highlightColor: 0xffb000,
        action: () => {
          eventBus.emit('audio:sfx', { name: 'door' });
          this.host.transitionZone('floor1_street_lobby', 965, 590);
        },
      });

      // Vault Overpass -> Balcony
      list.push({
        id: 'vault_to_balcony',
        x: 964,
        y: 404,
        radius: 54,
        label: 'VAULT ACROSS TO DAMIAN’S BALCONY',
        badge: 'JUMP',
        throughGlass: true,
        highlightColor: 0x33ff88,
        action: () => this.performBalconyVault(856, 404),
      });

      // Vault Balcony -> Overpass
      list.push({
        id: 'vault_to_overpass',
        x: 874,
        y: 404,
        radius: 48,
        label: 'VAULT BACK TO OVERPASS BRIDGE',
        throughGlass: true,
        highlightColor: 0xffb000,
        action: () => this.performBalconyVault(986, 404),
      });

      // 5 Evidence Points in Damian's Apartment
      list.push({
        id: 'ev_server',
        x: 745,
        y: 175,
        radius: 60,
        label: 'ACCESS SERVER RACK TERMINAL',
        badge: state.hasEvidence('server') ? 'LOGGED' : 'CLUE',
        highlightColor: 0x33ff88,
        action: () =>
          this.collectEvidence(
            'server',
            'Wait a second—PROJECT: Athena? What the hell is Athena, and what does the ENS have to do with it? The virus in Skye’s head was built to stop it, and Damian had an auto-wiping chat with someone called "Hades"... Pull everything.',
          ),
      });

      list.push({
        id: 'ev_balcony',
        x: 745,
        y: 515,
        radius: 60,
        label: 'EXAMINE BALCONY DESK & PHOTOS',
        badge: state.hasEvidence('balcony') ? 'LOGGED' : 'CLUE',
        highlightColor: 0x00f0ff,
        action: () =>
          this.collectEvidence(
            'balcony',
            'Telephoto shots of black sedans and code modules labelled "Hades’s code"... Damian knew the ENS was circling this block.',
          ),
      });

      list.push({
        id: 'ev_conspiracy',
        x: 188,
        y: 170,
        radius: 62,
        label: 'INSPECT CONSPIRACY WALL & BURNERS',
        badge: state.hasEvidence('conspiracy') ? 'LOGGED' : 'CLUE',
        highlightColor: 0xffb000,
        action: () =>
          this.collectEvidence(
            'conspiracy',
            'Cash-only euros, air-gapped router, Mars colony nuke theories... paranoid as hell, and turns out he wasn’t paranoid enough.',
          ),
      });

      list.push({
        id: 'ev_nopoz',
        x: 447,
        y: 444,
        radius: 78,
        label: 'EXAMINE NO-POZ & STIM STASH',
        badge: state.hasEvidence('nopoz') ? 'LOGGED' : 'CLUE',
        highlightColor: 0x00f0ff,
        action: () => {
          const bonusStim = !state.hasEvidence('nopoz');
          if (bonusStim) {
            state.addStims(1);
            this.host.combat.spawnFloatingText(447, 415, '+1 STIM-INJECTOR FOUND', '#33ff88');
          }
          this.collectEvidence(
            'nopoz',
            'NanoDigital Neuropozyne. Rejection Syndrome isn’t cheap to live with—good eye grabbing that spare stim-injector off the counter.',
          );
        },
      });

      list.push({
        id: 'ev_selfdestruct',
        x: 618,
        y: 162,
        radius: 60,
        label: 'READ SELF-DESTRUCT PROTOCOL NOTES',
        badge: state.hasEvidence('selfdestruct') ? 'LOGGED' : 'CLUE',
        highlightColor: 0xffb000,
        action: () =>
          this.collectEvidence(
            'selfdestruct',
            'Can’t delete it manually—it only triggers self-destruct after locating and destroying PROJECT: Athena. Wherever Athena lives, Skye’s life depends on us finding it.',
          ),
      });

      // Elise (manual interact if somehow not yet triggered)
      if (!state.getFlag('suites.eliseNpcHidden')) {
        list.push({
          id: 'talk_elise',
          x: 665,
          y: 345,
          radius: 62,
          label: 'CONFRONT ELISE',
          highlightColor: 0xd946ef,
          action: () => this.triggerEliseStandoff(false),
        });
      }
    }

    return list;
  }

  onEnemyKilled(_enemy: Enemy): void {
    const { state } = this.host;
    const remaining = this.host.getEnemies().filter((e) => e.alive);

    if (this.host.getZoneId() === 'floor2_apartment' && state.getFlag<string>('suites.eliseOutcome') === 'hostile') {
      if (remaining.length === 0) {
        state.setFlag('suites.eliseOutcome', 'hostile_defeated');
        this.host.combat.spawnFloatingText(this.host.getPlayer().x, this.host.getPlayer().y - 28, 'ELISE NEUTRALIZED', '#d946ef');
        this.host.refreshHUD();
      }
      return;
    }

    if (this.host.getPhase() === 'combat' && remaining.length === 0) {
      state.setFlag('suites.ensDefeated', true);
      state.setFlag('suites.burnerPhoneVisible', true);
      this.host.setPhase('postcombat');
      eventBus.emit('audio:mode', { mode: 'explore' });
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());

      this.host.dialogue.enqueue([
        {
          speaker: 'MITCH [CODEC]',
          portrait: 'mitch',
          mode: 'codec',
          freq: 'FREQ 140.85',
          text: 'Lobby clear! Hell of a firefight, Pliskin. Check on Kostika and grab the ENS squad leader’s burner phone off the floor—let’s see who sent them.',
        },
      ]);
    }
  }

  onTurretDestroyed(): void {
    this.host.state.setFlag('suites.turretDestroyed', true);
    this.host.refreshHUD();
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
    if (zoneId === 'floor1_street_lobby' && state.getFlag('suites.breachDone')) {
      this.host.getPlayer().setPosition(675, 165);
      this.host.setPhase('combat');
      state.setPartyStatus('kostika', 'ko', 'Knocked unconscious by ENS Psy-Mage Shroud blast.');
      this.syncFloor1Party();
      this.spawnEnsHitSquad();
      eventBus.emit('audio:mode', { mode: 'combat' });
    } else {
      this.host.getPlayer().setPosition(215, 515);
      this.host.setPhase('explore');
      if (state.getFlag<string>('suites.eliseOutcome') === 'hostile') {
        this.host.spawnEnemy('elise', 'elise_hostile', 665, 345);
      }
    }
    this.host.refreshHUD();
  }

  getVictorySummary(): VictorySummaryData {
    const { state } = this.host;
    const stats = state.getStats();
    return {
      levelId: 'act1_suites_la_rosiere',
      title: 'SUITES LA ROSIÈRE — CLEARED',
      nextLeadTitle: 'NEXT LEAD: OXXO CONVENIENCE STORE',
      debriefParagraph:
        'The ENS cleanup cell is neutralized. Sav didn’t survive the breach, Kostika is groaning on the hardwood floor after eating a Shroud blast mid-SCON charge, and Damian’s suite revealed PROJECT: Athena and his mysterious collaborator Hades. Bituitus’s burner phone points straight to the OXXO Convenience Store safe house.',
      highlights: [
        { label: 'INFILTRATION ROUTE', value: describeSuitesEntryRoute(state) },
        { label: 'ELISE STANDOFF', value: describeEliseOutcome(state) },
      ],
      evidenceFound: state.getEvidenceCount('act1_suites_la_rosiere'),
      evidenceTotal: state.getTotalEvidenceForLevel('act1_suites_la_rosiere'),
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      nextLevelId: 'act1_oxxo',
      nextLevelLabel: 'CONTINUE TO EP. 3: OXXO CONVENIENCE STORE ▶',
    };
  }

  // =========================================================================
  // INTERNAL SCRIPTED EVENTS
  // =========================================================================

  private syncFloor1Party(): void {
    const { state } = this.host;
    const lobbyEntered = Boolean(state.getFlag('suites.lobbyEntered'));
    const breachDone = Boolean(state.getFlag('suites.breachDone'));
    const kostikaKo = state.getPartyMember('kostika').status === 'ko';

    if (!lobbyEntered && !breachDone) {
      // Crew waits outside on the rainy rue near Arasake Noodle Soup
      this.host.syncPartyAllies([
        { id: 'marcus', x: 285, y: 538, angle: -Math.PI / 2 },
        { id: 'kostika', x: 375, y: 568, angle: -Math.PI / 2 },
        { id: 'skye', x: 545, y: 568, angle: -Math.PI / 2 },
        { id: 'houston', x: 675, y: 548, angle: -0.4 },
      ]);
      return;
    }

    if (breachDone) {
      // Tactical cover positions during & after ENS firefight
      this.host.syncPartyAllies([
        { id: 'marcus', x: 248, y: 315, angle: 0.25 },
        { id: 'houston', x: 590, y: 205, angle: 2.15 },
        { id: 'skye', x: 235, y: 175, angle: 0.7 },
        { id: 'kostika', x: 460, y: 262, angle: 0.2, ko: kostikaKo },
      ]);
      return;
    }

    // Crew moved inside the lobby after entry was opened
    this.host.syncPartyAllies([
      { id: 'marcus', x: 285, y: 365, angle: -0.2 },
      { id: 'houston', x: 580, y: 205, angle: 2.4 },
      { id: 'skye', x: 245, y: 168, angle: 0.5 },
      { id: 'kostika', x: 495, y: 365, angle: 0.1 },
    ]);
  }

  private handleUnlockFrontDoor(route: 'sav_bluff' | 'sav_bribe'): void {
    const { state, combat } = this.host;
    if (route === 'sav_bribe') {
      if (!state.spendCredits(50)) return;
      combat.spawnFloatingText(720, 420, '-€50 EUROCREDITS', '#ffb000');
    }
    state.setFlag('suites.frontDoorUnlocked', true);
    state.setFlag('suites.lobbyEntered', true);
    if (!state.getFlag('suites.entryRoute')) {
      state.setFlag('suites.entryRoute', route);
    }
    eventBus.emit('audio:sfx', { name: 'door' });
    combat.spawnFloatingText(455, 430, 'SLIDING DOORS UNLOCKED', '#00f0ff');
    this.syncFloor1Party();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  private handleSideAlleyHack(): void {
    const { state, combat, dialogue } = this.host;
    state.setFlag('suites.sideDoorUnlocked', true);
    state.setFlag('suites.lobbyEntered', true);
    if (!state.getFlag('suites.entryRoute')) {
      state.setFlag('suites.entryRoute', 'side_alley');
    }
    eventBus.emit('audio:sfx', { name: 'hack' });
    combat.spawnFloatingText(160, 320, 'MAG-LOCK BYPASSED', '#33ff88');
    this.syncFloor1Party();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();

    const usedScanner = Boolean(state.getFlag('grotto.techscannerLooted'));
    dialogue.enqueue([
      {
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: 'FREQ 140.85',
        text: usedScanner
          ? 'That Techscanner you lifted from the Grizzly Grotto tore right through their mag-lock! Your crew’s slipping in behind you—head upstairs to Floor 2.'
          : 'Clean bypass, Pliskin—just like Morocco. Your crew’s slipping in behind you. Head upstairs to Floor 2.',
      },
    ]);
  }

  private handleBuyStim(): void {
    const { state, combat } = this.host;
    if (!state.spendCredits(75)) return;
    state.addStims(1);
    eventBus.emit('audio:sfx', { name: 'pickup' });
    combat.spawnFloatingText(215, 130, '+1 STIM-INJECTOR (-€75)', '#33ff88');
    this.host.refreshHUD();
  }

  private goToFloor2FromLobby(): void {
    eventBus.emit('audio:sfx', { name: 'door' });
    this.host.transitionZone('floor2_apartment', 215, 505);
  }

  private performBalconyVault(destX: number, destY: number): void {
    const player = this.host.getPlayer();
    eventBus.emit('audio:sfx', { name: 'dash' });
    this.host.combat.spawnSparks(player.x, player.y, 0x00f0ff, 10, 140);
    player.setPosition(destX, destY);
    this.host.combat.spawnSparks(destX, destY, 0x33ff88, 10, 140);
    this.host.combat.spawnFloatingText(destX, destY - 26, 'BALCONY VAULT!', '#33ff88');
  }

  private triggerEliseStandoff(enteredFromBalcony: boolean): void {
    const { state } = this.host;
    state.setFlag('suites.eliseMet', true);
    this.host.getPlayer().stop();
    this.host.dialogue.enqueue(
      buildEliseStandoffDialogue(enteredFromBalcony, this.dialogueCallbacks),
    );
  }

  private handleEliseResolved(outcome: 'calm' | 'threaten'): void {
    const { state } = this.host;
    state.setFlag('suites.eliseOutcome', outcome);
    state.setFlag('suites.eliseNpcHidden', true);
    state.unlockLore('nanodigital_nopoz');
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  private handleEliseHostile(): void {
    const { state } = this.host;
    state.setFlag('suites.eliseOutcome', 'hostile');
    state.setFlag('suites.eliseNpcHidden', true);
    this.host.rebuildZoneWallsAndProps();
    this.host.spawnEnemy('elise', 'elise_hostile', 665, 345);
    this.host.combat.spawnFloatingText(665, 315, 'ELISE DRAWS MAGNUM!', '#d946ef');
  }

  private collectEvidence(id: string, mitchLine: string): void {
    const { state, combat, dialogue } = this.host;
    const item = EVIDENCE_BY_ID[id];
    if (!item) return;

    const isNew = state.addEvidence(id);
    eventBus.emit('audio:sfx', { name: 'pickup' });
    combat.spawnFloatingText(
      this.host.getPlayer().x,
      this.host.getPlayer().y - 28,
      isNew ? `CLUE LOGGED: ${item.shortTitle.toUpperCase()}` : 'CLUE REVIEWED',
      '#33ff88',
    );
    this.host.refreshHUD();

    const nodes: DialogueNode[] = [
      {
        speaker: 'CASE FILE // EVIDENCE',
        portrait: 'pliskin',
        mode: 'npc',
        freq: 'DOSSIER',
        text: `${item.title}\n\n${item.detail}`,
      },
    ];

    if (isNew) {
      nodes.push({
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'codec',
        freq: 'FREQ 140.85',
        text: mitchLine,
      });
    }

    if (shouldTriggerSuitesBreach(state)) {
      state.setFlag('suites.breachAlerted', true);
      state.setFlag('suites.lobbyEntered', true);
      state.setFlag('suites.frontDoorUnlocked', true);

      nodes.push({
        speaker: 'SYSTEM // DISTANT GUNFIRE',
        portrait: 'ens',
        mode: 'alert',
        freq: 'FLOOR 1',
        text: '*BANG! BANG! BANG!* Heavy shotgun blasts tear through the lobby downstairs! That came straight from Sav’s security booth!',
        onEnter: () => {
          eventBus.emit('audio:sfx', { name: 'shotgun' });
          combat.shake(0.012, 260);
        },
      });

      const viaBalcony = state.getFlag<string>('suites.entryRoute') === 'balcony_bridge';
      nodes.push({
        speaker: 'MITCH [CODEC]',
        portrait: 'mitch',
        mode: 'alert',
        freq: 'FREQ 140.85',
        text: viaBalcony
          ? 'Pliskin! An ENS black van just pulled up—your crew pushed into the lobby right as they blew through Sav! Get down the stairs to Floor 1 NOW!'
          : 'Pliskin! Did you hear that?! An ENS cleanup squad just hit the lobby and gunned down Sav! Get down to Floor 1 right now—your crew is pinned!',
      });
    }

    dialogue.enqueue(nodes);
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private startBreachCutscene(): void {
    const { state, combat, cutscene, scene } = this.host;
    state.setFlag('suites.breachDone', true);
    state.setFlag('suites.frontDoorUnlocked', true);
    this.host.setPhase('cutscene');
    this.host.rebuildZoneWallsAndProps();
    eventBus.emit('audio:mode', { mode: 'combat' });

    // Place crew for breach choreography
    this.host.syncPartyAllies([
      { id: 'marcus', x: 248, y: 315, angle: 0.3 },
      { id: 'houston', x: 590, y: 205, angle: 2.1 },
      { id: 'skye', x: 235, y: 175, angle: 0.7 },
      { id: 'kostika', x: 460, y: 335, angle: Math.PI / 2, ko: false },
    ]);

    this.spawnEnsHitSquad();
    this.host.setCameraOverride(460, 345);

    const finalizeCombatStart = () => {
      if (this.psyWaveRing) {
        this.psyWaveRing.destroy();
        this.psyWaveRing = null;
      }
      state.setPartyStatus('kostika', 'ko', 'Knocked unconscious by ENS Psy-Mage Shroud blast.');
      const kostika = this.host.getPartyAllies().get('kostika');
      if (kostika) {
        kostika.setPosition(460, 262);
        kostika.setKO(true);
      }
      this.host.clearCameraOverride();
      this.host.setPhase('combat');
      state.snapshotCheckpoint();
      combat.spawnFloatingText(this.host.getPlayer().x, this.host.getPlayer().y - 30, 'WEAPONS HOT!', '#ff2a4b');
      this.host.refreshHUD();
    };

    cutscene.start(
      [
        {
          durationSec: 0.85,
          onStart: () => {
            combat.spawnFloatingText(455, 420, 'ENS HIT SQUAD BREACH!', '#ff2a4b');
            combat.spawnFloatingText(460, 305, 'KOSTIKA: "SCON RAAAAGE!!"', '#fb923c');
            combat.shake(0.008, 200);
          },
          onUpdate: (dt) => {
            const kostika = this.host.getPartyAllies().get('kostika');
            if (kostika) {
              kostika.setPosition(kostika.x, kostika.y + 92 * dt);
            }
          },
        },
        {
          durationSec: 0.85,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'psy_blast' });
            combat.shake(0.015, 280);
            combat.spawnDecal(460, 390, 'fx_scorch');
            this.psyWaveRing = scene.add.circle(455, 430, 16, 0xc84bff, 0.22).setDepth(45);
            this.psyWaveRing.setStrokeStyle(4, 0xc84bff, 0.95);
          },
          onUpdate: (dt, _el, progress) => {
            if (this.psyWaveRing) {
              this.psyWaveRing.setRadius(16 + progress * 190);
              this.psyWaveRing.setAlpha(1 - progress * 0.85);
            }
            const kostika = this.host.getPartyAllies().get('kostika');
            if (kostika) {
              kostika.setPosition(kostika.x, Math.max(262, kostika.y - 220 * dt));
            }
          },
          onEnd: () => {
            if (this.psyWaveRing) {
              this.psyWaveRing.destroy();
              this.psyWaveRing = null;
            }
            const kostika = this.host.getPartyAllies().get('kostika');
            if (kostika) {
              kostika.setPosition(460, 262);
              kostika.setKO(true);
            }
            eventBus.emit('audio:sfx', { name: 'impact' });
            combat.spawnFloatingText(460, 240, 'KOSTIKA KNOCKED UNCONSCIOUS!', '#c84bff');
          },
        },
        {
          durationSec: 0.65,
        },
      ],
      finalizeCombatStart,
      finalizeCombatStart,
    );
  }

  private spawnEnsHitSquad(): void {
    this.host.clearEnemies();
    this.host.spawnEnemy('ens_psy', 'ens_psymage', 455, 415);
    this.host.spawnEnemy('ens_breacher', 'ens_breacher', 385, 430);
    this.host.spawnEnemy('ens_rifle_1', 'ens_rifle', 525, 430);
    this.host.spawnEnemy('ens_rifle_2', 'ens_rifle', 225, 325);
  }

  private completeChapter(): void {
    const { state } = this.host;
    state.setFlag('suites.completed', true);
    state.markLevelCompleted('act1_suites_la_rosiere');
    this.host.setPhase('victory');
    eventBus.emit('audio:mode', { mode: 'victory' });
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
    eventBus.emit('modal:open', {
      id: 'victory',
      data: this.getVictorySummary(),
    });
  }
}
