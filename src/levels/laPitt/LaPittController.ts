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
  buildArmorDealerDialogue,
  buildArmsDealerDialogue,
  buildBituitusConfessionDialogue,
  buildBituitusParleyDialogue,
  buildBituitusPhase2Dialogue,
  buildC208RiverRpgDialogue,
  buildContextualMitchCodec,
  buildCornerGuardDialogue,
  buildGamblingTableDialogue,
  buildLaPittOpeningDialogue,
  buildLouisDialogue,
  buildLuxuryAvDialogue,
  buildMadameDialogue,
  buildMetroClinicDialogue,
  buildMetroShakedownDialogue,
  buildPartyBanterDialogue,
  buildRaveClearedDialogue,
  buildRaveEntryDialogue,
  buildSupplyGuardsDialogue,
  buildTouristBarDialogue,
  buildTunnelKeypadDialogue,
  type LaPittDialogueCallbacks,
} from '@/data/dialogues/laPittDialogues';
import {
  FN_RAL_PRICE,
  MARKET_AMMO_PRICE,
  MARKET_STIM_PRICE,
  SUBDERMAL_ARMOR_BONUS_HP,
  SUBDERMAL_ARMOR_PRICE,
  canOpenHideoutTunnel,
  describeBlackMarketUpgrades,
  describeHideoutRoute,
  getLaPittObjectiveText,
} from './laPittRules';
import { LA_PITT_LEVEL_DEFINITION } from './laPittMapData';

const KOSTIKA_ARREST_NOTE =
  'Arrested by EU Police after the Suites La Rosière lobby shootout.';

export class LaPittController implements LevelController {
  private host: LevelHostContext;
  private callbacks: LaPittDialogueCallbacks;

  private bossPhase: 1 | 2 = 1;
  private phase2Triggered = false;
  private bossFightActive = false;
  private epilogueLaunched = false;

  private ambientAvTimer = 14;
  private riverAnimTime = 0;
  private riverGfx: Phaser.GameObjects.Graphics | null = null;
  private transientObjects: Phaser.GameObjects.GameObject[] = [];
  private c208RiverSprite: Phaser.GameObjects.Sprite | null = null;
  private c208RippleGfx: Phaser.GameObjects.Graphics | null = null;

  constructor(host: LevelHostContext) {
    this.host = host;
    this.callbacks = {
      onBuyFnRal: () => this.handleBuyFnRal(),
      onBuyArmor: () => this.handleBuyArmor(),
      onBuyStim: () => this.handleBuyStim(),
      onBuyAmmo: () => this.handleBuyAmmo(),
      onGamble: (stake) => this.handleGamble(stake),
      onSupplyEavesdrop: () => this.handleSupplyEavesdrop(),
      onSupplyBribe: (cost) => this.handleSupplyBribe(cost),
      onStartSupplyAmbush: () => this.handleStartSupplyAmbush(),
      onTriggerRaveTrap: () => this.handleTriggerRaveTrap(),
      onStartMetroShakedown: () => this.handleStartMetroShakedown(),
      onPayMetroShakedown: () => this.handlePayMetroShakedown(),
      onDonateMetroClinic: (method) => this.handleDonateMetroClinic(method),
      onClinicPatchUp: () => this.handleClinicPatchUp(),
      onLouisTrustEarned: (method) => this.handleLouisTrustEarned(method),
      onMadameTraceCode: () => this.handleMadameTraceCode(),
      onUnlockTunnel: () => this.handleUnlockTunnel(),
      onEnterPenthouse: () => this.handleEnterPenthouse(),
      onStartBituitusBossFight: () => this.handleStartBituitusBossFight(),
      onBituitusConfessionLogged: () => this.handleBituitusConfessionLogged(),
      onStartC208RpgClimax: () => this.handleStartC208RpgClimax(),
      onFireC208Rpg: () => this.handleFireC208Rpg(),
    };

    this.host.scene.events?.once?.(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupZoneVisuals();
    });
  }

  onLevelStart(fromSave: boolean): void {
    const { state, dialogue } = this.host;
    state.setCurrentLocation(
      'act1_la_pitt',
      state.getCurrentZoneId() || LA_PITT_LEVEL_DEFINITION.defaultZoneId,
    );

    if (state.getPartyMember('kostika').status !== 'absent') {
      state.setPartyStatus('kostika', 'absent', KOSTIKA_ARREST_NOTE);
    }

    // Returning from Riverbed Epilogue CinematicScene -> present Episode 5 Victory Summary
    if (state.getFlag('laPitt.pendingVictoryModal')) {
      state.setFlag('laPitt.pendingVictoryModal', false);
      state.setFlag('laPitt.completed', true);
      state.markLevelCompleted('act1_la_pitt');
      this.host.saveManager.save(state.serialize());
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
      eventBus.emit('modal:open', {
        id: 'victory',
        data: this.getVictorySummary(),
      });
      return;
    }

    // Resume safety if saved between Bituitus defeat and Riverbed Epilogue
    if (
      fromSave &&
      state.getFlag('laPitt.bituitusDefeated') &&
      !state.getFlag('laPitt.completed') &&
      !dialogue.isOpen()
    ) {
      if (state.getFlag('laPitt.confessionLogged')) {
        this.handleStartC208RpgClimax();
      } else {
        dialogue.enqueue(buildBituitusConfessionDialogue(this.callbacks));
      }
      return;
    }

    // Play verbatim opening conversation in-world on fresh start
    if (!fromSave && !state.getFlag('laPitt.openingPlayed') && !dialogue.isOpen()) {
      state.setFlag('laPitt.openingPlayed', true);
      dialogue.enqueue(buildLaPittOpeningDialogue());
    }

    this.host.saveManager.save(state.serialize());
  }

  onZoneEntered(zoneId: string): void {
    const { state, combat } = this.host;
    state.setCurrentLocation('act1_la_pitt', zoneId);
    this.host.setTurret(null);
    this.cleanupZoneVisuals();
    this.bossFightActive = false;
    this.bossPhase = 1;
    this.phase2Triggered = false;
    this.epilogueLaunched = false;

    const activeEnc = state.getFlag<string>('laPitt.activeEncounter', '');

    if (zoneId === 'bituitus_penthouse') {
      this.createPanoramicRiverRenderer();
    }

    this.syncZoneParty(zoneId);

    if (state.getFlag('laPitt.completed')) {
      this.host.setPhase('victory');
      eventBus.emit('audio:mode', { mode: 'victory' });
    } else if (
      zoneId === 'la_pitt_surface' &&
      activeEnc === 'the_rave' &&
      !state.getFlag('laPitt.raveCleared')
    ) {
      this.spawnRaveAmbush();
    } else if (
      zoneId === 'la_pitt_surface' &&
      activeEnc === 'supply_patrol' &&
      !state.getFlag('laPitt.supplyAmbushCleared')
    ) {
      this.spawnSupplyPatrol();
    } else if (
      zoneId === 'la_pitt_metro' &&
      activeEnc === 'metro_shakedown' &&
      !state.getFlag('laPitt.metroShakedownCleared')
    ) {
      this.spawnMetroShakedown();
    } else if (
      zoneId === 'bituitus_penthouse' &&
      activeEnc === 'bituitus_boss' &&
      !state.getFlag('laPitt.bituitusDefeated')
    ) {
      this.spawnBituitusBossFight();
    } else {
      this.host.setPhase('explore');
      const zoneDef = LA_PITT_LEVEL_DEFINITION.zones[zoneId];
      eventBus.emit('audio:mode', { mode: zoneDef?.musicMode ?? 'la_pitt_market' });
    }

    combat.clearTransient();
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
  }

  onUpdate(dt: number, zoneId: string): void {
    const { state, dialogue, cutscene } = this.host;
    const phase = this.host.getPhase();
    const player = this.host.getPlayer();

    // Animate panoramic Seine River & Paris Skyline reflections in Bituitus's penthouse
    if (zoneId === 'bituitus_penthouse') {
      this.riverAnimTime += dt;
      this.renderPanoramicRiverBackdrop();
      this.renderC208WaterRipples();
    }

    // Subtle luxury AV thruster ambience on La Pitt Surface
    if (
      zoneId === 'la_pitt_surface' &&
      phase === 'explore' &&
      !dialogue.isOpen() &&
      !cutscene.isActive()
    ) {
      this.ambientAvTimer -= dt;
      if (this.ambientAvTimer <= 0) {
        this.ambientAvTimer = 17 + Math.random() * 10;
        eventBus.emit('audio:sfx', { name: 'av_landing' });
      }

      // Auto-enter Bituitus's penthouse when walking through the unlocked Northeast Service Tunnel
      if (
        state.getFlag('laPitt.tunnelUnlocked') &&
        player.x >= 2040 &&
        player.x <= 2136 &&
        player.y >= 130 &&
        player.y <= 198
      ) {
        this.handleEnterPenthouse();
        return;
      }
    }

    // Penthouse: trigger Bituitus parley automatically on walking into the main marble lounge
    if (
      zoneId === 'bituitus_penthouse' &&
      phase === 'explore' &&
      !dialogue.isOpen() &&
      !cutscene.isActive() &&
      !state.getFlag('laPitt.bituitusParleyDone') &&
      !state.getFlag('laPitt.bituitusDefeated') &&
      player.x >= 445
    ) {
      state.setFlag('laPitt.bituitusParleyDone', true);
      dialogue.enqueue(buildBituitusParleyDialogue(this.callbacks));
      return;
    }

    // Bituitus Boss Fight: monitor HP for Phase 2 transition (<= 50% HP) & keep HUD bar synced
    if (
      zoneId === 'bituitus_penthouse' &&
      phase === 'combat' &&
      this.bossFightActive
    ) {
      const boss = this.findBituitusBoss();
      if (boss && boss.alive) {
        if (!this.phase2Triggered && boss.hp <= boss.maxHp * 0.5) {
          this.triggerBituitusPhase2();
        }
        this.host.refreshHUD();
      }
    }
  }

  onPlayerFire(zoneId: string): boolean {
    const { state } = this.host;
    const player = this.host.getPlayer();

    // Firing inside Bituitus's penthouse before parley immediately starts the boss fight
    if (
      zoneId === 'bituitus_penthouse' &&
      this.host.getPhase() === 'explore' &&
      !state.getFlag('laPitt.bituitusDefeated')
    ) {
      state.setFlag('laPitt.bituitusParleyDone', true);
      this.handleStartBituitusBossFight();
      return false;
    }

    // Firing near ENS Supply Patrol on surface aggros them
    if (
      zoneId === 'la_pitt_surface' &&
      this.host.getPhase() === 'explore' &&
      !state.getFlag('laPitt.supplyAmbushCleared') &&
      !state.getFlag('laPitt.supplyBribed') &&
      Math.hypot(player.x - 1505, player.y - 585) <= 260
    ) {
      this.handleStartSupplyAmbush();
    }

    return false;
  }

  getObjectiveText(): string {
    return getLaPittObjectiveText(
      this.host.state,
      this.host.getPhase(),
      this.host.getZoneId(),
      this.bossPhase,
    );
  }

  getBossBarSnapshot(): BossBarSnapshot | null {
    if (
      this.host.getZoneId() !== 'bituitus_penthouse' ||
      this.host.getPhase() !== 'combat' ||
      !this.bossFightActive
    ) {
      return null;
    }
    const boss = this.findBituitusBoss();
    if (!boss || !boss.alive) return null;
    return {
      name: 'BITUITUS // ENS FINANCIER & SHROUD PSYCHIC',
      subtitle:
        this.bossPhase === 2
          ? 'PHASE 2 — SHROUD OVERLOAD & LASER TURRET ONLINE'
          : 'PHASE 1 — PENTHOUSE SECURITY DETAIL',
      hp: Math.max(0, Math.ceil(boss.hp)),
      maxHp: boss.maxHp,
      phase: this.bossPhase,
    };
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

    if (phase === 'cutscene' || phase === 'combat') {
      return list;
    }

    if (zoneId === 'la_pitt_surface') {
      // Alley corner rifle guard
      list.push({
        id: 'talk_corner_guard',
        x: 470,
        y: 685,
        radius: 82,
        label: 'SPEAK TO LA PITT GATE GUARD',
        highlightColor: 0xffb000,
        action: () => this.host.dialogue.enqueue(buildCornerGuardDialogue()),
      });

      // Northwest Luxury AV Landing Pad
      list.push({
        id: 'inspect_luxury_av',
        x: 780,
        y: 295,
        radius: 95,
        label: 'INSPECT CORPORATE LUXURY AV',
        badge: 'TAX-FREE VIP',
        highlightColor: 0x38bdf8,
        action: () => this.host.dialogue.enqueue(buildLuxuryAvDialogue()),
      });

      // Black Market Arms Dealer (FN-RAL Slot 5, Stims, Ammo)
      list.push({
        id: 'shop_arms_dealer',
        x: 755,
        y: 515,
        radius: 96,
        label: state.hasWeapon('rifle_fn_ral')
          ? 'ARMS STALL (STIMS / AMMO)'
          : `ARMS STALL — FN-RAL [5] (€${FN_RAL_PRICE})`,
        badge: 'SHOP',
        throughGlass: true,
        highlightColor: 0x33ff88,
        action: () =>
          this.host.dialogue.enqueue(buildArmsDealerDialogue(state, this.callbacks)),
      });

      // Ripper & Armor Dealer (+35 Max HP Subdermal Weave)
      list.push({
        id: 'shop_armor_dealer',
        x: 1135,
        y: 515,
        radius: 96,
        label: state.getFlag('laPitt.armorBought')
          ? 'RIPPER & ARMOR STALL'
          : `SUBDERMAL ARMOR +${SUBDERMAL_ARMOR_BONUS_HP} HP (€${SUBDERMAL_ARMOR_PRICE})`,
        badge: state.getFlag('laPitt.armorBought') ? 'INSTALLED' : 'UPGRADE',
        throughGlass: true,
        highlightColor: 0xc084fc,
        action: () =>
          this.host.dialogue.enqueue(buildArmorDealerDialogue(state, this.callbacks)),
      });

      // Tourist Lounge Bar
      list.push({
        id: 'talk_tourist_bar',
        x: 780,
        y: 910,
        radius: 96,
        label: 'TALK TO TOURIST LOUNGE BARTENDER',
        badge: 'RUMORS',
        throughGlass: true,
        highlightColor: 0xff4fd8,
        action: () => this.host.dialogue.enqueue(buildTouristBarDialogue()),
      });

      // High-Stakes Street Dice Gambling Table
      list.push({
        id: 'play_street_dice',
        x: 1059,
        y: 910,
        radius: 96,
        label: 'PLAY HIGH-STAKES STREET DICE',
        badge: 'WAGER',
        throughGlass: true,
        highlightColor: 0xfbbf24,
        action: () =>
          this.host.dialogue.enqueue(buildGamblingTableDialogue(state, this.callbacks)),
      });

      // ENS Supply Patrol (stealth eavesdrop, bribe, or ambush)
      if (
        !state.getFlag('laPitt.supplyAmbushCleared') &&
        !state.getFlag('laPitt.supplyBribed')
      ) {
        list.push({
          id: 'ens_supply_patrol',
          x: 1505,
          y: 585,
          radius: 96,
          label: 'APPROACH ENS SUPPLY PATROL',
          badge: 'LEAD',
          highlightColor: 0xff2a4b,
          action: () =>
            this.host.dialogue.enqueue(buildSupplyGuardsDialogue(state, this.callbacks)),
        });
      }

      // Metro Descent Stairwell
      list.push({
        id: 'enter_la_pitt_metro',
        x: 1080,
        y: 1335,
        radius: 88,
        label: 'DESCEND TO MÉTRO UNDERBELLY (LOUIS & MADAME)',
        badge: 'ZONE',
        highlightColor: 0x38bdf8,
        action: () => {
          eventBus.emit('audio:sfx', { name: 'door' });
          this.host.transitionZone('la_pitt_metro', 780, 150);
        },
      });

      // Optional "The Rave" VIP Trap Club
      if (!state.getFlag('laPitt.raveCleared')) {
        list.push({
          id: 'enter_the_rave',
          x: 1665,
          y: 1070,
          radius: 88,
          label: 'APPROACH "THE RAVE" VIP DOORMAN',
          badge: 'RISK / OVERRIDE',
          highlightColor: 0xd946ef,
          action: () =>
            this.host.dialogue.enqueue(buildRaveEntryDialogue(this.callbacks)),
        });
      }

      // Northeast Service Tunnel Keypad
      list.push({
        id: 'tunnel_keypad',
        x: 2005,
        y: 255,
        radius: 88,
        label: state.getFlag('laPitt.tunnelUnlocked')
          ? 'ENTER BITUITUS’S SERVICE TUNNEL'
          : canOpenHideoutTunnel(state)
            ? 'UNLOCK NORTHEAST SERVICE KEYPAD'
            : 'INSPECT NORTHEAST SERVICE KEYPAD',
        badge: state.getFlag('laPitt.tunnelUnlocked')
          ? 'OPEN'
          : canOpenHideoutTunnel(state)
            ? 'READY'
            : 'LOCKED',
        highlightColor: canOpenHideoutTunnel(state) ? 0x33ff88 : 0xffb000,
        action: () =>
          this.host.dialogue.enqueue(buildTunnelKeypadDialogue(state, this.callbacks)),
      });

      if (state.getFlag('laPitt.tunnelUnlocked')) {
        list.push({
          id: 'enter_penthouse_hatch',
          x: 2088,
          y: 170,
          radius: 84,
          label: 'DESCEND TO BITUITUS’S RIVERFRONT PENTHOUSE',
          badge: 'CONFRONT',
          highlightColor: 0xff2a4b,
          action: () => this.handleEnterPenthouse(),
        });
      }

      if (state.getFlag('laPitt.completed')) {
        list.push({
          id: 'review_ep5_debrief',
          x: 560,
          y: 740,
          radius: 82,
          label: 'REVIEW EPISODE 5 DEBRIEF',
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
    } else if (zoneId === 'la_pitt_metro') {
      // Stairs back up to La Pitt Surface
      list.push({
        id: 'exit_metro_to_surface',
        x: 780,
        y: 120,
        radius: 80,
        label: 'ASCEND TO LA PITT SURFACE MARKET',
        badge: 'SURFACE',
        highlightColor: 0x38bdf8,
        action: () => {
          eventBus.emit('audio:sfx', { name: 'door' });
          this.host.transitionZone('la_pitt_surface', 1080, 1280);
        },
      });

      // Louis (Emperor of the Rats / Hobo King)
      list.push({
        id: 'talk_louis',
        x: 330,
        y: 290,
        radius: 92,
        label: state.getFlag('laPitt.louisLocationKnown')
          ? 'SPEAK WITH LOUIS (EMPEROR OF THE RATS)'
          : 'APPROACH LOUIS — EMPEROR OF THE RATS',
        badge: state.getFlag('laPitt.louisLocationKnown') ? 'ALLY' : 'KEY LEAD',
        highlightColor: 0xf59e0b,
        action: () =>
          this.host.dialogue.enqueue(buildLouisDialogue(state, this.callbacks)),
      });

      // East Platform ENS Tax Shakedown
      if (!state.getFlag('laPitt.metroShakedownCleared')) {
        list.push({
          id: 'metro_ens_shakedown',
          x: 1265,
          y: 300,
          radius: 96,
          label: 'INTERVENE IN ENS RATION SHAKEDOWN',
          badge: 'LOUIS FAVOR',
          highlightColor: 0xff2a4b,
          action: () =>
            this.host.dialogue.enqueue(buildMetroShakedownDialogue(state, this.callbacks)),
        });
      }

      // Madame the Psychic
      list.push({
        id: 'talk_madame',
        x: 260,
        y: 820,
        radius: 94,
        label: state.getFlag('laPitt.madameCodeTraced')
          ? 'CONSULT MADAME (CODE 419-808)'
          : 'CONSULT MADAME THE PSYCHIC',
        badge: state.getFlag('laPitt.madameCodeTraced') ? 'TRACED' : 'SHROUD',
        highlightColor: 0xc084fc,
        action: () =>
          this.host.dialogue.enqueue(buildMadameDialogue(state, this.callbacks)),
      });

      // South-East Makeshift Metro Clinic
      list.push({
        id: 'metro_outcast_clinic',
        x: 1215,
        y: 815,
        radius: 92,
        label: state.getFlag('laPitt.metroClinicHelped')
          ? 'OUTCAST CLINIC (FREE PATCH-UP)'
          : 'HELP OUTCAST CLINIC (DONATE €200 / 2 STIMS)',
        badge: state.getFlag('laPitt.metroClinicHelped') ? 'HEAL' : 'MERCY',
        highlightColor: 0x2dd4bf,
        action: () =>
          this.host.dialogue.enqueue(buildMetroClinicDialogue(state, this.callbacks)),
      });
    } else if (zoneId === 'bituitus_penthouse') {
      if (!state.getFlag('laPitt.bituitusDefeated')) {
        list.push({
          id: 'confront_bituitus',
          x: 910,
          y: 440,
          radius: 108,
          label: 'CONFRONT BITUITUS',
          badge: 'BOSS',
          highlightColor: 0xfbbf24,
          action: () => {
            state.setFlag('laPitt.bituitusParleyDone', true);
            this.host.dialogue.enqueue(buildBituitusParleyDialogue(this.callbacks));
          },
        });

        list.push({
          id: 'exit_penthouse_to_surface',
          x: 85,
          y: 440,
          radius: 75,
          label: 'RETURN TO LA PITT SURFACE MARKET',
          highlightColor: 0x38bdf8,
          action: () => {
            eventBus.emit('audio:sfx', { name: 'door' });
            this.host.transitionZone('la_pitt_surface', 2088, 285);
          },
        });
      } else if (state.getFlag('laPitt.completed')) {
        list.push({
          id: 'review_ep5_debrief_penthouse',
          x: 680,
          y: 440,
          radius: 90,
          label: 'REVIEW EPISODE 5 DEBRIEF',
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

    // Party banter across all zones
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
        action: () =>
          this.host.dialogue.enqueue(buildPartyBanterDialogue(id, state, zoneId)),
      });
    }

    return list;
  }

  onEnemyKilled(enemy: Enemy): void {
    const { state } = this.host;
    if (this.host.getPhase() !== 'combat') return;

    const enc = state.getFlag<string>('laPitt.activeEncounter', '');

    // Boss Fight special win condition: defeating Bituitus immediately concludes the boss fight!
    if (enc === 'bituitus_boss' && enemy.spec.type === 'bituitus_boss') {
      this.handleBituitusBossDefeated();
      return;
    }

    const remaining = this.host.getEnemies().filter((e) => e.alive);
    if (remaining.length > 0) return;

    state.setFlag('laPitt.activeEncounter', '');

    if (enc === 'the_rave') {
      state.setFlag('laPitt.raveCleared', true);
      state.setFlag('laPitt.raveOverrideLooted', true);
      state.addEvidence('ep5_hideout_access');
      this.host.setPhase('explore');
      eventBus.emit('audio:mode', { mode: 'la_pitt_market' });
      eventBus.emit('audio:sfx', { name: 'pickup' });
      eventBus.emit('toast:show', {
        text: 'LOOTED: MASTER TUNNEL OVERRIDE KEYCARD!',
        color: '#33ff88',
      });
      this.syncZoneParty('la_pitt_surface');
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());
      this.host.dialogue.enqueue(buildRaveClearedDialogue());
    } else if (enc === 'supply_patrol') {
      state.setFlag('laPitt.supplyAmbushCleared', true);
      state.setFlag('laPitt.supplyLocationKnown', true);
      state.setFlag('laPitt.supplyCodeLooted', true);
      state.addEvidence('ep5_hideout_access');
      this.host.setPhase('explore');
      eventBus.emit('audio:mode', { mode: 'la_pitt_market' });
      eventBus.emit('audio:sfx', { name: 'pickup' });
      eventBus.emit('toast:show', {
        text: 'RECOVERED: NE TUNNEL LOCATION & KEYPAD CODE (419-808)!',
        color: '#33ff88',
      });
      this.syncZoneParty('la_pitt_surface');
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());
      this.host.dialogue.enqueue([
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'SUPPLY MANIFEST',
          text: '“Got their encrypted delivery tablet—Northeast Service Tunnel, rotating keypad PIN 419-808. We have full access to Bituitus’s riverfront hideout.”',
        },
      ]);
    } else if (enc === 'metro_shakedown') {
      state.setFlag('laPitt.metroShakedownCleared', true);
      this.host.setPhase('explore');
      eventBus.emit('audio:mode', { mode: 'la_pitt_metro' });
      eventBus.emit('toast:show', {
        text: 'METRO SHAKEDOWN CLEARED — REPORT TO LOUIS!',
        color: '#f59e0b',
      });
      this.syncZoneParty('la_pitt_metro');
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
      this.host.saveManager.save(state.serialize());
      this.host.dialogue.enqueue([
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'EAST PLATFORM',
          text: '“ENS collectors are down and the Metro rations are safe! Head back to Louis’s throne on the west end—he’ll definitely hear us out now.”',
        },
      ]);
    } else {
      this.host.setPhase('explore');
      this.host.rebuildZoneWallsAndProps();
      this.host.refreshHUD();
    }
  }

  onTurretDestroyed(): void {
    this.host.setTurret(null);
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
    this.host.setTurret(null);
    this.bossFightActive = false;
    this.bossPhase = 1;
    this.phase2Triggered = false;

    const zoneId = this.host.getZoneId();
    const activeEnc = state.getFlag<string>('laPitt.activeEncounter', '');
    const player = this.host.getPlayer();

    if (zoneId === 'bituitus_penthouse' && activeEnc === 'bituitus_boss') {
      player.setPosition(300, 440);
      this.spawnBituitusBossFight();
    } else if (zoneId === 'la_pitt_surface' && activeEnc === 'the_rave') {
      player.setPosition(1775, 1070);
      this.spawnRaveAmbush();
    } else if (zoneId === 'la_pitt_surface' && activeEnc === 'supply_patrol') {
      player.setPosition(1365, 585);
      this.spawnSupplyPatrol();
    } else if (zoneId === 'la_pitt_metro' && activeEnc === 'metro_shakedown') {
      player.setPosition(1090, 300);
      this.spawnMetroShakedown();
    } else {
      const def = LA_PITT_LEVEL_DEFINITION.zones[zoneId];
      player.setPosition(def.defaultSpawn.x, def.defaultSpawn.y);
      this.host.setPhase('explore');
      eventBus.emit('audio:mode', { mode: def.musicMode });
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
      levelId: 'act1_la_pitt',
      title: 'LA PITT — CONSPIRACY EXPOSED',
      nextLeadTitle: 'NEXT: FOREIGNLEGION — EIFFEL TOWER (10:30 PM)',
      debriefParagraph:
        'Through the tax-free slums, luxury AV pads, and subterranean Metro tunnels of La Pitt, you tracked ENS financier Bituitus to his panoramic Seine riverfront penthouse and broke his corporate-psychic security detail. Before being silenced by a rocket fired straight through the glass by the grey-poncho phantom standing impossibly on the river water, Bituitus confessed the truth: NanoDigital—the largest megacorp on earth—is bankrolling the ENS, provided Vercingetorix with the super AI PROJECT: Athena, and a massive attack is set for Notre Dame at midnight. Dragged from the muddy Seine embankment by Rayner and three matte-black ForeignLegion SUVs, the crew now rides toward the Eiffel Tower.',
      highlights: [
        { label: 'HIDEOUT ACCESS ROUTE', value: describeHideoutRoute(state) },
        { label: 'BLACK MARKET GEAR', value: describeBlackMarketUpgrades(state) },
        {
          label: 'BITUITUS CONFESSION',
          value: 'NanoDigital Funds ENS // PROJECT: Athena (Super AI) // Notre Dame at Midnight',
        },
        {
          label: 'RIVERBED INTERCEPT',
          value: 'ForeignLegion Convoy (Rayner) — Summoned to Eiffel Tower',
        },
      ],
      evidenceFound: state.getEvidenceCount('act1_la_pitt'),
      evidenceTotal: state.getTotalEvidenceForLevel('act1_la_pitt'),
      kills: stats.kills,
      shotsFired: stats.shotsFired,
      restarts: stats.restarts,
      eurocredits: state.getCredits(),
      nextLevelId: 'act1_eiffel_tower',
      nextLevelLabel: 'CONTINUE TO EP. 6: EIFFEL TOWER ▶',
    };
  }

  // =========================================================================
  // BLACK MARKET SHOPS, GAMBLING & LEAD HANDLERS
  // =========================================================================

  private handleBuyFnRal(): void {
    const { state } = this.host;
    if (state.hasWeapon('rifle_fn_ral')) return;
    if (!state.spendCredits(FN_RAL_PRICE)) return;

    state.unlockWeapon('rifle_fn_ral', 40);
    state.setFlag('laPitt.fnRalBought', true);
    this.host.getPlayer().switchWeapon('rifle_fn_ral');
    eventBus.emit('audio:sfx', { name: 'cash_transfer' });
    eventBus.emit('toast:show', {
      text: 'EQUIPPED: FN-RAL BATTLE RIFLE [SLOT 5] (+40 RDS)',
      color: '#38bdf8',
    });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleBuyArmor(): void {
    const { state } = this.host;
    if (state.getFlag('laPitt.armorBought')) return;
    if (!state.spendCredits(SUBDERMAL_ARMOR_PRICE)) return;

    const p = state.getPlayer();
    p.maxHp += SUBDERMAL_ARMOR_BONUS_HP;
    p.hp = p.maxHp;
    state.setFlag('laPitt.armorBought', true);
    eventBus.emit('audio:sfx', { name: 'cash_transfer' });
    eventBus.emit('toast:show', {
      text: `SUBDERMAL KEVLAR INSTALLED — MAX HP NOW ${p.maxHp}!`,
      color: '#c084fc',
    });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleBuyStim(): void {
    const { state } = this.host;
    if (!state.spendCredits(MARKET_STIM_PRICE)) return;
    state.addStims(1);
    eventBus.emit('audio:sfx', { name: 'pickup' });
    eventBus.emit('toast:show', { text: '+1 COMBAT STIMPACK PURCHASED', color: '#33ff88' });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleBuyAmmo(): void {
    const { state } = this.host;
    if (!state.spendCredits(MARKET_AMMO_PRICE)) return;
    const p = state.getPlayer();
    p.ammo.pistol_9mm = 12;
    if (state.hasWeapon('ens_shotgun')) p.ammo.ens_shotgun = Math.max(p.ammo.ens_shotgun, 14);
    if (state.hasWeapon('smg_tech_assault')) {
      p.ammo.smg_tech_assault = Math.max(p.ammo.smg_tech_assault, 50);
    }
    if (state.hasWeapon('rifle_fn_ral')) {
      p.ammo.rifle_fn_ral = Math.max(p.ammo.rifle_fn_ral, 40);
    }
    eventBus.emit('audio:sfx', { name: 'reload' });
    eventBus.emit('toast:show', { text: 'ALL WEAPON MAGAZINES RESUPPLIED!', color: '#33ff88' });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleGamble(stake: number): void {
    const { state } = this.host;
    if (!state.spendCredits(stake)) return;

    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const total = d1 + d2;
    const won = total >= 7;

    if (won) {
      const payout = Math.round(stake * 2.5);
      const net = payout - stake;
      state.addCredits(payout);
      eventBus.emit('audio:sfx', { name: 'cash_transfer' });
      this.host.dialogue.enqueue([
        {
          speaker: 'STREET DICE CROUPIER',
          portrait: 'pitt_guard',
          mode: 'npc',
          freq: `ROLL: ${d1} + ${d2} = ${total}`,
          text: `“${d1} and ${d2}—${total}! Hot hand! Take your €${payout} payout (+€${net} profit). Spend it before the ENS taxes your pulse!”`,
        },
      ]);
    } else {
      eventBus.emit('audio:sfx', { name: 'ui_click' });
      this.host.dialogue.enqueue([
        {
          speaker: 'STREET DICE CROUPIER',
          portrait: 'pitt_guard',
          mode: 'npc',
          freq: `ROLL: ${d1} + ${d2} = ${total}`,
          text: `“${d1} and ${d2}—${total}. House takes €${stake}. Tough luck, soldier—want to win it back?”`,
        },
      ]);
    }

    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleSupplyEavesdrop(): void {
    const { state } = this.host;
    state.setFlag('laPitt.supplyLocationKnown', true);
    eventBus.emit('audio:sfx', { name: 'hack' });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleSupplyBribe(cost: number): void {
    const { state } = this.host;
    if (!state.spendCredits(cost)) return;
    state.setFlag('laPitt.supplyBribed', true);
    state.setFlag('laPitt.supplyLocationKnown', true);
    state.setFlag('laPitt.supplyCodeLooted', true);
    state.addEvidence('ep5_hideout_access');
    eventBus.emit('audio:sfx', { name: 'cash_transfer' });
    eventBus.emit('toast:show', {
      text: 'HIDEOUT LOCATION + KEYPAD PIN (419-808) ACQUIRED!',
      color: '#33ff88',
    });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleStartSupplyAmbush(): void {
    const { state } = this.host;
    state.setFlag('laPitt.activeEncounter', 'supply_patrol');
    state.snapshotCheckpoint();
    this.spawnSupplyPatrol();
  }

  private spawnSupplyPatrol(): void {
    this.host.clearEnemies();
    this.host.spawnEnemy('supply_1', 'pitt_supply_guard', 1485, 550);
    this.host.spawnEnemy('supply_2', 'pitt_supply_guard', 1555, 620);
    this.host.spawnEnemy('supply_3', 'ens_breacher', 1520, 685);
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    this.syncZoneParty('la_pitt_surface');
    this.host.refreshHUD();
  }

  private handleTriggerRaveTrap(): void {
    const { state } = this.host;
    state.setFlag('laPitt.activeEncounter', 'the_rave');
    state.snapshotCheckpoint();
    this.host.getPlayer().setPosition(1780, 1070);
    this.spawnRaveAmbush();
  }

  private spawnRaveAmbush(): void {
    this.host.clearEnemies();
    this.host.spawnEnemy('rave_1', 'pitt_rave_enforcer', 2010, 930);
    this.host.spawnEnemy('rave_2', 'pitt_rave_enforcer', 2010, 1215);
    this.host.spawnEnemy('rave_3', 'pitt_rave_enforcer', 2225, 1015);
    this.host.spawnEnemy('rave_4', 'ens_breacher', 2225, 1145);
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'rave_club' });
    this.syncZoneParty('la_pitt_surface');
    this.host.refreshHUD();
  }

  private handleStartMetroShakedown(): void {
    const { state } = this.host;
    state.setFlag('laPitt.activeEncounter', 'metro_shakedown');
    state.snapshotCheckpoint();
    this.spawnMetroShakedown();
  }

  private spawnMetroShakedown(): void {
    this.host.clearEnemies();
    this.host.spawnEnemy('metro_tax_1', 'pitt_supply_guard', 1240, 235);
    this.host.spawnEnemy('metro_tax_2', 'pitt_supply_guard', 1320, 345);
    this.host.spawnEnemy('metro_tax_3', 'ens_breacher', 1390, 285);
    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'combat' });
    this.syncZoneParty('la_pitt_metro');
    this.host.refreshHUD();
  }

  private handlePayMetroShakedown(): void {
    const { state } = this.host;
    if (!state.spendCredits(250)) return;
    state.setFlag('laPitt.metroShakedownCleared', true);
    eventBus.emit('audio:sfx', { name: 'cash_transfer' });
    this.syncZoneParty('la_pitt_metro');
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleDonateMetroClinic(method: 'credits' | 'stims'): void {
    const { state } = this.host;
    if (method === 'credits') {
      if (!state.spendCredits(200)) return;
    } else {
      if (state.getStims() < 2) return;
      state.addStims(-2);
    }
    state.setFlag('laPitt.metroClinicHelped', true);
    eventBus.emit('audio:sfx', { name: 'pickup' });
    eventBus.emit('toast:show', {
      text: 'METRO CLINIC RESUPPLIED — LOUIS WILL TRUST YOU!',
      color: '#2dd4bf',
    });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleClinicPatchUp(): void {
    const p = this.host.state.getPlayer();
    p.hp = p.maxHp;
    eventBus.emit('audio:sfx', { name: 'stim' });
    eventBus.emit('toast:show', { text: 'HP RESTORED TO FULL AT METRO CLINIC', color: '#33ff88' });
    this.host.refreshHUD();
  }

  private handleLouisTrustEarned(method: 'shakedown' | 'clinic' | 'marcus'): void {
    const { state } = this.host;
    state.setFlag('laPitt.louisTrustMethod', method);
    state.setFlag('laPitt.louisLocationKnown', true);
    state.addEvidence('ep5_louis_history');
    if (canOpenHideoutTunnel(state)) {
      state.addEvidence('ep5_hideout_access');
    }
    eventBus.emit('audio:sfx', { name: 'pickup' });
    eventBus.emit('toast:show', {
      text: 'CLUE LOGGED: LOUIS’S HISTORY & NE SERVICE TUNNEL LOCATION',
      color: '#f59e0b',
    });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleMadameTraceCode(): void {
    const { state } = this.host;
    state.setFlag('laPitt.madameCodeTraced', true);
    state.addEvidence('ep5_madame_reading');
    if (canOpenHideoutTunnel(state)) {
      state.addEvidence('ep5_hideout_access');
    }
    eventBus.emit('toast:show', {
      text: 'PSYCHIC TRACE: KEYPAD PIN 419-808 LOGGED!',
      color: '#c084fc',
    });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleUnlockTunnel(): void {
    const { state } = this.host;
    state.setFlag('laPitt.tunnelUnlocked', true);
    state.addEvidence('ep5_hideout_access');
    eventBus.emit('audio:sfx', { name: 'hack' });
    eventBus.emit('audio:sfx', { name: 'door' });
    eventBus.emit('toast:show', {
      text: 'NORTHEAST SERVICE TUNNEL UNLOCKED!',
      color: '#33ff88',
    });
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleEnterPenthouse(): void {
    eventBus.emit('audio:sfx', { name: 'door' });
    this.host.transitionZone('bituitus_penthouse', 145, 440);
  }

  // =========================================================================
  // BITUITUS MULTI-PHASE BOSS FIGHT & C208 ON-WATER RPG CLIMAX
  // =========================================================================

  private handleStartBituitusBossFight(): void {
    const { state } = this.host;
    state.setFlag('laPitt.activeEncounter', 'bituitus_boss');
    state.snapshotCheckpoint();
    this.spawnBituitusBossFight();
  }

  private spawnBituitusBossFight(): void {
    this.host.clearEnemies();
    this.host.setTurret(null);
    this.bossFightActive = true;
    this.bossPhase = 1;
    this.phase2Triggered = false;

    this.host.spawnEnemy('bituitus_boss', 'bituitus_boss', 895, 440);
    this.host.spawnEnemy('bituitus_guard_n', 'bituitus_guard', 805, 255);
    this.host.spawnEnemy('bituitus_guard_s', 'bituitus_guard', 805, 625);

    this.host.setPhase('combat');
    eventBus.emit('audio:mode', { mode: 'boss_bituitus' });
    this.syncZoneParty('bituitus_penthouse');
    this.host.refreshHUD();
  }

  private findBituitusBoss(): Enemy | undefined {
    return this.host.getEnemies().find((e) => e.spec.type === 'bituitus_boss');
  }

  private triggerBituitusPhase2(): void {
    this.phase2Triggered = true;
    this.bossPhase = 2;

    // Activate Ceiling Laser Turret in northeast penthouse bay
    const turret = new Turret(this.host.scene, 845, 165, true);
    turret.triggered = true;
    this.host.setTurret(turret);

    // Summon 2 ENS Breachers flanking from the west tunnel entrance
    this.host.spawnEnemy('bituitus_p2_breacher_1', 'ens_breacher', 270, 385);
    this.host.spawnEnemy('bituitus_p2_breacher_2', 'ens_breacher', 270, 495);

    this.host.combat.shake(0.012, 260);
    this.host.combat.spawnSparks(845, 165, 0xc84bff, 16, 180);
    eventBus.emit('toast:show', {
      text: 'PHASE 2: SHROUD OVERLOAD — LASER TURRET & BREACHERS!',
      color: '#ff2a4b',
    });
    this.host.refreshHUD();
    this.host.dialogue.enqueue(buildBituitusPhase2Dialogue());
  }

  private handleBituitusBossDefeated(): void {
    const { state, combat } = this.host;
    this.bossFightActive = false;
    state.setFlag('laPitt.activeEncounter', '');
    state.setFlag('laPitt.bituitusDefeated', true);

    // Clear remaining bodyguards & deactivate ceiling laser turret cleanly
    this.host.clearEnemies();
    this.host.setTurret(null);
    combat.clearTransient();

    this.host.setPhase('explore');
    eventBus.emit('audio:mode', { mode: 'apartment' });
    this.syncZoneParty('bituitus_penthouse');
    this.host.rebuildZoneWallsAndProps();
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());

    this.host.dialogue.enqueue(buildBituitusConfessionDialogue(this.callbacks));
  }

  private handleBituitusConfessionLogged(): void {
    const { state } = this.host;
    state.setFlag('laPitt.confessionLogged', true);
    state.addEvidence('ep5_nanodigital_athena');
    state.addEvidence('ep5_notre_dame_plot');
    state.unlockLore('bituitus_fixer');
    state.unlockLore('nanodigital_ens_conspiracy');
    state.unlockLore('notre_dame_threat');
    eventBus.emit('audio:sfx', { name: 'hack' });
    eventBus.emit('toast:show', {
      text: 'CLUES LOGGED: NANODIGITAL, PROJECT: ATHENA & NOTRE DAME!',
      color: '#00f0ff',
    });
    this.host.refreshHUD();
    this.host.saveManager.save(state.serialize());
  }

  private handleStartC208RpgClimax(): void {
    const { cutscene, scene } = this.host;
    const player = this.host.getPlayer();

    // Spawn C208 standing impossibly ON TOP OF THE SEINE WATER outside the panoramic glass!
    // Never spawned as an Enemy — strictly silent poncho figure with RPG.
    if (typeof scene.add?.sprite === 'function' && !this.c208RiverSprite) {
      this.c208RiverSprite = scene.add
        .sprite(1165, 440, 'char_c208_rpg')
        .setRotation(Math.PI)
        .setDepth(34);
      this.transientObjects.push(this.c208RiverSprite);
    }
    if (typeof scene.add?.graphics === 'function' && !this.c208RippleGfx) {
      this.c208RippleGfx = scene.add.graphics().setDepth(24);
      this.transientObjects.push(this.c208RippleGfx);
    }

    const startX = player.x;
    const startY = player.y;

    let done = false;
    const proceed = () => {
      if (done) return;
      done = true;
      this.host.setCameraOverride(1015, 440);
      this.host.dialogue.enqueue(buildC208RiverRpgDialogue(this.callbacks));
    };

    cutscene.start(
      [
        {
          durationSec: 1.35,
          onStart: () => {
            eventBus.emit('audio:mode', { mode: 'c208_hologram' });
            this.host.setRainOverride?.(1.9);
          },
          onUpdate: (dt, _el, progress) => {
            this.riverAnimTime += dt;
            this.renderPanoramicRiverBackdrop();
            this.renderC208WaterRipples();
            const ease = 1 - Math.pow(1 - progress, 3);
            this.host.setCameraOverride(
              Phaser.Math.Linear(startX, 1015, ease),
              Phaser.Math.Linear(startY, 440, ease),
            );
          },
        },
      ],
      proceed,
      proceed,
    );
  }

  private handleFireC208Rpg(): void {
    const { cutscene, combat, scene, state } = this.host;
    state.setFlag('laPitt.waterPlungePlayed', false);
    const rocket =
      typeof scene.add?.sprite === 'function'
        ? scene.add.sprite(1135, 440, 'prop_rpg_rocket').setRotation(Math.PI).setDepth(55)
        : null;
    if (rocket) this.transientObjects.push(rocket);

    let glassBroken = false;

    const finishClimax = () => {
      rocket?.destroy();
      state.setFlag('laPitt.glassShattered', true);
      state.setFlag('laPitt.c208RpgFired', true);
      state.unlockLore('foreignlegion_rayner');
      this.host.clearCameraOverride();
      this.host.setRainOverride?.(null);
      this.host.saveManager.save(state.serialize());
      this.launchRiverbedEpilogue();
    };

    cutscene.start(
      [
        // Beat 1: RPG streaks west across the Seine and slams through Bituitus's panoramic glass
        {
          durationSec: 0.72,
          onStart: () => {
            eventBus.emit('audio:sfx', { name: 'rpg_launch' });
            combat.spawnSparks(1152, 440, 0xffb000, 14, 180);
          },
          onUpdate: (dt, _el, progress) => {
            this.riverAnimTime += dt;
            this.renderPanoramicRiverBackdrop();
            this.renderC208WaterRipples();
            const rx = Phaser.Math.Linear(1135, 930, progress);
            rocket?.setPosition(rx, 440);
            if (!glassBroken && rx <= 1025) {
              glassBroken = true;
              state.setFlag('laPitt.glassShattered', true);
              eventBus.emit('audio:sfx', { name: 'glass_shatter' });
              combat.spawnSparks(1024, 440, 0x7dd3fc, 24, 260);
              this.host.rebuildZoneWallsAndProps();
            }
          },
        },
        // Beat 2: Massive penthouse explosion kills Bituitus & hurls the Renegades into the Seine!
        {
          durationSec: 1.35,
          onStart: () => {
            rocket?.destroy();
            eventBus.emit('audio:sfx', { name: 'explosion_massive' });
            combat.shake(0.025, 650);
            combat.spawnSparks(930, 440, 0xff5a1f, 34, 340);
            combat.spawnSparks(930, 440, 0xfbbf24, 26, 280);
            scene.cameras?.main?.flash?.(550, 255, 160, 70);

            if (typeof scene.add?.circle === 'function') {
              const blast = scene.add.circle(930, 440, 28, 0xff5a1f, 0.82).setDepth(60);
              this.transientObjects.push(blast);
              scene.tweens?.add?.({
                targets: blast,
                scale: 9.5,
                alpha: 0,
                duration: 620,
                onComplete: () => blast.destroy(),
              });
            }

            // Hide defeated Bituitus silhouette immediately on impact
            this.host.getPartyAllies().get('bituitus_npc')?.sprite.setVisible(false);
          },
          onUpdate: (dt, elapsed) => {
            this.riverAnimTime += dt;
            this.renderPanoramicRiverBackdrop();
            this.renderC208WaterRipples();
            if (elapsed > 0.78 && !state.getFlag('laPitt.waterPlungePlayed')) {
              state.setFlag('laPitt.waterPlungePlayed', true);
              eventBus.emit('audio:sfx', { name: 'water_splash' });
              scene.cameras?.main?.fadeOut?.(520, 3, 6, 12);
            }
          },
        },
      ],
      finishClimax,
      finishClimax,
    );
  }

  private launchRiverbedEpilogue(): void {
    if (this.epilogueLaunched) return;
    this.epilogueLaunched = true;

    const { state } = this.host;
    state.setFlag('laPitt.glassShattered', true);
    state.setFlag('laPitt.c208RpgFired', true);
    state.unlockLore('foreignlegion_rayner');
    this.host.saveManager.save(state.serialize());

    eventBus.emit('scene:launch-cinematic', {
      cinematicId: 'ep5_riverbed_rayner',
      nextLevelId: 'act1_la_pitt',
      preserveState: true,
    });
  }

  // =========================================================================
  // PANORAMIC SEINE RIVER & PARIS SKYLINE VISUAL RENDERER
  // =========================================================================

  private createPanoramicRiverRenderer(): void {
    if (typeof this.host.scene.add?.graphics !== 'function') return;
    this.riverGfx = this.host.scene.add.graphics().setDepth(14);
    this.transientObjects.push(this.riverGfx);
    this.renderPanoramicRiverBackdrop();
  }

  private renderPanoramicRiverBackdrop(): void {
    if (!this.riverGfx) return;
    const g = this.riverGfx;
    g.clear();

    // Animated Seine River current shimmer along east exterior (x: 1044..1292, y: 34..846)
    for (let i = 0; i < 16; i++) {
      const y = 60 + i * 48 + Math.sin(this.riverAnimTime * 1.6 + i) * 6;
      const x = 1068 + ((i * 53 + Math.floor(this.riverAnimTime * 22)) % 150);
      const len = 36 + (i % 3) * 18;
      g.lineStyle(1.5, i % 3 === 0 ? 0x38bdf8 : 0x0ea5e9, 0.24);
      g.lineBetween(x, y, Math.min(1284, x + len), y);
    }

    // Glowing distant Paris skyline reflections on the far eastern edge of the Seine
    const skylineX = 1245;
    const towers = [
      { y: 120, h: 72, col: 0x00f0ff },
      { y: 225, h: 96, col: 0xc084fc },
      { y: 365, h: 140, col: 0xfbbf24 }, // Illuminated Eiffel Tower golden reflection
      { y: 545, h: 88, col: 0x38bdf8 },
      { y: 685, h: 104, col: 0xff4fd8 },
    ];
    for (const t of towers) {
      const pulse = 0.22 + 0.1 * Math.sin(this.riverAnimTime * 2.4 + t.y * 0.02);
      g.fillStyle(0x0b1628, 0.85);
      g.fillRect(skylineX, t.y, 44, t.h);
      g.fillStyle(t.col, pulse);
      g.fillRect(skylineX + 4, t.y + 8, 10, t.h - 16);
      // Shimmering vertical water reflection stretching toward penthouse glass
      g.fillStyle(t.col, pulse * 0.45);
      g.fillRect(skylineX - 58, t.y + 12, 54, t.h - 24);
    }

    // Glass shards scattered on the marble floor if RPG shattered the panoramic glass
    if (this.host.state.getFlag('laPitt.glassShattered')) {
      g.fillStyle(0x7dd3fc, 0.45);
      for (let s = 0; s < 18; s++) {
        const sx = 945 + ((s * 29) % 85);
        const sy = 240 + ((s * 61) % 390);
        g.fillTriangle(sx, sy, sx + 8, sy + 3, sx + 2, sy + 9);
      }
    }
  }

  private renderC208WaterRipples(): void {
    if (!this.c208RippleGfx || !this.c208RiverSprite) return;
    const g = this.c208RippleGfx;
    g.clear();
    const cx = this.c208RiverSprite.x;
    const cy = this.c208RiverSprite.y;
    for (let i = 0; i < 3; i++) {
      const r = 16 + ((this.riverAnimTime * 26 + i * 18) % 52);
      const a = Math.max(0.05, 0.65 - r / 68);
      g.lineStyle(1.8, 0x00f0ff, a);
      g.strokeCircle(cx, cy, r);
    }
  }

  // =========================================================================
  // ZONE PARTY & NPC VISUAL SYNC
  // =========================================================================

  private syncZoneParty(zoneId: string): void {
    const { state } = this.host;
    const spawns: PartySpawnConfig[] = [];

    if (zoneId === 'la_pitt_surface') {
      const inCombat = this.host.getPhase() === 'combat';
      const player = this.host.getPlayer();
      const baseX = inCombat ? Math.max(80, player.x - 45) : 225;
      const baseY = inCombat ? player.y : 740;

      spawns.push(
        { id: 'marcus', x: baseX - 24, y: baseY - 46, angle: 0 },
        { id: 'skye', x: baseX - 38, y: baseY + 42, angle: 0 },
        { id: 'houston', x: baseX + 12, y: baseY + 52, angle: 0 },
        // Alley gate rifle guard
        {
          id: 'pitt_gate_guard',
          x: 470,
          y: 685,
          angle: Math.PI,
          customProfile: {
            name: 'Gate Guard',
            accentColor: '#ffb000',
            accentHex: 0xffb000,
            textureKey: 'char_bituitus_guard',
            combatCapable: false,
          },
        },
        // Black Market Arms Dealer (behind stall counter)
        {
          id: 'pitt_arms_dealer',
          x: 755,
          y: 468,
          angle: Math.PI / 2,
          customProfile: {
            name: 'Arms Dealer',
            accentColor: '#33ff88',
            accentHex: 0x33ff88,
            textureKey: 'char_pitt_dealer',
            combatCapable: false,
          },
        },
        // Ripper & Armor Dealer (behind stall counter)
        {
          id: 'pitt_armor_dealer',
          x: 1135,
          y: 468,
          angle: Math.PI / 2,
          customProfile: {
            name: 'Ripper Armorer',
            accentColor: '#c084fc',
            accentHex: 0xc084fc,
            textureKey: 'char_pitt_dealer',
            combatCapable: false,
          },
        },
        // Tourist Lounge Bartender & Dice Croupier
        {
          id: 'pitt_bartender',
          x: 780,
          y: 862,
          angle: Math.PI / 2,
          customProfile: {
            name: 'Bartender',
            accentColor: '#ff4fd8',
            accentHex: 0xff4fd8,
            textureKey: 'char_pitt_dealer',
            combatCapable: false,
          },
        },
        {
          id: 'pitt_croupier',
          x: 1059,
          y: 856,
          angle: Math.PI / 2,
          customProfile: {
            name: 'Dice Croupier',
            accentColor: '#fbbf24',
            accentHex: 0xfbbf24,
            textureKey: 'char_pitt_dealer',
            combatCapable: false,
          },
        },
        // Rich tourists browsing beside luxury AVs & Lounge
        {
          id: 'pitt_tourist_1',
          x: 710,
          y: 315,
          angle: Math.PI / 2,
          customProfile: {
            name: 'VIP Buyer',
            accentColor: '#38bdf8',
            accentHex: 0x38bdf8,
            textureKey: 'char_tourist',
            combatCapable: false,
          },
        },
        {
          id: 'pitt_tourist_2',
          x: 1185,
          y: 315,
          angle: Math.PI / 2,
          customProfile: {
            name: 'Corpo Tourist',
            accentColor: '#38bdf8',
            accentHex: 0x38bdf8,
            textureKey: 'char_tourist',
            combatCapable: false,
          },
        },
        {
          id: 'pitt_tourist_3',
          x: 890,
          y: 965,
          angle: -Math.PI / 2,
          customProfile: {
            name: 'Market Tourist',
            accentColor: '#ff4fd8',
            accentHex: 0xff4fd8,
            textureKey: 'char_tourist',
            combatCapable: false,
          },
        },
      );

      if (
        !inCombat &&
        !state.getFlag('laPitt.supplyAmbushCleared') &&
        !state.getFlag('laPitt.supplyBribed')
      ) {
        spawns.push(
          {
            id: 'supply_npc_1',
            x: 1490,
            y: 560,
            angle: Math.PI,
            customProfile: {
              name: 'ENS Supply',
              accentColor: '#ff2a4b',
              accentHex: 0xff2a4b,
              textureKey: 'char_bituitus_guard',
              combatCapable: false,
            },
          },
          {
            id: 'supply_npc_2',
            x: 1540,
            y: 615,
            angle: Math.PI,
            customProfile: {
              name: 'ENS Supply',
              accentColor: '#ff2a4b',
              accentHex: 0xff2a4b,
              textureKey: 'char_bituitus_guard',
              combatCapable: false,
            },
          },
        );
      }

      if (!inCombat && !state.getFlag('laPitt.raveCleared')) {
        spawns.push({
          id: 'rave_doorman',
          x: 1665,
          y: 1070,
          angle: Math.PI,
          customProfile: {
            name: 'Rave Doorman',
            accentColor: '#d946ef',
            accentHex: 0xd946ef,
            textureKey: 'char_rave_enforcer',
            combatCapable: false,
          },
        });
      }
    } else if (zoneId === 'la_pitt_metro') {
      const inCombat = this.host.getPhase() === 'combat';
      spawns.push(
        { id: 'marcus', x: inCombat ? 1055 : 720, y: inCombat ? 255 : 195, angle: 0 },
        { id: 'skye', x: inCombat ? 1045 : 835, y: inCombat ? 335 : 195, angle: 0 },
        { id: 'houston', x: inCombat ? 1080 : 780, y: inCombat ? 360 : 230, angle: 0 },
        // Louis — Emperor of the Rats
        {
          id: 'npc_louis',
          x: 330,
          y: 290,
          angle: 0,
          customProfile: {
            name: 'Louis (Hobo King)',
            accentColor: '#f59e0b',
            accentHex: 0xf59e0b,
            textureKey: 'char_louis',
            combatCapable: false,
          },
        },
        // Madame the Psychic
        {
          id: 'npc_madame',
          x: 260,
          y: 820,
          angle: 0,
          customProfile: {
            name: 'Madame',
            accentColor: '#c084fc',
            accentHex: 0xc084fc,
            textureKey: 'char_madame',
            combatCapable: false,
          },
        },
        // Makeshift Clinic Medic
        {
          id: 'npc_clinic_medic',
          x: 1215,
          y: 795,
          angle: Math.PI,
          customProfile: {
            name: 'Clinic Medic',
            accentColor: '#2dd4bf',
            accentHex: 0x2dd4bf,
            textureKey: 'char_tourist',
            combatCapable: false,
          },
        },
      );

      if (!inCombat && !state.getFlag('laPitt.metroShakedownCleared')) {
        spawns.push(
          {
            id: 'metro_tax_npc_1',
            x: 1245,
            y: 270,
            angle: Math.PI,
            customProfile: {
              name: 'ENS Collector',
              accentColor: '#ff2a4b',
              accentHex: 0xff2a4b,
              textureKey: 'char_bituitus_guard',
              combatCapable: false,
            },
          },
          {
            id: 'metro_tax_npc_2',
            x: 1315,
            y: 325,
            angle: Math.PI,
            customProfile: {
              name: 'ENS Collector',
              accentColor: '#ff2a4b',
              accentHex: 0xff2a4b,
              textureKey: 'char_bituitus_guard',
              combatCapable: false,
            },
          },
        );
      }
    } else if (zoneId === 'bituitus_penthouse') {
      spawns.push(
        { id: 'marcus', x: 300, y: 365, angle: 0 },
        { id: 'skye', x: 280, y: 440, angle: 0 },
        { id: 'houston', x: 300, y: 515, angle: 0 },
      );

      if (!this.bossFightActive && !state.getFlag('laPitt.c208RpgFired')) {
        const defeated = Boolean(state.getFlag('laPitt.bituitusDefeated'));
        spawns.push({
          id: 'bituitus_npc',
          x: defeated ? 930 : 910,
          y: 440,
          angle: Math.PI,
          ko: defeated,
          customProfile: {
            name: defeated ? 'Bituitus (Defeated)' : 'Bituitus',
            accentColor: '#fbbf24',
            accentHex: 0xfbbf24,
            textureKey: 'char_bituitus',
            combatCapable: false,
          },
        });

        if (!defeated) {
          spawns.push(
            {
              id: 'penthouse_guard_1',
              x: 845,
              y: 300,
              angle: Math.PI,
              customProfile: {
                name: 'Bodyguard',
                accentColor: '#ff2a4b',
                accentHex: 0xff2a4b,
                textureKey: 'char_bituitus_guard',
                combatCapable: false,
              },
            },
            {
              id: 'penthouse_guard_2',
              x: 845,
              y: 580,
              angle: Math.PI,
              customProfile: {
                name: 'Bodyguard',
                accentColor: '#ff2a4b',
                accentHex: 0xff2a4b,
                textureKey: 'char_bituitus_guard',
                combatCapable: false,
              },
            },
          );
        }
      }
    }

    this.host.syncPartyAllies(spawns);
  }

  private cleanupZoneVisuals(): void {
    for (const obj of this.transientObjects) {
      if (obj && typeof obj.destroy === 'function') {
        obj.destroy();
      }
    }
    this.transientObjects = [];
    this.riverGfx = null;
    this.c208RiverSprite = null;
    this.c208RippleGfx = null;
  }
}
