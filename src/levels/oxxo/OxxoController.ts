import Phaser from 'phaser';
import type { InteractableRuntime, VictorySummaryData } from '@/core/Types';
import type { LevelController, LevelHostContext, PartySpawnConfig } from '@/levels/LevelRegistry';
import type { Enemy } from '@/entities/Enemy';
import { eventBus } from '@/core/EventBus';
import {
  buildBarracksRecruitDialogue,
  buildContextualMitchCodec,
  buildCyberPsychoStickupDialogue,
  buildEastAlleyDoorDialogue,
  buildHoustonInterrogationDialogue,
  buildLaPittFlyersDialogue,
  buildMitchTaxiSpawnDialogue,
  buildOxxoPromoScreenDialogue,
  buildPartyBanterDialogue,
  buildPsychoChromeDialogue,
  buildSoldiersCoffeeDialogue,
  buildVercingetorixDialogue,
  buildZhanPingDialogue,
  type OxxoDialogueCallbacks,
} from '@/data/dialogues/oxxoDialogues';
import {
  canTriggerMitchDiscovery,
  describeBarracksApproach,
  describeHoustonTrust,
  getOxxoObjectiveText,
} from './oxxoRules';
import { OXXO_LEVEL_DEFINITION } from './oxxoMapData';

const KOSTIKA_ARREST_NOTE =
  'Arrested by EU Police after the Suites La Rosière lobby shootout.';

export class OxxoController implements LevelController {
  private host: LevelHostContext;
  private dialogueCallbacks: OxxoDialogueCallbacks;
  private convoySprites: Phaser.GameObjects.Sprite[] = [];
  private psychoResumePrompted = false;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.dialogueCallbacks = {
      onSetHoustonTrust: (stance) => this.handleSetHoustonTrust(stance),
      onFreeCoffee: () => this.handleFreeCoffee(),
      onPassphraseResult: (passed, choiceId) =>
        this.handlePassphraseResult(passed, choiceId),
      onExtractPingIntel: () => this.handleExtractPingIntel(),
      onInspectVercingetorix: () => this.handleInspectVercingetorix(),
      onInspectLaPittFlyers: () => this.handleInspectLaPittFlyers(),
      onAmbushBarracks: () => this.startBarracksCombat(false),
      onInspectPsychoChrome: () => this.handleInspectPsychoChrome(),
      onStartPsychoCombat: () => this.handleStartPsychoCombat(),
      onLaunchMitchDiscovery: () => this.launchMitchDiscoveryCutscene(),
    };
  }

  onLevelStart(_fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation(
      'act1_oxxo',
      state.getCurrentZoneId() || OXXO_LEVEL_DEFINITION.defaultZoneId,
    );

    if (state.getFlag('oxxo.pendingVictoryModal')) {
      state.setFlag('oxxo.pendingVictoryModal', false);
      this.host.saveManager.save(state.serialize());
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
      return;
    }

    if (state.getPartyMember('kostika').status !== 'absent') {
      state.setPartyStatus('kostika', 'absent', KOSTIKA_ARREST_NOTE);
    }

    if (!state.getFlag('oxxo.interrogationDone') && !this.host.dialogue.isOpen()) {
      dialogue.enqueue(buildHoustonInterrogationDialogue(this.dialogueCallbacks));
    }

    this.host.saveManager.save(state.serialize());
  }

  onZoneEntered(zoneId: string): void {
    const { state, combat } = this.host;
    state.setCurrentLocation('act1_oxxo', zoneId);
    this.host.setTurret(null);
    this.psychoResumePrompted = false;
    this.syncOxxoParty();

    const activeEncounter = state.getFlag<string>('oxxo.activeEncounter', '');
    if (state.getFlag('oxxo.completed')) {
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
    } else if (activeEncounter === 'psycho' && !state.getFlag('oxxo.psychoDefeated')) {
      this.spawnCyberPsychoEnemy();
      this.host.setPhase('combat');
      eventBus.emit('audio:mode', { mode: 'combat' });
    } else if (activeEncounter === 'barracks' && !state.getFlag('oxxo.barracksCleared')) {
      this.spawnBarracksSquad();
      this.host.setPhase('combat');
      eventBus.emit('audio:mode', { mode: 'combat' });
    } else {
      this.host.setPhase('explore');
      eventBus.emit('audio:mode', { mode: 'explore' });
    }

    combat.clearTransient();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  onUpdate(_dt: number, _zoneId: string): void {
    const { state, dialogue, cutscene } = this.host;
    const phase = this.host.getPhase();
    const player = this.host.getPlayer();

    // Trigger EU Military Convoy + Cyber-Psycho stickup upon entering OXXO storefront
    if (
      phase === 'explore' &&
      !dialogue.isOpen() &&
      !cutscene.isActive() &&
      !state.getFlag('oxxo.convoyTriggered')
    ) {
      const inStorefront =
        player.x >= 165 && player.x <= 855 && player.y >= 260 && player.y <= 452;
      if (inStorefront) {
        this.startConvoyAndPsychoSequence();
        return;
      }
    }

    // Recover Cyber-Psycho stickup if resumed after convoyTriggered but before combat started
    if (
      phase === 'explore' &&
      !dialogue.isOpen() &&
      !cutscene.isActive() &&
      state.getFlag('oxxo.convoyTriggered') &&
      !state.getFlag('oxxo.psychoDefeated') &&
      !state.getFlag<string>('oxxo.activeEncounter', '') &&
      !this.psychoResumePrompted
    ) {
      this.psychoResumePrompted = true;
      dialogue.enqueue(buildCyberPsychoStickupDialogue(this.dialogueCallbacks));
      return;
    }

    // Spawn Mitch outside by the ZhengDrive taxi once all OXXO tasks are complete
    if (
      phase === 'explore' &&
      !dialogue.isOpen() &&
      !cutscene.isActive() &&
      canTriggerMitchDiscovery(state) &&
      !state.getFlag('oxxo.mitchSpawned')
    ) {
      state.setFlag('oxxo.mitchSpawned', true);
      this.syncOxxoParty();
      this.host.combat.spawnFloatingText(205, 512, 'MITCH ARRIVED BY TAXI', '#33ff88');
      eventBus.emit('toast:show', {
        text: 'MITCH IS WAITING OUTSIDE BY THE ZHENGDRIVE TAXI',
        color: '#33ff88',
      });
      eventBus.emit('audio:sfx', { name: 'codec' });
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());
    }
  }

  getObjectiveText(): string {
    return getOxxoObjectiveText(this.host.state, this.host.getPhase());
  }

  onCallCodec(): void {
    if (this.host.dialogue.isOpen() || this.host.cutscene.isActive()) return;
    this.host.dialogue.enqueue(
      buildContextualMitchCodec(this.host.state, this.host.getPhase()),
    );
  }

  getInteractables(_zoneId: string): InteractableRuntime[] {
    const { state } = this.host;
    const phase = this.host.getPhase();
    const list: InteractableRuntime[] = [];

    if (phase === 'combat' || phase === 'cutscene') {
      return list;
    }

    // Window Promo Screens (accessible from sidewalk OR inside storefront via glass)
    list.push({
      id: 'oxxo_promo_meat',
      x: 340,
      y: 468,
      radius: 56,
      label: 'EXAMINE PROMO SCREEN (HOT MEAL)',
      throughGlass: true,
      highlightColor: 0xffb000,
      action: () => {
        this.host.dialogue.enqueue(buildOxxoPromoScreenDialogue('meat'));
      },
    });

    list.push({
      id: 'oxxo_promo_coffee',
      x: 626,
      y: 468,
      radius: 56,
      label: 'EXAMINE PROMO SCREEN (LOYALTY COFFEE)',
      throughGlass: true,
      highlightColor: 0x00f0ff,
      action: () => {
        this.host.dialogue.enqueue(buildOxxoPromoScreenDialogue('coffee'));
      },
    });

    // Hot Food Warmer & Coffee Machine
    list.push({
      id: 'oxxo_hot_food',
      x: 825,
      y: 370,
      radius: 56,
      label: 'CHECK HOT FOOD WARMER',
      highlightColor: 0xff4fd8,
      action: () => {
        this.host.dialogue.enqueue(buildOxxoPromoScreenDialogue('meat'));
      },
    });

    list.push({
      id: 'oxxo_coffee_machine',
      x: 825,
      y: 305,
      radius: 56,
      label: 'CHECK OXXO COFFEE MACHINE',
      highlightColor: 0x00f0ff,
      action: () => {
        this.host.dialogue.enqueue(buildOxxoPromoScreenDialogue('coffee'));
      },
    });

    // Zhan Ping behind the checkout counter (counter does not block interactions)
    const pingNeedsTalk =
      Boolean(state.getFlag('oxxo.psychoDefeated')) &&
      !state.getFlag('oxxo.pingIntelExtracted');
    list.push({
      id: 'talk_zhan_ping',
      x: 295,
      y: 274,
      radius: 90,
      label: pingNeedsTalk ? 'QUESTION ZHAN PING' : 'TALK TO ZHAN PING',
      badge: pingNeedsTalk ? 'OBJECTIVE' : undefined,
      highlightColor: 0xff4fd8,
      action: () => {
        this.host.dialogue.enqueue(buildZhanPingDialogue(state, this.dialogueCallbacks));
      },
    });

    // Locked storefront partition door to ENS Barracks
    if (!state.getFlag('oxxo.barracksUnlocked')) {
      list.push({
        id: 'oxxo_barracks_door_check',
        x: 586,
        y: 262,
        radius: 56,
        label: 'INSPECT BACK ROOM DOOR',
        badge: 'MAG-LOCKED',
        highlightColor: 0xffb000,
        action: () => {
          this.host.dialogue.enqueue([
            {
              speaker: 'BACK ROOM DOOR',
              portrait: 'system',
              mode: 'npc',
              freq: 'MAG-LOCK',
              text: 'Sealed electronically from Zhan Ping’s register. Either use the right phrase with Ping at the counter or slip around to the east alley service door.',
            },
          ]);
        },
      });
    }

    // East Alley Back Door Hack Terminal
    if (!state.getFlag('oxxo.backDoorUnlocked')) {
      list.push({
        id: 'oxxo_alley_door_hack',
        x: 906,
        y: 144,
        radius: 62,
        label: state.getFlag('grotto.techscannerLooted')
          ? 'SLICE BACK DOOR LOCK (TECHSCANNER)'
          : 'HACK EAST ALLEY BACK DOOR',
        badge: state.getFlag('grotto.techscannerLooted') ? 'TECHSCANNER' : 'BREACH',
        highlightColor: 0x33ff88,
        action: () => {
          this.host.dialogue.enqueue(
            buildEastAlleyDoorDialogue(state, () => this.handleUnlockAlleyDoor()),
          );
        },
      });
    }

    // Post-fight Cyber-Psycho Chrome Inspection
    if (state.getFlag('oxxo.psychoDefeated')) {
      list.push({
        id: 'inspect_psycho_chrome',
        x: 468,
        y: 415,
        radius: 64,
        label: state.hasEvidence('oxxo_psycho_chrome')
          ? 'RE-EXAMINE CYBER-PSYCHO CHROME'
          : 'INSPECT CYBER-PSYCHO CHROME',
        badge: state.hasEvidence('oxxo_psycho_chrome') ? 'LOGGED' : 'CLUE',
        highlightColor: 0xff2a4b,
        action: () => {
          this.host.dialogue.enqueue(
            buildPsychoChromeDialogue(state, this.dialogueCallbacks),
          );
        },
      });
    }

    // ENS Barracks Interactables (available once either barracks door is opened)
    const barracksAccessible =
      Boolean(state.getFlag('oxxo.barracksUnlocked')) ||
      Boolean(state.getFlag('oxxo.backDoorUnlocked'));
    if (barracksAccessible) {
      list.push({
        id: 'inspect_vercingetorix',
        x: 585,
        y: 92,
        radius: 68,
        label: 'EXAMINE VERCINGETORIX PAINTING',
        badge: state.getFlag('oxxo.vercingetorixInspected') ? 'LOGGED' : 'CLUE',
        highlightColor: 0xffb000,
        action: () => {
          this.host.dialogue.enqueue(buildVercingetorixDialogue(this.dialogueCallbacks));
        },
      });

      list.push({
        id: 'inspect_lapitt_flyers',
        x: 753,
        y: 161,
        radius: 68,
        label: 'READ LA PITT RECRUITMENT FLYERS',
        badge: state.getFlag('oxxo.flyersInspected') ? 'LOGGED' : 'CLUE',
        highlightColor: 0xffb000,
        action: () => {
          this.host.dialogue.enqueue(buildLaPittFlyersDialogue(this.dialogueCallbacks));
        },
      });
    }

    // Undercover ENS Recruits & Party Allies
    const allies = this.host.getPartyAllies();
    for (const recruitId of ['ens_recruit_1', 'ens_recruit_2'] as const) {
      const recruit = allies.get(recruitId);
      if (!recruit) continue;
      list.push({
        id: `talk_${recruitId}`,
        x: recruit.x,
        y: recruit.y,
        radius: 54,
        label: 'TALK TO ENS RECRUIT',
        badge: 'UNDERCOVER',
        highlightColor: 0xf43f5e,
        action: () => {
          this.host.dialogue.enqueue(
            buildBarracksRecruitDialogue(state, this.dialogueCallbacks),
          );
        },
      });
    }

    for (const id of ['marcus', 'skye', 'houston'] as const) {
      const ally = allies.get(id);
      if (!ally) continue;
      if (id === 'houston' && !state.getFlag('oxxo.interrogationDone')) {
        list.push({
          id: 'talk_houston',
          x: ally.x,
          y: ally.y,
          radius: 54,
          label: 'INTERROGATE HOUSTON [VERGE]',
          badge: 'OBJECTIVE',
          highlightColor: ally.profile.accentHex,
          action: () => {
            this.host.dialogue.enqueue(
              buildHoustonInterrogationDialogue(this.dialogueCallbacks),
            );
          },
        });
        continue;
      }
      list.push({
        id: `talk_${id}`,
        x: ally.x,
        y: ally.y,
        radius: 54,
        label: `TALK TO ${ally.profile.name.toUpperCase()}`,
        highlightColor: ally.profile.accentHex,
        action: () => {
          this.host.dialogue.enqueue(buildPartyBanterDialogue(id, state));
        },
      });
    }

    // Mitch by ZhengDrive Taxi once all OXXO objectives are complete
    if (state.getFlag('oxxo.mitchSpawned')) {
      const mitch = allies.get('mitch');
      const mx = mitch?.x ?? 205;
      const my = mitch?.y ?? 540;
      list.push({
        id: 'talk_mitch_taxi',
        x: mx,
        y: my,
        radius: 68,
        label: 'STEP ASIDE WITH MITCH (DGSI DISCOVERY)',
        badge: 'OBJECTIVE',
        highlightColor: 0x33ff88,
        action: () => {
          this.host.dialogue.enqueue(
            buildMitchTaxiSpawnDialogue(this.dialogueCallbacks),
          );
        },
      });
    }

    return list;
  }

  onEnemyKilled(_enemy: Enemy): void {
    const { state } = this.host;
    const remaining = this.host.getEnemies().filter((e) => e.alive);
    if (this.host.getPhase() !== 'combat' || remaining.length > 0) return;

    const enc = state.getFlag<string>('oxxo.activeEncounter', '');
    state.setFlag('oxxo.activeEncounter', '');
    this.host.setPhase('explore');
    eventBus.emit('audio:mode', { mode: 'explore' });

    if (enc === 'psycho') {
      state.setFlag('oxxo.psychoDefeated', true);
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());

      this.host.dialogue.enqueue([
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'OXXO',
          text: 'Jesus, that guy’s chrome was sparking out of his skull! Check his failing augments if you want, then press Zhan Ping at the counter about that loyalty card.',
        },
      ]);
    } else if (enc === 'barracks') {
      state.setFlag('oxxo.barracksCleared', true);
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());

      this.host.dialogue.enqueue([
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'narration',
          freq: 'ENS BARRACKS',
          text: 'The back room falls silent. Sweep the Vercingetorix painting and recruitment flyers—and if Zhan Ping still hasn’t talked, he’s out of excuses now.',
        },
      ]);
    } else {
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());
    }
  }

  onTurretDestroyed(): void {
    // No turrets in OXXO Convenience Store.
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

    const activeEncounter = state.getFlag<string>('oxxo.activeEncounter', '');
    const player = this.host.getPlayer();

    if (activeEncounter === 'psycho') {
      player.setPosition(468, 345);
      this.spawnCyberPsychoEnemy();
      this.host.setPhase('combat');
      eventBus.emit('audio:mode', { mode: 'combat' });
    } else if (activeEncounter === 'barracks') {
      const fromAlley = state.getFlag<string>('oxxo.barracksEntryMethod') === 'alley_breach';
      player.setPosition(fromAlley ? 832 : 586, fromAlley ? 144 : 214);
      this.spawnBarracksSquad();
      this.host.setPhase('combat');
      eventBus.emit('audio:mode', { mode: 'combat' });
    } else {
      const spawn = OXXO_LEVEL_DEFINITION.zones.oxxo_street_store.defaultSpawn;
      player.setPosition(spawn.x, spawn.y);
      this.host.setPhase('explore');
      eventBus.emit('audio:mode', { mode: 'explore' });
    }

    player.syncWeaponTexture();
    this.syncOxxoParty();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  getVictorySummary(): VictorySummaryData {
    const { state } = this.host;
    const stats = state.getStats();
    return {
      levelId: 'act1_oxxo',
      title: 'OXXO & MITCH’S DISCOVERY — CLEARED',
      nextLeadTitle: 'NEXT LEAD: EASTERN COMBAT ZONE — STATE OF EMERGENCY (8:53 PM)',
      debriefParagraph:
        'At the OXXO Convenience Store safe house, Zhan Ping confirmed that "Vercingetorix" leads the ENS, worshipping Shroud entities as Gallic Old Gods Toutatis and Dis Pater while Bituitus recruits the disenfranchised out of La Pitt. Outside by the ZhengDrive taxi, Mitch revealed his DGSI dilemma and Maria’s murder—and transferred €2,000 Eurocredits as you swore: no mercy for the wicked, no compromise.',
      highlights: [
        { label: 'HOUSTON TRUST', value: describeHoustonTrust(state) },
        { label: 'ENS BARRACKS ENTRY', value: describeBarracksApproach(state) },
        {
          label: 'CYBER-PSYCHO CHROME',
          value: state.hasEvidence('oxxo_psycho_chrome')
            ? 'Inspected (Failing Augments Left)'
            : 'Neutralized',
        },
        {
          label: 'ENS INTEL EXTRACTED',
          value: state.getFlag('oxxo.pingIntelExtracted')
            ? '5/5 Confirmed (Vercingetorix, Old Gods, La Pitt)'
            : 'Incomplete',
        },
      ],
      evidenceFound: state.getEvidenceCount('act1_oxxo'),
      evidenceTotal: state.getTotalEvidenceForLevel('act1_oxxo'),
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      nextLevelId: 'act1_combat_zone',
      nextLevelLabel: 'CONTINUE TO EP. 4: EASTERN COMBAT ZONE ▶',
    };
  }

  // =========================================================================
  // INTERNAL SCRIPTED EVENTS & HANDLERS
  // =========================================================================

  private syncOxxoParty(): void {
    const { state } = this.host;
    const insideStore = Boolean(state.getFlag('oxxo.interrogationDone'));
    const undercover =
      Boolean(state.getFlag('oxxo.barracksUnlocked')) &&
      !state.getFlag('oxxo.barracksCleared') &&
      !state.getFlag('oxxo.barracksAmbushed') &&
      state.getFlag<string>('oxxo.activeEncounter', '') !== 'barracks';

    const spawns: PartySpawnConfig[] = [
      {
        id: 'marcus',
        x: insideStore ? 202 : 308,
        y: insideStore ? 355 : 508,
        angle: insideStore ? 0.15 : -Math.PI / 2,
      },
      {
        id: 'skye',
        x: insideStore ? 770 : 415,
        y: insideStore ? 335 : 508,
        angle: insideStore ? -2.9 : -Math.PI / 2,
      },
      {
        id: 'houston',
        x: insideStore ? 765 : 386,
        y: insideStore ? 425 : 535,
        angle: insideStore ? -2.7 : -2.2,
      },
      {
        id: 'zhan_ping',
        x: 295,
        y: 274,
        angle: Math.PI / 2,
        customProfile: {
          name: 'Zhan Ping',
          accentColor: '#ff4fd8',
          accentHex: 0xff4fd8,
          textureKey: 'char_zhan_ping',
          combatCapable: false,
        },
      },
    ];

    if (undercover) {
      spawns.push(
        {
          id: 'ens_recruit_1',
          x: 455,
          y: 165,
          angle: 0.4,
          customProfile: {
            name: 'ENS Recruit',
            accentColor: '#f43f5e',
            accentHex: 0xf43f5e,
            textureKey: 'char_ens_recruit',
            combatCapable: false,
          },
        },
        {
          id: 'ens_recruit_2',
          x: 665,
          y: 175,
          angle: Math.PI - 0.3,
          customProfile: {
            name: 'ENS Recruit',
            accentColor: '#f43f5e',
            accentHex: 0xf43f5e,
            textureKey: 'char_ens_recruit',
            combatCapable: false,
          },
        },
      );
    }

    if (state.getFlag('oxxo.mitchSpawned')) {
      spawns.push({
        id: 'mitch',
        x: 205,
        y: 540,
        angle: -0.35,
        customProfile: {
          name: 'Mitch',
          accentColor: '#33ff88',
          accentHex: 0x33ff88,
          textureKey: 'char_mitch',
          combatCapable: true,
        },
      });
    }

    this.host.syncPartyAllies(spawns);
  }

  private handleSetHoustonTrust(stance: 'cooperative' | 'cautious' | 'suspicious'): void {
    const { state, combat } = this.host;
    state.setFlag('oxxo.houstonTrust', stance);
    state.setFlag('oxxo.interrogationDone', true);
    state.addEvidence('oxxo_houston_stance');

    if (stance === 'cooperative') {
      state.addStims(1);
      state.setFlag('oxxo.alleyIntelShared', true);
      state.setPartyStatus(
        'houston',
        'active',
        'Trust stance: Cooperative. Shared Verge intel on the OXXO east-alley back door and supplied a spare stim.',
      );
      eventBus.emit('audio:sfx', { name: 'pickup' });
      combat.spawnFloatingText(
        this.host.getPlayer().x,
        this.host.getPlayer().y - 30,
        '+1 STIM FROM HOUSTON',
        '#33ff88',
      );
    } else if (stance === 'suspicious') {
      state.setPartyStatus(
        'houston',
        'active',
        'Trust stance: Suspicious. On a short leash after Suites La Rosière; high tension with Pliskin.',
      );
    } else {
      state.setPartyStatus(
        'houston',
        'active',
        'Trust stance: Cautious. Watching Verge’s corporate angle closely while keeping him in the field.',
      );
    }

    this.syncOxxoParty();
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private startConvoyAndPsychoSequence(): void {
    const { state, combat, cutscene, scene } = this.host;
    state.setFlag('oxxo.convoyTriggered', true);
    this.psychoResumePrompted = true;
    this.host.setPhase('cutscene');
    this.syncOxxoParty();

    // Build convoy formation moving west along y: 655 (1 Tank + 2 APCs + 6 EU Soldiers)
    // plus 2 EU Soldiers stopping by the storefront for coffee.
    const tank = scene.add.sprite(980, 655, 'prop_eu_tank').setDepth(28);
    const apcLead = scene.add.sprite(840, 655, 'prop_eu_apc').setDepth(28);
    const apcRear = scene.add.sprite(1120, 655, 'prop_eu_apc').setDepth(28);
    const convoyEscorts: Phaser.GameObjects.Sprite[] = [
      scene.add.sprite(910, 622, 'char_eu_soldier').setRotation(Math.PI).setDepth(29),
      scene.add.sprite(955, 622, 'char_eu_soldier').setRotation(Math.PI).setDepth(29),
      scene.add.sprite(1005, 622, 'char_eu_soldier').setRotation(Math.PI).setDepth(29),
      scene.add.sprite(910, 688, 'char_eu_soldier').setRotation(Math.PI).setDepth(29),
      scene.add.sprite(955, 688, 'char_eu_soldier').setRotation(Math.PI).setDepth(29),
      scene.add.sprite(1005, 688, 'char_eu_soldier').setRotation(Math.PI).setDepth(29),
    ];
    const coffeeSoldier1 = scene.add
      .sprite(580, 505, 'char_eu_soldier')
      .setRotation(-Math.PI / 2)
      .setDepth(31);
    const coffeeSoldier2 = scene.add
      .sprite(615, 515, 'char_eu_soldier')
      .setRotation(-Math.PI / 2)
      .setDepth(31);

    this.convoySprites = [
      tank,
      apcLead,
      apcRear,
      ...convoyEscorts,
      coffeeSoldier1,
      coffeeSoldier2,
    ];

    const cleanupConvoy = () => {
      for (const s of this.convoySprites) {
        s.destroy();
      }
      this.convoySprites = [];
    };

    const finalizeSequence = () => {
      cleanupConvoy();
      this.host.clearCameraOverride();
      this.host.setPhase('explore');
      this.host.refreshHUD();
      this.host.dialogue.enqueue([
        ...buildSoldiersCoffeeDialogue(),
        ...buildCyberPsychoStickupDialogue(this.dialogueCallbacks),
      ]);
    };

    this.host.setCameraOverride(468, 520);

    cutscene.start(
      [
        {
          durationSec: 2.1,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'convoy_rumble' });
            combat.shake(0.005, 450);
            combat.spawnFloatingText(468, 560, 'EU MILITARY CONVOY PASSING...', '#38bdf8');
          },
          onUpdate: (dt, _el, progress) => {
            const dx = -240 * dt;
            tank.x += dx;
            apcLead.x += dx;
            apcRear.x += dx;
            for (const s of convoyEscorts) s.x += dx;

            coffeeSoldier1.setPosition(
              Phaser.Math.Linear(580, 480, progress),
              Phaser.Math.Linear(505, 405, progress),
            );
            coffeeSoldier2.setPosition(
              Phaser.Math.Linear(615, 515, progress),
              Phaser.Math.Linear(515, 420, progress),
            );
          },
        },
        {
          durationSec: 0.95,
          onStart: () => {
            combat.spawnFloatingText(490, 378, 'EU TROOPERS: "TWO BLACK COFFEES."', '#38bdf8');
          },
          onUpdate: (dt, _el, progress) => {
            const dx = -250 * dt;
            tank.x += dx;
            apcLead.x += dx;
            apcRear.x += dx;
            for (const s of convoyEscorts) s.x += dx;

            coffeeSoldier1.setRotation(Math.PI / 2);
            coffeeSoldier2.setRotation(Math.PI / 2);
            coffeeSoldier1.setPosition(
              Phaser.Math.Linear(480, 440, progress),
              Phaser.Math.Linear(405, 540, progress),
            );
            coffeeSoldier2.setPosition(
              Phaser.Math.Linear(515, 470, progress),
              Phaser.Math.Linear(420, 555, progress),
            );
          },
        },
      ],
      finalizeSequence,
      cleanupConvoy,
    );
  }

  private handleStartPsychoCombat(): void {
    const { state, combat } = this.host;
    state.setFlag('oxxo.activeEncounter', 'psycho');
    state.snapshotCheckpoint();
    this.spawnCyberPsychoEnemy();
    eventBus.emit('audio:sfx', { name: 'psycho_laugh' });
    combat.spawnFloatingText(468, 395, 'POP-OUT WRIST GUN!!', '#ff2a4b');
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private spawnCyberPsychoEnemy(): void {
    this.host.clearEnemies();
    this.host.spawnEnemy('oxxo_cyber_psycho', 'cyber_psycho', 468, 425);
  }

  private spawnBarracksSquad(): void {
    this.host.clearEnemies();
    this.host.spawnEnemy('oxxo_ens_1', 'ens_recruit', 440, 165);
    this.host.spawnEnemy('oxxo_ens_2', 'ens_recruit', 655, 175);
    this.host.spawnEnemy('oxxo_ens_3', 'ens_recruit', 535, 125);
  }

  private handleInspectPsychoChrome(): void {
    const { state, combat } = this.host;
    const isNew = state.addEvidence('oxxo_psycho_chrome');
    eventBus.emit('audio:sfx', { name: 'pickup' });
    if (isNew) {
      combat.spawnFloatingText(468, 385, 'CLUE LOGGED: FAILING CYBERWARE', '#ff2a4b');
    }
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleFreeCoffee(): void {
    const { state, combat } = this.host;
    state.setFlag('oxxo.coffeeClaimed', true);
    const p = state.getPlayer();
    p.hp = Math.min(p.maxHp, p.hp + 5);
    eventBus.emit('audio:sfx', { name: 'pickup' });
    combat.spawnFloatingText(295, 250, 'FREE OXXO COFFEE (+5 HP)', '#00f0ff');
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handlePassphraseResult(passed: boolean, _choiceId: string): void {
    const { state, combat } = this.host;
    if (passed) {
      state.setFlag('oxxo.barracksUnlocked', true);
      state.setFlag('oxxo.passphraseFailed', false);
      if (!state.getFlag('oxxo.barracksEntryMethod')) {
        state.setFlag('oxxo.barracksEntryMethod', 'undercover');
      }
      eventBus.emit('audio:sfx', { name: 'door' });
      combat.spawnFloatingText(586, 226, 'BARRACKS UNLOCKED (UNDERCOVER)', '#33ff88');
      this.syncOxxoParty();
      this.host.rebuildZoneWallsAndProps();
    } else {
      state.setFlag('oxxo.passphraseFailed', true);
      eventBus.emit('audio:sfx', { name: 'ui_click' });
      combat.spawnFloatingText(295, 250, 'PING DISTRUSTS YOU!', '#ff2a4b');
    }
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleUnlockAlleyDoor(): void {
    const { state, combat } = this.host;
    state.setFlag('oxxo.backDoorUnlocked', true);
    eventBus.emit('audio:sfx', { name: 'hack' });
    combat.spawnFloatingText(880, 144, 'BACK DOOR BYPASSED', '#33ff88');

    const alreadyUndercover =
      Boolean(state.getFlag('oxxo.barracksUnlocked')) ||
      Boolean(state.getFlag('oxxo.barracksCleared'));
    if (alreadyUndercover) {
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());
      return;
    }

    state.setFlag('oxxo.barracksEntryMethod', 'alley_breach');
    this.startBarracksCombat(true);
  }

  private startBarracksCombat(fromAlleyBreach: boolean): void {
    const { state, combat } = this.host;
    state.setFlag('oxxo.activeEncounter', 'barracks');
    if (fromAlleyBreach) {
      state.setFlag('oxxo.backDoorUnlocked', true);
      if (!state.getFlag('oxxo.barracksEntryMethod')) {
        state.setFlag('oxxo.barracksEntryMethod', 'alley_breach');
      }
    } else {
      state.setFlag('oxxo.barracksAmbushed', true);
    }

    this.syncOxxoParty();
    state.snapshotCheckpoint();
    this.spawnBarracksSquad();
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    this.host.rebuildZoneWallsAndProps();
    combat.spawnFloatingText(585, 145, 'ENS BARRACKS HOSTILE!!', '#ff2a4b');
    this.host.saveManager.save(state.serialize());
    this.host.refreshHUD();
  }

  private handleInspectVercingetorix(): void {
    const { state, combat } = this.host;
    state.setFlag('oxxo.vercingetorixInspected', true);
    const isNew = state.addEvidence('oxxo_vercingetorix_painting');
    eventBus.emit('audio:sfx', { name: 'pickup' });
    if (isNew) {
      combat.spawnFloatingText(585, 118, 'CLUE LOGGED: VERCINGETORIX', '#ffb000');
    }
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleInspectLaPittFlyers(): void {
    const { state, combat } = this.host;
    state.setFlag('oxxo.flyersInspected', true);
    const isNew = state.addEvidence('oxxo_vercingetorix_painting');
    eventBus.emit('audio:sfx', { name: 'pickup' });
    if (isNew) {
      combat.spawnFloatingText(753, 140, 'CLUE LOGGED: LA PITT FLYERS', '#ffb000');
    }
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleExtractPingIntel(): void {
    const { state, combat } = this.host;
    state.setFlag('oxxo.pingIntelExtracted', true);
    const isNew = state.addEvidence('oxxo_ping_intel');
    eventBus.emit('audio:sfx', { name: 'hack' });
    if (isNew) {
      combat.spawnFloatingText(295, 248, 'ENS INTEL LOGGED (5/5)', '#33ff88');
    }
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private launchMitchDiscoveryCutscene(): void {
    this.host.saveManager.save(this.host.state.serialize());
    eventBus.emit('scene:launch-cinematic', {
      cinematicId: 'ep3_mitch_discovery',
      nextLevelId: 'act1_oxxo',
      preserveState: true,
      victoryData: this.getVictorySummary(),
    });
  }
}
