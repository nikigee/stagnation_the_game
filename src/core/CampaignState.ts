import type {
  CampaignSaveData,
  CampaignStateReader,
  CampaignStats,
  FlagValue,
  LevelId,
  PartyMemberId,
  PartyMemberState,
  PartyMemberStatus,
  PlayerStateData,
  WeaponId,
} from './Types';
import { DEFAULT_PARTY_STATES } from '@/data/party';
import { EVIDENCE_BY_ID, EVIDENCE_LIST, LORE_ENTRIES } from '@/data/evidence';
import { eventBus } from './EventBus';

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

const DEFAULT_ZONES: Partial<Record<LevelId, string>> = {
  act1_halo_grotto: 'grotto_bar',
  act1_suites_la_rosiere: 'floor1_street_lobby',
  act1_oxxo: 'oxxo_street_store',
  act1_combat_zone: 'combat_zone_streets',
  act1_la_pitt: 'la_pitt_surface',
  act1_eiffel_tower: 'eiffel_restaurant',
  act1_notre_dame: 'notre_dame_plaza',
  act2_atlantic_crossing: 'vtol_cabin',
  act2_baystate_arrival: 'east_marina_concourse',
  act2_flathead: 'all_foods_factory',
  act2_interview_joytoys: 'medical_center_strip',
  act2_short_circuit: 'short_circuit_bar',
};

const KOSTIKA_ARREST_NOTE =
  'Arrested by EU Police after the Suites La Rosière lobby shootout.';
const KOSTIKA_FOREIGNLEGION_NOTE =
  'Pulled from EU holding by ForeignLegion under "clerical errors" and fitted with a bionic compliance chip as leverage.';

export function resolveDefaultZoneId(levelId: LevelId): string {
  return DEFAULT_ZONES[levelId] ?? 'floor1_street_lobby';
}

export function createInitialSaveData(
  levelId: LevelId = 'act1_halo_grotto',
  zoneId = '',
): CampaignSaveData {
  const defaultLore = LORE_ENTRIES.filter((entry) => entry.unlockedByDefault).map((e) => e.id);
  const party = deepClone(DEFAULT_PARTY_STATES);
  if (
    levelId === 'act1_oxxo' ||
    levelId === 'act1_combat_zone' ||
    levelId === 'act1_la_pitt'
  ) {
    party.kostika = {
      id: 'kostika',
      status: 'absent',
      note: KOSTIKA_ARREST_NOTE,
    };
  } else if (levelId === 'act1_eiffel_tower' || levelId === 'act1_notre_dame') {
    party.kostika = {
      id: 'kostika',
      status: 'absent',
      note: KOSTIKA_FOREIGNLEGION_NOTE,
    };
  } else if (levelId === 'act2_atlantic_crossing') {
    party.kostika = {
      id: 'kostika',
      status: 'absent',
      note: 'Left behind in Paris after the Notre Dame crisis.',
    };
    party.houston = {
      id: 'houston',
      status: 'injured',
      note: 'Bandaged after C208’s katana wound inside Notre Dame—stiff, guarded, and masking a low mood.',
    };
  } else if (
    levelId === 'act2_baystate_arrival' ||
    levelId === 'act2_flathead' ||
    levelId === 'act2_interview_joytoys' ||
    levelId === 'act2_short_circuit'
  ) {
    party.kostika = {
      id: 'kostika',
      status: 'absent',
      note: 'Left behind in Paris after the Notre Dame crisis.',
    };
    party.houston = {
      id: 'houston',
      status: 'active',
      note: 'Still stiff beneath fresh bandages after Notre Dame, scanning Baystate City’s streets with quiet tension.',
    };
  }
  const isLateAct1OrAct2Direct =
    levelId === 'act1_notre_dame' ||
    levelId === 'act2_atlantic_crossing' ||
    levelId === 'act2_baystate_arrival' ||
    levelId === 'act2_flathead' ||
    levelId === 'act2_interview_joytoys' ||
    levelId === 'act2_short_circuit';
  return {
    schemaVersion: 1,
    savedAt: new Date().toISOString(),
    currentLevelId: levelId,
    currentZoneId: zoneId || resolveDefaultZoneId(levelId),
    unlockedLevels: [
      'act1_halo_grotto',
      'act1_suites_la_rosiere',
      'act1_oxxo',
      'act1_combat_zone',
      'act1_la_pitt',
      'act1_eiffel_tower',
      'act1_notre_dame',
      'act2_atlantic_crossing',
      'act2_baystate_arrival',
      'act2_flathead',
      'act2_interview_joytoys',
      'act2_short_circuit',
    ],
    completedLevels: [],
    flags:
      levelId === 'act2_atlantic_crossing'
        ? { 'notreDame.mitchLost': true }
        : levelId === 'act2_baystate_arrival'
          ? { 'notreDame.mitchLost': true, 'ep8.completed': true }
          : levelId === 'act2_short_circuit'
            ? {
                'notreDame.mitchLost': true,
                'ep8.completed': true,
                'ep9.completed': true,
                'act2.lead.dexUnlocked': true,
                'act2.lead.princessUnlocked': true,
                'act2.done.dex_robot': true,
                'act2.done.interview_joytoys': true,
                'act2.dexTextSent': true,
              }
          : levelId === 'act2_flathead' || levelId === 'act2_interview_joytoys'
            ? {
                'notreDame.mitchLost': true,
                'ep8.completed': true,
                'ep9.completed': true,
                'act2.lead.dexUnlocked': true,
                'act2.lead.princessUnlocked': true,
              }
            : {},
    evidence: [],
    lore: defaultLore,
    player: {
      hp: 100,
      maxHp: 100,
      weapon: 'pistol_9mm',
      ammo: {
        pistol_9mm: 12,
        combat_knife: 0,
        ens_shotgun: isLateAct1OrAct2Direct ? 6 : 0,
        smg_tech_assault: isLateAct1OrAct2Direct ? 25 : 0,
        rifle_fn_ral: isLateAct1OrAct2Direct ? 20 : 0,
        rail_carbine_m88: 0,
      },
      unlockedWeapons: isLateAct1OrAct2Direct
        ? ['pistol_9mm', 'combat_knife', 'ens_shotgun', 'smg_tech_assault', 'rifle_fn_ral']
        : ['pistol_9mm', 'combat_knife'],
      stims: isLateAct1OrAct2Direct ? 3 : 2,
      eurocredits: levelId === 'act1_la_pitt' ? 2250 : isLateAct1OrAct2Direct ? 1200 : 250,
    },
    party,
    stats: {
      kills: 0,
      shotsFired: 0,
      restarts: 0,
      playTimeSec: 0,
    },
  };
}

export class CampaignState implements CampaignStateReader {
  private data: CampaignSaveData;
  private checkpoint: CampaignSaveData | null = null;

  constructor(initial?: CampaignSaveData | null) {
    this.data = initial ? deepClone(initial) : createInitialSaveData();
    this.migrateLoadedData();
  }

  private migrateLoadedData(): void {
    if (this.data.player.ammo.smg_tech_assault === undefined) {
      this.data.player.ammo.smg_tech_assault = 0;
    }
    if (this.data.player.ammo.rifle_fn_ral === undefined) {
      this.data.player.ammo.rifle_fn_ral = 0;
    }
    if (this.data.player.ammo.rail_carbine_m88 === undefined) {
      this.data.player.ammo.rail_carbine_m88 = 0;
    }
    for (const id of [
      'act1_halo_grotto',
      'act1_suites_la_rosiere',
      'act1_oxxo',
      'act1_combat_zone',
      'act1_la_pitt',
      'act1_eiffel_tower',
      'act1_notre_dame',
      'act2_atlantic_crossing',
    ] as LevelId[]) {
      if (!this.data.unlockedLevels.includes(id)) {
        this.data.unlockedLevels.push(id);
      }
    }
    for (const entry of LORE_ENTRIES) {
      if (entry.unlockedByDefault && !this.data.lore.includes(entry.id)) {
        this.data.lore.push(entry.id);
      }
    }
  }

  reset(levelId: LevelId = 'act1_halo_grotto', zoneId = ''): void {
    const resolvedZone = zoneId || resolveDefaultZoneId(levelId);
    this.data = createInitialSaveData(levelId, resolvedZone);
    this.checkpoint = null;
    eventBus.emit('state:changed');
  }

  loadFromSave(saveData: CampaignSaveData): void {
    this.data = deepClone(saveData);
    this.migrateLoadedData();
    this.checkpoint = null;
    eventBus.emit('state:changed');
  }

  /**
   * Advances to the next campaign chapter while preserving looted weapons,
   * Eurocredits, Stims, unlocked Lore Codex, flags, and combat stats.
   */
  advanceToChapter(nextLevelId: LevelId, nextZoneId: string): void {
    this.data.currentLevelId = nextLevelId;
    this.data.currentZoneId = nextZoneId;
    if (!this.data.unlockedLevels.includes(nextLevelId)) {
      this.data.unlockedLevels.push(nextLevelId);
    }
    // Restore combat readiness for the fresh chapter while preserving gear & ammo
    this.data.player.hp = this.data.player.maxHp;
    this.data.player.ammo.pistol_9mm = 12;
    if (
      this.data.player.unlockedWeapons.includes('smg_tech_assault') &&
      (this.data.player.ammo.smg_tech_assault ?? 0) < 25
    ) {
      this.data.player.ammo.smg_tech_assault = 25;
    }
    if (
      this.data.player.unlockedWeapons.includes('rifle_fn_ral') &&
      (this.data.player.ammo.rifle_fn_ral ?? 0) < 20
    ) {
      this.data.player.ammo.rifle_fn_ral = 20;
    }
    if (
      this.data.player.unlockedWeapons.includes('rail_carbine_m88') &&
      (this.data.player.ammo.rail_carbine_m88 ?? 0) < 10
    ) {
      this.data.player.ammo.rail_carbine_m88 = 10;
    }
    for (const member of Object.values(this.data.party)) {
      if (member.status === 'ko' || member.status === 'injured') {
        member.status = 'active';
      }
    }
    if (
      nextLevelId === 'act1_oxxo' ||
      nextLevelId === 'act1_combat_zone' ||
      nextLevelId === 'act1_la_pitt'
    ) {
      this.data.party.kostika = {
        id: 'kostika',
        status: 'absent',
        note: KOSTIKA_ARREST_NOTE,
      };
    } else if (nextLevelId === 'act1_eiffel_tower') {
      this.data.party.kostika = {
        id: 'kostika',
        status: 'absent',
        note: KOSTIKA_FOREIGNLEGION_NOTE,
      };
    } else if (nextLevelId === 'act2_atlantic_crossing') {
      this.data.party.kostika = {
        id: 'kostika',
        status: 'absent',
        note: 'Left behind in Paris after the Notre Dame crisis.',
      };
      this.data.party.houston = {
        id: 'houston',
        status: 'injured',
        note: 'Bandaged after C208’s katana wound inside Notre Dame—stiff, guarded, and masking a low mood.',
      };
    } else if (nextLevelId === 'act1_notre_dame') {
      const existingNote = this.data.party.kostika?.note;
      this.data.party.kostika = {
        id: 'kostika',
        status: 'absent',
        note: existingNote && existingNote.includes('ForeignLegion')
          ? existingNote
          : KOSTIKA_FOREIGNLEGION_NOTE,
      };
    }
    this.checkpoint = null;
    eventBus.emit('state:changed');
  }

  serialize(): CampaignSaveData {
    return deepClone({
      ...this.data,
      savedAt: new Date().toISOString(),
    });
  }

  // ---- Level & Zone ----

  getCurrentLevelId(): LevelId {
    return this.data.currentLevelId;
  }

  getCurrentZoneId(): string {
    return this.data.currentZoneId;
  }

  setCurrentLocation(levelId: LevelId, zoneId: string): void {
    this.data.currentLevelId = levelId;
    this.data.currentZoneId = zoneId;
    if (!this.data.unlockedLevels.includes(levelId)) {
      this.data.unlockedLevels.push(levelId);
    }
  }

  markLevelCompleted(levelId: LevelId): void {
    if (!this.data.completedLevels.includes(levelId)) {
      this.data.completedLevels.push(levelId);
    }
    eventBus.emit('state:changed');
  }

  isLevelCompleted(levelId: LevelId): boolean {
    return this.data.completedLevels.includes(levelId);
  }

  // ---- Flags ----

  getFlag<T extends FlagValue = boolean>(key: string, fallback?: T): T | undefined {
    const val = this.data.flags[key];
    return (val === undefined ? fallback : val) as T | undefined;
  }

  setFlag(key: string, value: FlagValue): void {
    this.data.flags[key] = value;
    eventBus.emit('state:changed');
  }

  // ---- Player & Resources ----

  getPlayer(): PlayerStateData {
    return this.data.player;
  }

  getCredits(): number {
    return this.data.player.eurocredits;
  }

  addCredits(amount: number): void {
    this.data.player.eurocredits = Math.max(0, this.data.player.eurocredits + amount);
    eventBus.emit('state:changed');
  }

  spendCredits(amount: number): boolean {
    if (this.data.player.eurocredits < amount) return false;
    this.data.player.eurocredits -= amount;
    eventBus.emit('state:changed');
    return true;
  }

  getStims(): number {
    return this.data.player.stims;
  }

  addStims(amount: number): void {
    this.data.player.stims = Math.max(0, this.data.player.stims + amount);
    eventBus.emit('state:changed');
  }

  unlockWeapon(weaponId: WeaponId, bonusAmmo = 0): void {
    if (!this.data.player.unlockedWeapons.includes(weaponId)) {
      this.data.player.unlockedWeapons.push(weaponId);
    }
    if (bonusAmmo > 0) {
      this.data.player.ammo[weaponId] = (this.data.player.ammo[weaponId] ?? 0) + bonusAmmo;
    }
    eventBus.emit('state:changed');
  }

  hasWeapon(weaponId: WeaponId): boolean {
    return this.data.player.unlockedWeapons.includes(weaponId);
  }

  // ---- Evidence & Lore ----

  hasEvidence(id: string): boolean {
    return this.data.evidence.includes(id);
  }

  addEvidence(id: string): boolean {
    const isNew = !this.data.evidence.includes(id);
    if (isNew) {
      this.data.evidence.push(id);
    }
    const item = EVIDENCE_BY_ID[id];
    if (item?.loreUnlocks) {
      for (const loreId of item.loreUnlocks) {
        this.unlockLore(loreId);
      }
    }
    if (isNew) eventBus.emit('state:changed');
    return isNew;
  }

  getEvidenceIds(levelId?: LevelId): string[] {
    if (!levelId) return [...this.data.evidence];
    return this.data.evidence.filter((id) => EVIDENCE_BY_ID[id]?.levelId === levelId);
  }

  getEvidenceCount(levelId?: LevelId): number {
    return this.getEvidenceIds(levelId).length;
  }

  getTotalEvidenceForLevel(levelId: LevelId): number {
    return EVIDENCE_LIST.filter((e) => e.levelId === levelId).length;
  }

  unlockLore(loreId: string): boolean {
    if (this.data.lore.includes(loreId)) return false;
    this.data.lore.push(loreId);
    eventBus.emit('state:changed');
    return true;
  }

  getUnlockedLoreIds(): string[] {
    return [...this.data.lore];
  }

  // ---- Party ----

  getPartyMember(id: PartyMemberId): PartyMemberState {
    return this.data.party[id];
  }

  getPartySnapshot(): Record<PartyMemberId, PartyMemberState> {
    return deepClone(this.data.party);
  }

  setPartyStatus(id: PartyMemberId, status: PartyMemberStatus, note?: string): void {
    const member = this.data.party[id];
    if (!member) return;
    member.status = status;
    if (note !== undefined) member.note = note;
    eventBus.emit('state:changed');
  }

  // ---- Stats ----

  getStats(): CampaignStats {
    return this.data.stats;
  }

  recordKill(): void {
    this.data.stats.kills++;
  }

  recordShot(): void {
    this.data.stats.shotsFired++;
  }

  recordRestart(): void {
    this.data.stats.restarts++;
  }

  addPlayTime(dtSec: number): void {
    this.data.stats.playTimeSec += dtSec;
  }

  // ---- Encounter Checkpoint ----

  snapshotCheckpoint(): void {
    this.checkpoint = this.serialize();
  }

  restoreCheckpoint(): boolean {
    if (!this.checkpoint) return false;
    const restarts = this.data.stats.restarts + 1;
    const playTime = this.data.stats.playTimeSec;
    this.data = deepClone(this.checkpoint);
    this.data.stats.restarts = restarts;
    this.data.stats.playTimeSec = playTime;
    this.data.player.hp = this.data.player.maxHp;
    this.data.player.ammo.pistol_9mm = 12;
    eventBus.emit('state:changed');
    return true;
  }
}
