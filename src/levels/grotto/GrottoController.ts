import Phaser from 'phaser';
import type { InteractableRuntime, VictorySummaryData } from '@/core/Types';
import type { LevelController, LevelHostContext } from '@/levels/LevelRegistry';
import type { Enemy } from '@/entities/Enemy';
import { EVIDENCE_BY_ID } from '@/data/evidence';
import { eventBus } from '@/core/EventBus';
import {
  buildBathroomSmgDialogue,
  buildBillboardDialogue,
  buildCctvDialogue,
  buildContextualMitchCodec,
  buildDamianBodyDialogue,
  buildEnsPhoneDialogue,
  buildGrottoArrivalDialogue,
  buildGrottoNpcDialogue,
  buildHouseLockDialogue,
  buildKibbleDialogue,
  buildMitchBriefingDialogue,
  buildMitchDebriefDialogue,
  buildPostSurgeAmbushDialogue,
  buildTechscannerDialogue,
  buildVendingGagDialogue,
  buildWineCabinetDialogue,
  type GrottoDialogueCallbacks,
} from '@/data/dialogues/grottoDialogues';
import {
  canFinishGrottoChapter,
  describeWineChoice,
  getGrottoObjectiveText,
} from './grottoRules';

export class GrottoController implements LevelController {
  private host: LevelHostContext;
  private dialogueCallbacks: GrottoDialogueCallbacks;
  private damianSprite: Phaser.GameObjects.Sprite | null = null;
  private surgeRing: Phaser.GameObjects.Arc | null = null;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.dialogueCallbacks = {
      onBuyStim: () => this.handleBuyStim(),
      onLootSmg: () => this.handleLootSmg(),
      onUnlockHouse: () => this.handleUnlockHouse(),
      onEatKibble: () => this.handleEatKibble(),
      onLootTechscanner: () => this.handleLootTechscanner(),
      onInspectCctv: () => this.handleInspectCctv(),
      onTakeWine: () => this.handleWineChoice('taken'),
      onLeaveWine: () => this.handleWineChoice('left'),
      onStartAmbushCutscene: () => this.startAmbushCutscene(),
      onBeginFirefight: () => this.handleBeginFirefight(),
      onFinishChapter: () => this.completeChapter(),
    };
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation('act1_halo_grotto', 'grotto_bar');

    if (!fromSave && !state.getFlag('grotto.introPlayed')) {
      state.setFlag('grotto.introPlayed', true);
      dialogue.enqueue(buildGrottoArrivalDialogue());
    }
    this.host.saveManager.save(state.serialize());
  }

  onZoneEntered(_zoneId: string): void {
    const { state, combat } = this.host;
    state.setCurrentLocation('act1_halo_grotto', 'grotto_bar');
    this.host.setTurret(null);
    this.syncGrottoParty();

    if (state.getFlag('grotto.briefingDone') && !state.getFlag('grotto.ambushStarted')) {
      this.startAmbushCutscene();
    } else if (state.getFlag('grotto.ambushStarted') && !state.getFlag('grotto.ensDefeated')) {
      this.spawnEnsAmbushSquad();
      this.host.setPhase('combat');
      eventBus.emit('audio:mode', { mode: 'combat' });
    } else if (state.getFlag('grotto.ensDefeated')) {
      this.host.setPhase(state.getFlag('grotto.completed') ? 'victory' : 'postcombat');
    } else {
      this.host.setPhase('explore');
    }

    combat.clearTransient();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  onUpdate(_dt: number, _zoneId: string): void {
    // Free-form exploration; briefing and inspections are player-triggered interactables.
  }

  getObjectiveText(): string {
    return getGrottoObjectiveText(this.host.state, this.host.getPhase());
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

    // Lobby Zetatech vending machine
    list.push({
      id: 'grotto_vending',
      x: 448,
      y: 635,
      radius: 58,
      label: 'ZETATECH VENDING MACHINE',
      badge: '€75 STIM',
      highlightColor: 0x38bdf8,
      action: () => {
        this.host.dialogue.enqueue(buildVendingGagDialogue(state, this.dialogueCallbacks));
      },
    });

    // Blinding red ZhengIO smart screen ad ("TIRED OF YOUR MEAT?")
    list.push({
      id: 'grotto_billboard',
      x: 318,
      y: 575,
      radius: 56,
      label: 'EXAMINE ZHENGIO AD SCREEN',
      highlightColor: 0xff2a4b,
      action: () => {
        this.host.dialogue.enqueue(buildBillboardDialogue());
      },
    });

    // Unisex Bathroom rattling toilet cistern -> Federated Arms Tech Assault II SMG [4]
    list.push({
      id: 'bathroom_cistern',
      x: 444,
      y: 108,
      radius: 58,
      label: state.getFlag('grotto.smgLooted')
        ? 'INSPECT TOILET CISTERN'
        : 'INSPECT RATTLING TOILET CISTERN',
      badge: state.getFlag('grotto.smgLooted') ? 'LOOTED' : 'WEAPON [4]',
      highlightColor: 0x33ff88,
      action: () => {
        this.host.dialogue.enqueue(buildBathroomSmgDialogue(state, this.dialogueCallbacks));
      },
    });

    // Owner's House Low Security Keylock (DC 15) — positioned on Main Bar side of door
    if (!state.getFlag('grotto.houseUnlocked')) {
      list.push({
        id: 'owners_house_lock',
        x: 912,
        y: 538,
        radius: 64,
        label: 'BYPASS OWNER’S HOUSE KEYLOCK',
        badge: 'DC 15 LOCK',
        highlightColor: 0xffb000,
        action: () => {
          this.host.dialogue.enqueue(buildHouseLockDialogue(state, this.dialogueCallbacks));
        },
      });
    }

    // Owner's House Smart Fridge & TV Kibble
    list.push({
      id: 'owners_kibble',
      x: 1152,
      y: 552,
      radius: 64,
      label: 'CHECK SMART FRIDGE & KIBBLE',
      badge: state.getFlag('grotto.kibbleEaten') ? 'CHECKED' : 'KIBBLE',
      highlightColor: 0x38bdf8,
      action: () => {
        this.host.dialogue.enqueue(buildKibbleDialogue(state, this.dialogueCallbacks));
      },
    });

    // Owner's Bedroom Techscanner
    list.push({
      id: 'bedroom_techscanner',
      x: 1005,
      y: 736,
      radius: 60,
      label: state.getFlag('grotto.techscannerLooted')
        ? 'EXAMINE BEDROOM DESK'
        : 'LOOT TECHSCANNER',
      badge: state.getFlag('grotto.techscannerLooted') ? 'LOGGED' : 'GEAR / CLUE',
      highlightColor: 0x00f0ff,
      action: () => {
        this.host.dialogue.enqueue(buildTechscannerDialogue(state, this.dialogueCallbacks));
      },
    });

    // Owner's Office Dual-Monitor CCTV PC
    list.push({
      id: 'office_cctv',
      x: 1142,
      y: 325,
      radius: 62,
      label: 'CHECK EXTERIOR CCTV MONITORS',
      badge: state.hasEvidence('grotto_cctv') ? 'LOGGED' : 'CLUE',
      highlightColor: 0x33ff88,
      action: () => {
        this.host.dialogue.enqueue(buildCctvDialogue(state, this.dialogueCallbacks));
      },
    });

    // Owner's Office Cardlock Cabinet (Château Montrose 2070)
    list.push({
      id: 'office_wine_cabinet',
      x: 1015,
      y: 414,
      radius: 60,
      label: 'OPEN CARDLOCK WINE CABINET',
      badge:
        state.getFlag<string>('grotto.wineOutcome', 'unopened') === 'unopened'
          ? 'DC 15'
          : 'CHECKED',
      highlightColor: 0xffb000,
      action: () => {
        this.host.dialogue.enqueue(buildWineCabinetDialogue(state, this.dialogueCallbacks));
      },
    });

    // NPCs
    const allies = this.host.getPartyAllies();
    const npcConfigs: Array<{
      id: 'marcus' | 'bartender' | 'patron' | 'skye' | 'kostika' | 'houston';
      label: string;
    }> = [
      { id: 'marcus', label: 'TALK TO MARCUS' },
      { id: 'bartender', label: 'TALK TO AXEL (BARTENDER)' },
      { id: 'patron', label: 'TALK TO JULES' },
      { id: 'skye', label: 'TALK TO SKYE (DJ)' },
      { id: 'kostika', label: 'TALK TO KOSTIKA' },
      {
        id: 'houston',
        label: 'TALK TO HOUSTON [VERGE]',
      },
    ];

    for (const cfg of npcConfigs) {
      const npc = allies.get(cfg.id);
      if (!npc) continue;
      list.push({
        id: `talk_${cfg.id}`,
        x: npc.x,
        y: npc.y,
        radius: cfg.id === 'bartender' ? 76 : 56,
        label: cfg.label,
        throughGlass: cfg.id === 'bartender',
        highlightColor: npc.profile.accentHex,
        action: () => {
          this.host.dialogue.enqueue(buildGrottoNpcDialogue(cfg.id, phase));
        },
      });
    }

    // Mitch (briefing before ambush, debrief after both clues)
    const mitch = allies.get('mitch');
    if (mitch) {
      const readyToFinish = phase === 'postcombat' && canFinishGrottoChapter(state);
      list.push({
        id: 'talk_mitch',
        x: mitch.x,
        y: mitch.y,
        radius: 62,
        label: !state.getFlag('grotto.briefingDone')
          ? 'SIT WITH MITCH FOR BRIEFING'
          : readyToFinish
            ? 'REPORT TO MITCH (DEBRIEF)'
            : 'TALK TO MITCH',
        badge: !state.getFlag('grotto.briefingDone') || readyToFinish ? 'OBJECTIVE' : undefined,
        highlightColor: 0x33ff88,
        action: () => {
          if (!state.getFlag('grotto.briefingDone')) {
            this.host.dialogue.enqueue(buildMitchBriefingDialogue(this.dialogueCallbacks));
          } else if (readyToFinish) {
            this.host.dialogue.enqueue(buildMitchDebriefDialogue(this.dialogueCallbacks));
          } else if (phase === 'victory') {
            this.host.dialogue.enqueue([
              {
                speaker: 'MITCH',
                portrait: 'mitch',
                mode: 'npc',
                freq: 'MAIN BAR',
                text: 'Get rolling to Suites La Rosière before 19:30, Pliskin. Keep your head down on the bridge.',
              },
            ]);
          } else {
            this.host.dialogue.enqueue(buildContextualMitchCodec(state, phase));
          }
        },
      });
    }

    // Post-combat inspection: Damian's corpse on DJ stage & ENS burner phone in lobby (order-independent)
    if (phase === 'postcombat' || phase === 'victory') {
      list.push({
        id: 'inspect_damian_body',
        x: 675,
        y: 192,
        radius: 62,
        label: 'INSPECT DAMIAN’S CORPSE & SKYE’S LINK',
        badge: state.getFlag('grotto.damianInspected') ? 'LOGGED' : 'OBJECTIVE',
        highlightColor: 0xc084fc,
        action: () => this.inspectDamianBody(),
      });

      if (!state.getFlag('grotto.ensPhoneLooted')) {
        list.push({
          id: 'loot_grotto_ens_phone',
          x: 415,
          y: 495,
          radius: 62,
          label: 'LOOT ENS ASSASSIN’S BURNER PHONE',
          badge: 'OBJECTIVE',
          highlightColor: 0xffb000,
          action: () => this.lootEnsPhone(),
        });
      }
    }

    return list;
  }

  onEnemyKilled(_enemy: Enemy): void {
    const { state } = this.host;
    const remaining = this.host.getEnemies().filter((e) => e.alive);
    if (this.host.getPhase() === 'combat' && remaining.length === 0) {
      state.setFlag('grotto.ensDefeated', true);
      state.setFlag('grotto.ensPhoneVisible', true);
      this.host.setPhase('postcombat');
      eventBus.emit('audio:mode', { mode: 'grotto_ambient' });
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());

      this.host.dialogue.enqueue([
        {
          speaker: 'MITCH',
          portrait: 'mitch',
          mode: 'npc',
          freq: 'MAIN BAR',
          text: 'Clear! Hell of a welcome back to Paris, Pliskin. Inspect Damian’s body up by the DJ stage to see what he shoved into Skye—and grab that ENS burner phone off the lobby floor!',
        },
      ]);
    }
  }

  onTurretDestroyed(): void {
    // No turrets in Grizzly Grotto.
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

    const player = this.host.getPlayer();
    player.setPosition(745, 545);
    player.syncWeaponTexture();

    this.host.setPhase('combat');
    this.syncGrottoParty();
    this.spawnEnsAmbushSquad();
    this.host.rebuildZoneWallsAndProps();
    eventBus.emit('audio:mode', { mode: 'combat' });
    this.host.refreshHUD();
  }

  getVictorySummary(): VictorySummaryData {
    const { state } = this.host;
    const stats = state.getStats();
    const smgText = state.hasWeapon('smg_tech_assault')
      ? 'Looted from Bathroom Cistern [4]'
      : 'Missed in Bathroom';
    const scannerText = state.getFlag('grotto.techscannerLooted')
      ? 'Looted from Owner’s Bedroom'
      : 'Missed';
    const cctvText = state.hasEvidence('grotto_cctv') ? 'Reviewed' : 'Missed';
    const kibbleText = state.getFlag('grotto.kibbleEaten') ? 'Sampled (+10 HP)' : 'Untouched';

    return {
      levelId: 'act1_halo_grotto',
      title: 'THE GRIZZLY GROTTO — SURVIVED',
      nextLeadTitle: 'NEXT LEAD: SUITES LA ROSIÈRE (19:30)',
      debriefParagraph:
        'Before ENS assassins gunned him down, Damian forcibly uploaded an unidentified, unstable bio-tech virus directly into Skye’s neuralware. With Skye carrying the payload and Verge operative Houston tagging along on the same ENS trail, an encrypted SMS from "Bituitus" directs the cleanup squad to Damian’s apartment at Suites La Rosière (opposite Arasake Noodle Soup) at 19:30.',
      highlights: [
        { label: 'TECH ASSAULT II SMG', value: smgText },
        { label: 'TECHSCANNER', value: scannerText },
        { label: 'CHÂTEAU MONTROSE 2070', value: describeWineChoice(state) },
        { label: 'CCTV & KIBBLE', value: `CCTV: ${cctvText} // Kibble: ${kibbleText}` },
      ],
      evidenceFound: state.getEvidenceCount('act1_halo_grotto'),
      evidenceTotal: state.getTotalEvidenceForLevel('act1_halo_grotto'),
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      nextLevelId: 'act1_suites_la_rosiere',
      nextLevelLabel: 'CONTINUE TO EP. 2: SUITES LA ROSIÈRE ▶',
    };
  }

  // =========================================================================
  // INTERNAL ACTIONS & SCRIPTED SEQUENCES
  // =========================================================================

  private syncGrottoParty(): void {
    const { state } = this.host;
    const combatPositions = Boolean(state.getFlag('grotto.ambushStarted'));

    const spawns = [
      {
        id: 'marcus',
        x: combatPositions ? 510 : 408,
        y: combatPositions ? 600 : 635,
        angle: combatPositions ? -2.8 : 0,
      },
      {
        id: 'kostika',
        x: combatPositions ? 815 : 865,
        y: combatPositions ? 565 : 655,
        angle: combatPositions ? -3.0 : -2.4,
      },
      {
        id: 'skye',
        x: 700,
        y: 112,
        angle: Math.PI / 2,
      },
      {
        id: 'mitch',
        x: combatPositions ? 805 : 815,
        y: combatPositions ? 665 : 710,
        angle: combatPositions ? -2.9 : -2.2,
        customProfile: {
          name: 'Mitch',
          accentColor: '#33ff88',
          accentHex: 0x33ff88,
          textureKey: 'char_mitch',
          combatCapable: true,
        },
      },
      {
        id: 'bartender',
        x: 685,
        y: 682,
        angle: -Math.PI / 2,
        customProfile: {
          name: 'Axel Asselineau',
          accentColor: '#94a3b8',
          accentHex: 0x94a3b8,
          textureKey: 'char_bartender',
          combatCapable: false,
        },
      },
      {
        id: 'patron',
        x: 645,
        y: 582,
        angle: Math.PI / 2,
        customProfile: {
          name: 'Jules',
          accentColor: '#64748b',
          accentHex: 0x64748b,
          textureKey: 'char_patron',
          combatCapable: false,
        },
      },
    ];

    // Houston arrives directly behind the ENS hit squad once the ambush erupts
    if (combatPositions) {
      spawns.push({
        id: 'houston',
        x: 312,
        y: 488,
        angle: 0,
      });
    }

    this.host.syncPartyAllies(spawns);
  }

  private handleBuyStim(): void {
    const { state, combat } = this.host;
    if (!state.spendCredits(75)) return;
    state.addStims(1);
    eventBus.emit('audio:sfx', { name: 'pickup' });
    combat.spawnFloatingText(448, 608, '+1 STIM-INJECTOR (-€75)', '#33ff88');
    this.host.refreshHUD();
  }

  private handleLootSmg(): void {
    const { state, combat } = this.host;
    state.setFlag('grotto.smgLooted', true);
    state.unlockWeapon('smg_tech_assault', 25);
    state.getPlayer().weapon = 'smg_tech_assault';
    this.host.getPlayer().syncWeaponTexture();
    eventBus.emit('audio:sfx', { name: 'pickup' });
    combat.spawnFloatingText(444, 88, 'LOOTED: TECH ASSAULT II SMG [4]', '#33ff88');
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleUnlockHouse(): void {
    const { state, combat } = this.host;
    state.setFlag('grotto.houseUnlocked', true);
    eventBus.emit('audio:sfx', { name: 'hack' });
    combat.spawnFloatingText(930, 515, 'OWNER’S HOUSE UNLOCKED', '#ffb000');
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleEatKibble(): void {
    const { state, combat } = this.host;
    state.setFlag('grotto.kibbleEaten', true);
    const p = state.getPlayer();
    p.hp = Math.min(p.maxHp, p.hp + 10);
    eventBus.emit('audio:sfx', { name: 'pickup' });
    combat.spawnFloatingText(this.host.getPlayer().x, this.host.getPlayer().y - 26, '+10 HP (KIBBLE)', '#38bdf8');
    this.host.refreshHUD();
  }

  private handleLootTechscanner(): void {
    const { state, combat } = this.host;
    state.setFlag('grotto.techscannerLooted', true);
    state.addEvidence('grotto_techscanner');
    eventBus.emit('audio:sfx', { name: 'pickup' });
    combat.spawnFloatingText(1005, 710, 'LOOTED: TECHSCANNER', '#00f0ff');
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleInspectCctv(): void {
    const { state, combat } = this.host;
    const isNew = state.addEvidence('grotto_cctv');
    eventBus.emit('audio:sfx', { name: 'hack' });
    if (isNew) {
      combat.spawnFloatingText(1142, 295, 'CLUE LOGGED: BRIDGE CCTV', '#33ff88');
    }
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleWineChoice(outcome: 'taken' | 'left'): void {
    const { state, combat } = this.host;
    state.setFlag('grotto.wineOutcome', outcome);
    if (outcome === 'taken') {
      state.addCredits(475);
      eventBus.emit('audio:sfx', { name: 'pickup' });
      combat.spawnFloatingText(1015, 390, '+€475 CHÂTEAU MONTROSE 2070', '#ffb000');
    } else {
      eventBus.emit('audio:sfx', { name: 'ui_click' });
      combat.spawnFloatingText(1015, 390, 'BOTTLE LEFT UNDISTURBED', '#94a3b8');
    }
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private startAmbushCutscene(): void {
    const { state, combat, cutscene, scene } = this.host;
    state.setFlag('grotto.briefingDone', true);
    this.host.setPhase('cutscene');
    eventBus.emit('audio:mode', { mode: 'combat' });

    this.host.getPlayer().setPosition(780, 680);

    // Temporary Damian sprite stepping inside, then flashing & bolting before veering onto DJ stage
    this.damianSprite = scene.add
      .sprite(385, 490, 'char_damian')
      .setRotation(0.1)
      .setDepth(33);

    const cleanupCutsceneVfx = () => {
      if (this.damianSprite) {
        this.damianSprite.destroy();
        this.damianSprite = null;
      }
      if (this.surgeRing) {
        this.surgeRing.destroy();
        this.surgeRing = null;
      }
    };

    const finalizeAmbush = () => {
      cleanupCutsceneVfx();
      this.host.clearCameraOverride();

      if (!state.getFlag('grotto.ambushStarted')) {
        state.setFlag('grotto.ambushStarted', true);
        if (!state.getFlag('grotto.damianDead')) {
          state.setFlag('grotto.damianDead', true);
          combat.spawnDecal(675, 192, 'fx_blood');
        }
        this.syncGrottoParty();
        this.spawnEnsAmbushSquad();
        this.host.rebuildZoneWallsAndProps();
        state.snapshotCheckpoint();
      }

      this.host.setPhase('combat');
      this.host.refreshHUD();
      this.host.dialogue.enqueue(buildPostSurgeAmbushDialogue(this.dialogueCallbacks));
    };

    this.host.setCameraOverride(520, 420);

    cutscene.start(
      [
        // Beat 1: Ad-hoc circuit-board flashbang blinds the bar as Damian darts back toward entrance
        {
          durationSec: 0.75,
          onStart: () => {
            scene.cameras?.main?.flash?.(480, 255, 255, 255);
            combat.shake(0.012, 320);
            eventBus.emit('audio:sfx', { name: 'psy_blast' });
            combat.spawnFloatingText(385, 455, '*BANG!!* BLINDING WHITE FLASH!', '#ffffff');
          },
          onUpdate: (_dt, _el, progress) => {
            if (this.damianSprite) {
              const nx = Phaser.Math.Linear(385, 315, progress);
              this.damianSprite.setPosition(nx, 490);
              this.damianSprite.setRotation(Math.PI);
              this.host.setCameraOverride(nx + 40, 470);
            }
          },
        },
        // Beat 2: ENS hit squad blocks the entrance ("That's the one, light him up!") -> Damian veers onto DJ stage!
        {
          durationSec: 1.1,
          onStart: () => {
            combat.spawnFloatingText(325, 445, 'ENS: “THAT’S THE ONE, LIGHT HIM UP!”', '#ff2a4b');
            eventBus.emit('audio:sfx', { name: 'door' });
            eventBus.emit('audio:sfx', { name: 'pistol' });
          },
          onUpdate: (_dt, _el, progress) => {
            if (this.damianSprite) {
              const nx = Phaser.Math.Linear(315, 675, progress);
              const ny = Phaser.Math.Linear(490, 175, progress);
              this.damianSprite.setPosition(nx, ny);
              this.damianSprite.setRotation(Math.atan2(175 - 490, 675 - 315));
              this.host.setCameraOverride(nx, ny);
            }
          },
        },
        // Beat 3: Slams full weight into Skye -> [Request Accepted. Transferring data 51.3%=====>100%.]
        {
          durationSec: 1.0,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'virus_surge' });
            combat.shake(0.014, 280);
            combat.spawnFloatingText(690, 130, 'TRANSFERRING DATA 51.3% -> 100%', '#c084fc');
            this.host.setCameraOverride(685, 155);
            this.surgeRing = scene.add.circle(688, 145, 14, 0x00f0ff, 0.28).setDepth(45);
            this.surgeRing.setStrokeStyle(4, 0xc084fc, 0.95);
          },
          onUpdate: (_dt, _el, progress) => {
            if (this.surgeRing) {
              this.surgeRing.setRadius(14 + progress * 155);
              this.surgeRing.setAlpha(1 - progress * 0.85);
            }
          },
        },
        // Beat 4: Gunfire cuts Damian down on the stage as Houston flanks in behind the ENS squad
        {
          durationSec: 0.85,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'shotgun' });
            eventBus.emit('audio:sfx', { name: 'pistol' });
            combat.shake(0.012, 240);
            combat.spawnSparks(675, 185, 0xff2a4b, 14, 180);
            combat.spawnDecal(675, 192, 'fx_blood');
            if (this.damianSprite) {
              this.damianSprite.destroy();
              this.damianSprite = null;
            }
            state.setFlag('grotto.damianDead', true);
            this.host.rebuildZoneWallsAndProps();
            combat.spawnFloatingText(675, 165, 'DAMIAN JOHNSON DOWN!', '#ff2a4b');
          },
        },
      ],
      finalizeAmbush,
      cleanupCutsceneVfx,
    );
  }

  private handleBeginFirefight(): void {
    this.host.combat.spawnFloatingText(
      this.host.getPlayer().x,
      this.host.getPlayer().y - 30,
      'WEAPONS HOT!',
      '#ff2a4b',
    );
    this.host.refreshHUD();
  }

  private spawnEnsAmbushSquad(): void {
    this.host.clearEnemies();
    this.host.spawnEnemy('grotto_ens_rifle_1', 'ens_rifle', 380, 470);
    this.host.spawnEnemy('grotto_ens_rifle_2', 'ens_rifle', 440, 560);
    this.host.spawnEnemy('grotto_ens_breacher', 'ens_breacher', 475, 420);
    this.host.spawnEnemy('grotto_ens_psymage', 'ens_psymage', 355, 515);
  }

  private inspectDamianBody(): void {
    const { state, combat, dialogue } = this.host;
    const item = EVIDENCE_BY_ID.grotto_damian_upload;
    const isNew = state.addEvidence('grotto_damian_upload');
    state.setFlag('grotto.damianInspected', true);
    eventBus.emit('audio:sfx', { name: 'pickup' });
    if (isNew && item) {
      combat.spawnFloatingText(675, 165, `CLUE LOGGED: ${item.shortTitle.toUpperCase()}`, '#c084fc');
    }
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());

    const canFinishNow = canFinishGrottoChapter(state);
    dialogue.enqueue(buildDamianBodyDialogue(canFinishNow, this.dialogueCallbacks));
  }

  private lootEnsPhone(): void {
    const { state, combat, dialogue } = this.host;
    const item = EVIDENCE_BY_ID.grotto_ens_phone;
    const isNew = state.addEvidence('grotto_ens_phone');
    state.setFlag('grotto.ensPhoneLooted', true);
    eventBus.emit('audio:sfx', { name: 'pickup' });
    if (isNew && item) {
      combat.spawnFloatingText(415, 468, `CLUE LOGGED: ${item.shortTitle.toUpperCase()}`, '#ffb000');
    }
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());

    const canFinishNow = canFinishGrottoChapter(state);
    dialogue.enqueue(buildEnsPhoneDialogue(canFinishNow, this.dialogueCallbacks));
  }

  private completeChapter(): void {
    const { state } = this.host;
    state.setFlag('grotto.completed', true);
    state.markLevelCompleted('act1_halo_grotto');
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
