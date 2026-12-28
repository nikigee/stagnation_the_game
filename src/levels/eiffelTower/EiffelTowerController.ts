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
  buildEiffelAct1EnoraDialogue,
  buildEiffelAct3MitchDepartureDialogue,
  buildEiffelCodecHint,
  buildEiffelRoundtableHubDialogue,
  buildEiffelRoundtableIntroDialogue,
  buildRoundtableTopicDialogue,
  type EiffelDialogueCallbacks,
} from '@/data/dialogues/eiffelTowerDialogues';
import {
  ENORA_ADVANCE_CREDITS,
  ENORA_ADVANCE_STIMS,
  ENORA_KOSTIKA_STIMS,
  describeC208Theory,
  describeEnoraDealTerms,
  describeHoustonEiffelTrust,
  describeNanoDigitalDisclosure,
  getDiscussedTopicCount,
  getEiffelObjectiveText,
  type EiffelDealTerms,
  type EiffelTopicId,
} from './eiffelRules';
import { EIFFEL_LEVEL_DEFINITION } from './eiffelMapData';

const KOSTIKA_FOREIGNLEGION_NOTE =
  'Transferred out of EU prison into a ForeignLegion holding cell as VP Enora’s leverage.';

export class EiffelTowerController implements LevelController {
  private host: LevelHostContext;
  private callbacks: EiffelDialogueCallbacks;

  private animTime = 0;
  private skylineGfx: Phaser.GameObjects.Graphics | null = null;
  private smokeGfx: Phaser.GameObjects.Graphics | null = null;
  private transientObjects: Phaser.GameObjects.GameObject[] = [];
  private tickHandler: ((_time: number, deltaMs: number) => void) | null = null;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.callbacks = {
      onShowKostikaTablet: () => this.handleShowKostikaTablet(),
      onHideKostikaTablet: () => this.handleHideKostikaTablet(),
      onLogForeignLegionBounty: () => this.handleLogForeignLegionBounty(),
      onChooseNanoDigitalDisclosure: (told) => this.handleChooseNanoDigitalDisclosure(told),
      onChooseDealTerms: (terms) => this.handleChooseDealTerms(terms),
      onEnoraDepart: () => this.handleEnoraDepart(),
      onHoustonStepAway: () => this.handleHoustonStepAway(),
      onHoustonReturn: () => this.handleHoustonReturn(),
      onSelectRoundtableTopic: (topic) => this.handleSelectRoundtableTopic(topic),
      onSetHoustonTrust: (trusts) => this.handleSetHoustonTrust(trusts),
      onReturnToRoundtableHub: () => this.openRoundtableHub(),
      onStartMitchDepartureCall: () => this.handleStartMitchDepartureCall(),
      onCompleteEpisode: () => this.handleCompleteEpisode(),
    };

    this.host.scene.events?.once?.(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupVisuals();
    });
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation(
      'act1_eiffel_tower',
      EIFFEL_LEVEL_DEFINITION.defaultZoneId,
    );

    if (state.getPartyMember('kostika').note !== KOSTIKA_FOREIGNLEGION_NOTE) {
      state.setPartyStatus('kostika', 'absent', KOSTIKA_FOREIGNLEGION_NOTE);
    }

    if (state.getFlag('eiffel.completed')) {
      this.host.setPhase('victory');
      this.host.setCameraOverride(760, 420);
      eventBus.emit('audio:mode', { mode: 'victory' });
      this.host.refreshHUD();
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
      return;
    }

    // Resume gracefully into the current visual-novel movement if loaded from save
    if (fromSave && state.getFlag('eiffel.enoraDeparted') && !dialogue.isOpen()) {
      this.positionCrewAtTable();
      this.host.setCameraOverride(730, 420);
      eventBus.emit('audio:mode', { mode: 'conspiracy_debrief' });
      if (state.getFlag('eiffel.mitchCallStarted')) {
        dialogue.enqueue(buildEiffelAct3MitchDepartureDialogue(this.callbacks));
      } else {
        this.openRoundtableHub();
      }
      this.host.refreshHUD();
      return;
    }

    // Fresh start: auto-directed elevator arrival -> pan onto Enora's panoramic seafood table!
    if (!dialogue.isOpen()) {
      this.playOpeningArrivalChoreography();
    }
  }

  onZoneEntered(zoneId: string): void {
    const { state, combat } = this.host;
    state.setCurrentLocation('act1_eiffel_tower', zoneId);
    this.host.setTurret(null);
    this.host.clearEnemies();
    this.cleanupVisuals();

    this.createSkylineAndSmokeRenderers();
    this.syncRestaurantCast();

    this.host.setPhase(state.getFlag('eiffel.completed') ? 'victory' : 'explore');
    eventBus.emit('audio:mode', {
      mode: state.getFlag('eiffel.completed')
        ? 'victory'
        : state.getFlag('eiffel.enoraDeparted')
          ? 'conspiracy_debrief'
          : 'eiffel_lounge',
    });

    combat.clearTransient();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  onUpdate(_dt: number, _zoneId: string): void {
    // Pure visual-novel episode — animated skyline & smoke tick continuously via scene update hook
  }

  onPlayerFire(_zoneId: string): boolean {
    // Pure cinematic VN episode — disable weapon discharge inside Le Sommet restaurant
    return true;
  }

  getObjectiveText(): string {
    return getEiffelObjectiveText(this.host.state);
  }

  onCallCodec(): void {
    if (this.host.dialogue.isOpen() || this.host.cutscene.isActive()) return;
    this.host.dialogue.enqueue(buildEiffelCodecHint(this.host.state));
  }

  getInteractables(_zoneId: string): InteractableRuntime[] {
    const { state } = this.host;
    if (this.host.getPhase() === 'cutscene') return [];

    // Once completed, allow reopening the Episode 6 Victory Debrief or re-checking table
    if (state.getFlag('eiffel.completed')) {
      return [
        {
          id: 'review_ep6_debrief',
          x: 696,
          y: 420,
          radius: 140,
          label: 'REVIEW EPISODE 6 DEBRIEF & CONSPIRACY NOTES',
          badge: 'SUMMARY',
          throughGlass: true,
          highlightColor: 0xfbbf24,
          action: () => {
            eventBus.emit('modal:open', {
              id: 'victory',
              data: this.getVictorySummary(),
            });
          },
        },
      ];
    }

    // Fallback safety interactable in case dialogue was ever cleared externally
    if (!this.host.dialogue.isOpen()) {
      return [
        {
          id: 'resume_eiffel_meeting',
          x: 696,
          y: 420,
          radius: 220,
          label: state.getFlag('eiffel.enoraDeparted')
            ? 'RESUME CONSPIRACY ROUNDTABLE'
            : 'APPROACH VP ENORA’S TABLE',
          badge: 'STORY',
          throughGlass: true,
          highlightColor: 0xfbbf24,
          action: () => {
            if (state.getFlag('eiffel.mitchCallStarted')) {
              this.host.dialogue.enqueue(
                buildEiffelAct3MitchDepartureDialogue(this.callbacks),
              );
            } else if (state.getFlag('eiffel.enoraDeparted')) {
              this.openRoundtableHub();
            } else {
              this.host.dialogue.enqueue(buildEiffelAct1EnoraDialogue(this.callbacks));
            }
          },
        },
      ];
    }

    return [];
  }

  onEnemyKilled(_enemy: Enemy): void {
    // Pure visual-novel episode — no combat encounters
  }

  onTurretDestroyed(): void {
    // Pure visual-novel episode — no turrets
  }

  onRestartEncounter(): void {
    const { state } = this.host;
    state.setFlag('eiffel.tabletActive', false);
    this.positionCrewAtTable();
    this.host.setPhase('explore');
    this.host.refreshHUD();
  }

  getVictorySummary(): VictorySummaryData {
    const { state } = this.host;
    const stats = state.getStats();
    return {
      levelId: 'act1_eiffel_tower',
      title: 'EIFFEL TOWER — THE DEAL IS STRUCK',
      nextLeadTitle: 'NEXT: CATHÉDRALE NOTRE-DAME DE PARIS (11:55 PM)',
      debriefParagraph:
        'Five hundred feet above curfewed Paris, ForeignLegion Vice President Enora cornered the Renegades over a seafood dinner using Kostika’s EU prison transfer as leverage—openly admitting her PMC waited for the ENS crisis to drive Brussels’s bounty up. After Enora walked out and Houston stepped into a corner for an unsettling private call from his Verge higher-ups, the crew pieced the megacorp web together with Mitch over Codec 140.85: NanoDigital backing the ENS with PROJECT: Athena, the symbiosis between EU power and peacetime PMCs, Verge’s mysterious angle, and Marcus’s sighting of the barcode “C208” on the cyborg ninja’s arm. Returning pale and newly assigned full-time as a Verge “journalist,” Houston rejoined the table as Mitch boarded the last red-eye out of Charles de Gaulle—hand-carrying Damian’s Suites La Rosière drives straight to the New York DA’s office while keeping 140.85 live for Notre Dame.',
      highlights: [
        { label: 'NANODIGITAL INTEL', value: describeNanoDigitalDisclosure(state) },
        { label: 'FOREIGNLEGION CONTRACT', value: describeEnoraDealTerms(state) },
        {
          label: 'CONSPIRACY ROUNDTABLE',
          value: `${getDiscussedTopicCount(state)} / 4 Threads Analyzed (NanoDigital, PMC, Verge, C208)`,
        },
        { label: 'HOUSTON TRUST READ', value: describeHoustonEiffelTrust(state) },
        { label: 'CYBORG NINJA LEAD', value: describeC208Theory(state) },
        {
          label: 'MITCH’S NEXT MOVE',
          value: 'Red-Eye from CDG to NY DA’s Office with Damian’s Drives (Live on 140.85)',
        },
      ],
      evidenceFound: state.getEvidenceCount('act1_eiffel_tower'),
      evidenceTotal: state.getTotalEvidenceForLevel('act1_eiffel_tower'),
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      nextLevelId: 'act1_notre_dame',
      nextLevelLabel: 'CONTINUE TO EP. 7: NOTRE DAME FINALE ▶',
    };
  }

  // =========================================================================
  // AUTO-DIRECTED VISUAL-NOVEL CHOREOGRAPHY & DIALOGUE CALLBACKS
  // =========================================================================

  private playOpeningArrivalChoreography(): void {
    const { cutscene } = this.host;
    const player = this.host.getPlayer();
    player.setPosition(235, 420);

    const allies = this.host.getPartyAllies();
    const marcus = allies.get('marcus');
    const skye = allies.get('skye');
    const houston = allies.get('houston');
    const rayner = allies.get('npc_rayner');

    let finished = false;
    const startTalk = () => {
      if (finished) return;
      finished = true;
      this.positionCrewAtTable();
      this.host.setCameraOverride(725, 420);
      this.host.dialogue.enqueue(buildEiffelAct1EnoraDialogue(this.callbacks));
    };

    cutscene.start(
      [
        {
          durationSec: 1.55,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'elevator_ding' });
            this.host.setCameraOverride(420, 420);
          },
          onUpdate: (_dt, _el, progress) => {
            const ease = 1 - Math.pow(1 - progress, 3);
            player.setPosition(Phaser.Math.Linear(235, 588, ease), 420);
            marcus?.setPosition(
              Phaser.Math.Linear(205, 616, ease),
              Phaser.Math.Linear(372, 344, ease),
            );
            skye?.setPosition(
              Phaser.Math.Linear(192, 616, ease),
              Phaser.Math.Linear(468, 496, ease),
            );
            houston?.setPosition(
              Phaser.Math.Linear(215, 558, ease),
              Phaser.Math.Linear(495, 472, ease),
            );
            rayner?.setPosition(
              Phaser.Math.Linear(310, 825, ease),
              Phaser.Math.Linear(420, 345, ease),
            );
            this.host.setCameraOverride(Phaser.Math.Linear(420, 725, ease), 420);
          },
        },
      ],
      startTalk,
      startTalk,
    );
  }

  private positionCrewAtTable(): void {
    const player = this.host.getPlayer();
    player.setPosition(588, 420);
    const allies = this.host.getPartyAllies();
    allies.get('marcus')?.setPosition(616, 344);
    allies.get('marcus')?.setRotation(0.45);
    allies.get('skye')?.setPosition(616, 496);
    allies.get('skye')?.setRotation(-0.45);
    if (this.host.state.getFlag('eiffel.houstonAway')) {
      allies.get('houston')?.setPosition(345, 225);
      allies.get('houston')?.setRotation(-Math.PI * 0.72);
    } else {
      allies.get('houston')?.setPosition(558, 472);
      allies.get('houston')?.setRotation(-0.2);
    }
    allies.get('npc_rayner')?.setPosition(825, 345);
    allies.get('npc_rayner')?.setRotation(Math.PI * 0.82);
  }

  private handleLogForeignLegionBounty(): void {
    const { state } = this.host;
    state.addEvidence('ep6_foreignlegion_bounty');
    eventBus.emit('toast:show', {
      text: 'CLUE LOGGED: FOREIGNLEGION PEACETIME BOUNTY SCHEME',
      color: '#fbbf24',
    });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleShowKostikaTablet(): void {
    const { state } = this.host;
    state.setFlag('eiffel.tabletActive', true);
    state.setFlag('eiffel.kostikaShown', true);
    state.addEvidence('ep6_kostika_leverage');
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleHideKostikaTablet(): void {
    const { state } = this.host;
    state.setFlag('eiffel.tabletActive', false);
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  private handleChooseNanoDigitalDisclosure(toldEnora: boolean): void {
    const { state } = this.host;
    state.setFlag('eiffel.toldEnoraNanoDigital', toldEnora);
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleChooseDealTerms(terms: EiffelDealTerms): void {
    const { state } = this.host;
    if (state.getFlag('eiffel.dealAwarded')) return;

    state.setFlag('eiffel.dealAwarded', true);
    state.setFlag('eiffel.dealTerms', terms);

    if (terms === 'mercenary_advance') {
      state.addCredits(ENORA_ADVANCE_CREDITS);
      state.addStims(ENORA_ADVANCE_STIMS);
      eventBus.emit('toast:show', {
        text: `CONTRACT ADVANCE: +$${ENORA_ADVANCE_CREDITS} & +${ENORA_ADVANCE_STIMS} STIMS`,
        color: '#33ff88',
      });
    } else if (terms === 'kostika_guarantee') {
      state.addStims(ENORA_KOSTIKA_STIMS);
      state.setPartyStatus(
        'kostika',
        'absent',
        'ForeignLegion time-locked release order signed — walks free pending Notre Dame.',
      );
      eventBus.emit('toast:show', {
        text: `KOSTIKA RELEASE LOGGED (+${ENORA_KOSTIKA_STIMS} STIM & CORDON PASS)`,
        color: '#38bdf8',
      });
    } else {
      eventBus.emit('toast:show', {
        text: 'REFUSED FOREIGNLEGION PAYOUT — PRINCIPLES HELD',
        color: '#c084fc',
      });
    }

    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleEnoraDepart(): void {
    const { cutscene, state } = this.host;
    state.setFlag('eiffel.tabletActive', false);
    state.setFlag('eiffel.enoraDeparted', true);
    this.host.rebuildZoneWallsAndProps();
    this.host.saveManager.save(state.serialize());

    const allies = this.host.getPartyAllies();
    const enora = allies.get('npc_enora');
    const rayner = allies.get('npc_rayner');
    const guard1 = allies.get('npc_fl_guard_1');
    const guard2 = allies.get('npc_fl_guard_2');

    let done = false;
    const finishWalkout = () => {
      if (done) return;
      done = true;
      this.syncRestaurantCast();
      this.positionCrewAtTable();
      this.host.setCameraOverride(735, 420);
      eventBus.emit('audio:mode', { mode: 'conspiracy_debrief' });
      this.host.refreshHUD();
      this.host.dialogue.enqueue(buildEiffelRoundtableIntroDialogue(this.callbacks));
    };

    cutscene.start(
      [
        {
          durationSec: 1.55,
          onStart: () => {
            enora?.setRotation(Math.PI);
            rayner?.setRotation(Math.PI);
            guard1?.setRotation(Math.PI);
            guard2?.setRotation(Math.PI);
          },
          onUpdate: (_dt, _el, progress) => {
            const ease = progress * progress * (3 - 2 * progress);
            enora?.setPosition(
              Phaser.Math.Linear(786, 115, ease),
              Phaser.Math.Linear(420, 420, ease),
            );
            rayner?.setPosition(
              Phaser.Math.Linear(825, 145, ease),
              Phaser.Math.Linear(345, 392, ease),
            );
            guard1?.setPosition(
              Phaser.Math.Linear(335, 125, ease),
              Phaser.Math.Linear(345, 445, ease),
            );
            guard2?.setPosition(
              Phaser.Math.Linear(335, 125, ease),
              Phaser.Math.Linear(495, 420, ease),
            );
            this.host.setCameraOverride(
              Phaser.Math.Linear(725, 580, Math.sin(progress * Math.PI) * 0.45),
              420,
            );
          },
        },
      ],
      finishWalkout,
      finishWalkout,
    );
  }

  private openRoundtableHub(): void {
    const { state, dialogue } = this.host;
    this.host.setCameraOverride(735, 420);
    this.host.refreshHUD();
    dialogue.enqueue(buildEiffelRoundtableHubDialogue(state, this.callbacks));
  }

  private handleSelectRoundtableTopic(topic: EiffelTopicId): void {
    const { state, dialogue } = this.host;
    state.setFlag(`eiffel.topic.${topic}`, true);

    const count = getDiscussedTopicCount(state);
    if (count >= 2 && !state.hasEvidence('ep6_conspiracy_web')) {
      state.addEvidence('ep6_conspiracy_web');
      eventBus.emit('toast:show', {
        text: 'CLUE LOGGED: PARIS MEGACORP CONSPIRACY WEB',
        color: '#c084fc',
      });
    }

    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
    dialogue.enqueue(buildRoundtableTopicDialogue(topic, state, this.callbacks));
  }

  private handleHoustonStepAway(): void {
    const { state } = this.host;
    state.setFlag('eiffel.houstonAway', true);
    const houston = this.host.getPartyAllies().get('houston');
    houston?.setPosition(345, 225);
    houston?.setRotation(-Math.PI * 0.72);
    this.host.saveManager.save(state.serialize());
  }

  private handleHoustonReturn(): void {
    const { state } = this.host;
    state.setFlag('eiffel.houstonAway', false);
    const houston = this.host.getPartyAllies().get('houston');
    houston?.setPosition(558, 472);
    houston?.setRotation(-0.2);
    this.host.saveManager.save(state.serialize());
  }

  private handleSetHoustonTrust(trusts: boolean): void {
    const { state } = this.host;
    state.setFlag('eiffel.trustHouston', trusts);
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleStartMitchDepartureCall(): void {
    const { state, dialogue } = this.host;
    state.setFlag('eiffel.mitchCallStarted', true);
    state.addEvidence('ep6_conspiracy_web');
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
    dialogue.enqueue(buildEiffelAct3MitchDepartureDialogue(this.callbacks));
  }

  private handleCompleteEpisode(): void {
    const { cutscene, state } = this.host;
    state.addEvidence('ep6_foreignlegion_bounty');
    state.addEvidence('ep6_kostika_leverage');
    state.addEvidence('ep6_conspiracy_web');
    state.addEvidence('ep6_mitch_ny_flight');
    state.setFlag('eiffel.completed', true);
    state.markLevelCompleted('act1_eiffel_tower');
    this.host.saveManager.save(state.serialize());

    let done = false;
    const finishOutro = () => {
      if (done) return;
      done = true;
      this.host.setCameraOverride(920, 420);
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      this.host.refreshHUD();
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
    };

    cutscene.start(
      [
        {
          durationSec: 1.4,
          onUpdate: (_dt, _el, progress) => {
            const ease = 1 - Math.pow(1 - progress, 3);
            this.host.setCameraOverride(Phaser.Math.Linear(735, 920, ease), 420);
          },
        },
      ],
      finishOutro,
      finishOutro,
    );
  }

  // =========================================================================
  // CAST STAGING & LIVE ANIMATED PARIS SKYLINE / CIGARETTE SMOKE RENDERER
  // =========================================================================

  private syncRestaurantCast(): void {
    const { state } = this.host;
    const enoraGone = Boolean(state.getFlag('eiffel.enoraDeparted'));
    const houstonAway = Boolean(state.getFlag('eiffel.houstonAway'));

    const spawns: PartySpawnConfig[] = [
      { id: 'marcus', x: enoraGone ? 616 : 205, y: enoraGone ? 344 : 372, angle: 0.35 },
      { id: 'skye', x: enoraGone ? 616 : 192, y: enoraGone ? 496 : 468, angle: -0.35 },
      {
        id: 'houston',
        x: houstonAway ? 345 : enoraGone ? 558 : 215,
        y: houstonAway ? 225 : enoraGone ? 472 : 495,
        angle: houstonAway ? -Math.PI * 0.72 : -0.15,
      },
      // Quiet affluent corporate patrons at distant tables
      {
        id: 'affluent_diner_n',
        x: 560,
        y: 118,
        angle: Math.PI / 2,
        customProfile: {
          name: 'Corporate Patron',
          accentColor: '#94a3b8',
          accentHex: 0x94a3b8,
          textureKey: 'char_affluent_diner',
          combatCapable: false,
        },
      },
      {
        id: 'affluent_diner_s',
        x: 560,
        y: 722,
        angle: -Math.PI / 2,
        customProfile: {
          name: 'Corporate Patron',
          accentColor: '#94a3b8',
          accentHex: 0x94a3b8,
          textureKey: 'char_affluent_diner',
          combatCapable: false,
        },
      },
    ];

    if (!enoraGone) {
      spawns.push(
        {
          id: 'npc_enora',
          x: 786,
          y: 420,
          angle: Math.PI,
          customProfile: {
            name: 'VP Enora',
            accentColor: '#fbbf24',
            accentHex: 0xfbbf24,
            textureKey: 'char_enora',
            combatCapable: false,
          },
        },
        {
          id: 'npc_rayner',
          x: 310,
          y: 420,
          angle: 0,
          customProfile: {
            name: 'Rayner',
            accentColor: '#ff2a4b',
            accentHex: 0xff2a4b,
            textureKey: 'char_rayner',
            combatCapable: false,
          },
        },
        {
          id: 'npc_fl_guard_1',
          x: 335,
          y: 345,
          angle: 0,
          customProfile: {
            name: 'ForeignLegion',
            accentColor: '#ff2a4b',
            accentHex: 0xff2a4b,
            textureKey: 'char_fl_guard',
            combatCapable: false,
          },
        },
        {
          id: 'npc_fl_guard_2',
          x: 335,
          y: 495,
          angle: 0,
          customProfile: {
            name: 'ForeignLegion',
            accentColor: '#ff2a4b',
            accentHex: 0xff2a4b,
            textureKey: 'char_fl_guard',
            combatCapable: false,
          },
        },
      );
    }

    this.host.syncPartyAllies(spawns);
  }

  private createSkylineAndSmokeRenderers(): void {
    const { scene } = this.host;
    if (typeof scene.add?.graphics !== 'function') return;

    this.skylineGfx = scene.add.graphics().setDepth(14);
    this.smokeGfx = scene.add.graphics().setDepth(44);
    this.transientObjects.push(this.skylineGfx, this.smokeGfx);

    this.renderSkylineAndAtmosphere();

    if (typeof scene.events?.on === 'function') {
      this.tickHandler = (_time: number, deltaMs: number) => {
        if (this.host.getZoneId() !== 'eiffel_restaurant') return;
        this.animTime += Math.min(0.05, deltaMs / 1000);
        this.renderSkylineAndAtmosphere();
      };
      scene.events.on('update', this.tickHandler);
    }
  }

  private renderSkylineAndAtmosphere(): void {
    if (this.skylineGfx) {
      const g = this.skylineGfx;
      g.clear();

      // Glowing 2083 Paris metropolitan avenues far below the east panoramic glass (x: 988..1290)
      g.lineStyle(1, 0x38bdf8, 0.16);
      for (let y = 70; y < 780; y += 54) {
        g.lineBetween(992, y, 1286, y + Math.sin(y * 0.02) * 14);
      }

      // Shimmering dark ribbon of the Seine curving north-south across midnight Paris
      g.fillStyle(0x0a1e36, 0.72);
      g.fillRect(1065, 36, 46, 768);
      for (let i = 0; i < 14; i++) {
        const sy = 64 + i * 52;
        const drift = Math.sin(this.animTime * 1.4 + i) * 8;
        g.lineStyle(1.4, 0x38bdf8, 0.28);
        g.lineBetween(1072 + drift, sy, 1102 + drift, sy);
      }

      // Neon Paris towers & holographic billboards on the distant horizon
      const towers = [
        { x: 1175, y: 85, w: 38, h: 66, col: 0xc084fc },
        { x: 1225, y: 175, w: 46, h: 82, col: 0x00f0ff },
        { x: 1165, y: 555, w: 42, h: 74, col: 0xff4fd8 },
        { x: 1220, y: 660, w: 50, h: 92, col: 0x38bdf8 },
      ];
      for (const t of towers) {
        const pulse = 0.24 + 0.12 * Math.sin(this.animTime * 2.1 + t.y * 0.03);
        g.fillStyle(0x0c1324, 0.92);
        g.fillRect(t.x, t.y, t.w, t.h);
        g.fillStyle(t.col, pulse);
        g.fillRect(t.x + 5, t.y + 8, 8, t.h - 16);
      }

      // Iconic distant silhouette of Cathédrale Notre-Dame's twin gothic towers along the Seine!
      const ndX = 1170;
      const ndY = 350;
      const ndPulse = 0.25 + 0.14 * Math.sin(this.animTime * 2.6);
      g.fillStyle(0x110b1f, 0.95);
      g.fillRect(ndX, ndY, 54, 140);
      g.fillRect(ndX - 18, ndY + 8, 22, 42); // North bell tower
      g.fillRect(ndX - 18, ndY + 90, 22, 42); // South bell tower
      g.lineStyle(1.5, 0xc084fc, 0.55 + ndPulse * 0.4);
      g.strokeRect(ndX - 18, ndY + 8, 22, 42);
      g.strokeRect(ndX - 18, ndY + 90, 22, 42);
      // Faint eerie violet Shroud aura pulsing over Notre Dame ahead of midnight
      g.fillStyle(0xc84bff, ndPulse * 0.35);
      g.fillCircle(ndX + 12, ndY + 70, 34 + Math.sin(this.animTime * 3) * 5);
    }

    if (this.smokeGfx) {
      const s = this.smokeGfx;
      s.clear();

      // Enora's cigarette smoke curling upward right beneath the NO SMOKING placard
      if (!this.host.state.getFlag('eiffel.enoraDeparted')) {
        for (let i = 0; i < 4; i++) {
          const cycle = (this.animTime * 0.48 + i * 0.25) % 1;
          const px = 776 + Math.sin(this.animTime * 2.2 + i * 1.4) * (5 + cycle * 12);
          const py = 414 - cycle * 58;
          const r = 3 + cycle * 8;
          const alpha = (1 - cycle) * 0.28;
          s.fillStyle(0xe2e8f0, alpha);
          s.fillCircle(px, py, r);
        }
        // Subtle glowing orange ember tip
        s.fillStyle(0xff5a1f, 0.85);
        s.fillCircle(775, 418, 2.2);
      }

      // Crimson holo-projection shimmer above Kostika's live feed tablet when active
      if (this.host.state.getFlag('eiffel.tabletActive')) {
        const pulse = 0.22 + 0.14 * Math.sin(this.animTime * 6);
        s.fillStyle(0xff2a4b, pulse);
        s.fillCircle(672, 432, 22 + Math.sin(this.animTime * 5) * 4);
        s.lineStyle(1.4, 0xff2a4b, 0.72);
        s.strokeCircle(672, 432, 16);
      }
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
    this.skylineGfx = null;
    this.smokeGfx = null;
  }
}
