export type ActNumber = 1 | 2 | 3;

export type LevelId =
  | 'act1_halo_grotto'
  | 'act1_suites_la_rosiere'
  | 'act1_oxxo'
  | 'act1_combat_zone'
  | 'act1_la_pitt'
  | 'act1_eiffel_tower'
  | 'act1_notre_dame'
  | 'act2_atlantic_crossing'
  | 'act2_baystate_arrival'
  | 'act2_flathead'
  | 'act2_interview_joytoys'
  | 'act2_short_circuit'
  | 'act2_kuroshita_heist'
  | 'act2_little_china'
  | 'act2_nanodigital_hq'
  | 'act3_north_manhattan'
  | 'act3_grand_central'
  | 'act3_statue_of_liberty';

export type ChapterStatus = 'playable' | 'coming_soon';

export interface ChapterMeta {
  id: LevelId;
  act: ActNumber;
  actTitle: string;
  chapterNumber: number;
  episodeBadge?: string;
  title: string;
  location: string;
  timestamp: string;
  status: ChapterStatus;
  summary: string;
  tags: string[];
}

export type WeaponId =
  | 'pistol_9mm'
  | 'combat_knife'
  | 'ens_shotgun'
  | 'smg_tech_assault'
  | 'rifle_fn_ral'
  | 'rail_carbine_m88';

export type SfxName =
  | 'codec'
  | 'pistol'
  | 'shotgun'
  | 'smg'
  | 'rifle'
  | 'knife'
  | 'laser'
  | 'laser_lock'
  | 'psy_charge'
  | 'psy_blast'
  | 'virus_surge'
  | 'alarm'
  | 'wind'
  | 'phone_ring'
  | 'impact'
  | 'hurt_heavy'
  | 'pickup'
  | 'hack'
  | 'door'
  | 'stim'
  | 'dash'
  | 'ui_click'
  | 'reload'
  | 'ricochet'
  | 'convoy_rumble'
  | 'psycho_laugh'
  | 'cash_transfer'
  | 'scream_echo'
  | 'mri_hum'
  | 'trauma_beacon'
  | 'av_thrusters'
  | 'cqc_disarm'
  | 'cyber_upload'
  | 'distant_gunfire'
  | 'news_alert'
  | 'rpg_launch'
  | 'explosion_massive'
  | 'glass_shatter'
  | 'water_splash'
  | 'rave_bass'
  | 'boss_phase'
  | 'av_landing'
  | 'elevator_ding'
  | 'lighter_flick'
  | 'holo_beep'
  | 'railgun'
  | 'plasma_teleport'
  | 'katana_slash'
  | 'codec_static'
  | 'jet_flyby'
  | 'console_hack'
  | 'map_hover'
  | 'map_zoom';

export type MusicMode =
  | 'menu'
  | 'cinematic'
  | 'grotto_ambient'
  | 'explore'
  | 'apartment'
  | 'combat'
  | 'victory'
  | 'mitch_confession'
  | 'combat_zone_ambient'
  | 'c208_hologram'
  | 'la_pitt_market'
  | 'la_pitt_metro'
  | 'rave_club'
  | 'boss_bituitus'
  | 'eiffel_lounge'
  | 'conspiracy_debrief'
  | 'notre_dame_siege'
  | 'boss_vercingetorix'
  | 'c208_pursuit'
  | 'baystate_map'
  | 'vtol_crossing'
  | 'baystate_streets'
  | 'all_foods_factory'
  | 'dex_penthouse'
  | 'short_circuit_bar';

export interface WeaponSpec {
  id: WeaponId;
  slot: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  shortName: string;
  kind: 'ranged' | 'melee';
  damage: number;
  fireRateSec: number;
  reloadSec: number;
  magSize: number;
  pellets: number;
  spreadRad: number;
  projectileSpeed: number;
  projectileLifeSec: number;
  projectileColor: number;
  range: number;
  knockback: number;
  shake: number;
  sfx: SfxName;
  description: string;
}

export type EnemyType =
  | 'ens_rifle'
  | 'ens_breacher'
  | 'ens_psymage'
  | 'elise_hostile'
  | 'laser_turret'
  | 'cyber_psycho'
  | 'ens_recruit'
  | 'nomad_nvg'
  | 'nomad_scrapper'
  | 'nomad_tech'
  | 'pitt_rave_enforcer'
  | 'pitt_supply_guard'
  | 'bituitus_guard'
  | 'bituitus_boss'
  | 'ens_zealot'
  | 'ens_heavy'
  | 'vercingetorix_boss'
  | 'c208_hunter'
  | 'maelstrom_gunner'
  | 'maelstrom_psycho'
  | 'maelstrom_royce';

export type EnemyAIRole =
  | 'rifleman'
  | 'flanker'
  | 'heavy'
  | 'kiter'
  | 'boss'
  | 'hunter'
  | 'static';

export interface EnemySpec {
  type: EnemyType;
  aiRole: EnemyAIRole;
  name: string;
  textureKey: string;
  maxHp: number;
  speed: number;
  radius: number;
  preferredRange: number;
  visionRange: number;
  fireCooldownSec: number;
  telegraphSec: number;
  damage: number;
  projectileSpeed: number;
  projectileColor: number;
  projectileRadius: number;
  pellets: number;
  spreadRad: number;
  accentColor: string;
  accentHex: number;
  dropPickup?: 'ens_shotgun' | 'stim';
}

export type PartyMemberId = 'pliskin' | 'marcus' | 'houston' | 'skye' | 'kostika';

export type PartyMemberStatus = 'active' | 'injured' | 'ko' | 'absent';

export type PortraitId =
  | 'mitch'
  | 'pliskin'
  | 'rich'
  | 'damian'
  | 'bartender'
  | 'sav'
  | 'marcus'
  | 'houston'
  | 'skye'
  | 'kostika'
  | 'elise'
  | 'ens'
  | 'system'
  | 'zhan_ping'
  | 'cyber_psycho'
  | 'eu_soldier'
  | 'mayor_delanoe'
  | 'news_anchor'
  | 'nomad_guard'
  | 'jade_parker'
  | 'trauma_team'
  | 'android_clerk'
  | 'hammerhead'
  | 'c208_poncho'
  | 'louis'
  | 'madame'
  | 'bituitus'
  | 'rayner'
  | 'enora'
  | 'enora_smoking'
  | 'black_market_dealer'
  | 'pitt_guard'
  | 'c208'
  | 'vercingetorix'
  | 'hades_anon'
  | 'pilot_radio'
  | 'dex'
  | 'street_vendor'
  | 'street_runner'
  | 'maelstrom_gang'
  | 'maelstrom_royce'
  | 'joytoy_1'
  | 'joytoy_2'
  | 'joytoy_3'
  | 'princess_soldier'
  | 'livewire'
  | 'netrunner_vex'
  | 'netrunner_kestrel'
  | 'netrunner_null';

export interface PartyMemberProfile {
  id: PartyMemberId;
  name: string;
  callsign: string;
  role: string;
  faction: string;
  accentColor: string;
  accentHex: number;
  textureKey: string;
  koTextureKey?: string;
  portrait: PortraitId;
  bio: string;
  combatCapable: boolean;
}

export interface PartyMemberState {
  id: PartyMemberId;
  status: PartyMemberStatus;
  note: string;
}

export interface EvidenceItem {
  id: string;
  levelId: LevelId;
  order: number;
  title: string;
  shortTitle: string;
  detail: string;
  loreUnlocks?: string[];
}

export interface LoreEntry {
  id: string;
  category: 'faction' | 'tech' | 'person' | 'location';
  title: string;
  summary: string;
  unlockedByDefault?: boolean;
}

export type DialogueMode = 'codec' | 'npc' | 'alert' | 'narration';

export type FlagValue = boolean | string | number;

export interface CampaignStateReader {
  getFlag<T extends FlagValue = boolean>(key: string, fallback?: T): T | undefined;
  hasEvidence(id: string): boolean;
  getEvidenceCount(levelId?: LevelId): number;
  getCredits(): number;
  getStims(): number;
  hasWeapon(weaponId: WeaponId): boolean;
  getPartyMember(id: PartyMemberId): PartyMemberState;
}

export interface DialogueChoice {
  label: string;
  badge?: string;
  condition?: (state: CampaignStateReader) => boolean;
  disabledReason?: (state: CampaignStateReader) => string | null;
  onSelect?: () => void;
  next?: DialogueNode[];
}

export interface DialogueNode {
  speaker: string;
  portrait: PortraitId;
  mode: DialogueMode;
  freq?: string;
  sfx?: SfxName;
  text: string;
  choices?: DialogueChoice[];
  onEnter?: () => void;
  onDone?: () => void;
}

export type WallKind = 'wall' | 'glass' | 'door' | 'cover' | 'railing' | 'counter';

export interface WallDef {
  id?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: WallKind;
  /** If set, this door opens (becomes non-blocking & hidden) when flag is truthy */
  doorFlag?: string;
  /** Defaults to true; railings & glass can selectively allow bullets/sight */
  blocksBullets?: boolean;
  blocksSight?: boolean;
  color?: number;
  strokeColor?: number;
}

export interface FloorRegionDef {
  x: number;
  y: number;
  w: number;
  h: number;
  textureKey: string;
  tint?: number;
  alpha?: number;
  area?: 'outdoor' | 'indoor';
}

export interface LightDef {
  x: number;
  y: number;
  radius: number;
  color: number;
  alpha: number;
  pulseSpeed?: number;
  pulseAmount?: number;
  flicker?: boolean;
  shape?: 'radial' | 'rect';
  w?: number;
  h?: number;
}

export interface PropDef {
  id?: string;
  x: number;
  y: number;
  textureKey: string;
  rotation?: number;
  scale?: number;
  depth?: number;
  label?: string;
  labelColor?: string;
  /** Only display prop if flag is truthy */
  showWhenFlag?: string;
  /** Hide prop if flag is truthy */
  hideWhenFlag?: string;
}

export interface TextSignDef {
  x: number;
  y: number;
  text: string;
  color: string;
  fontSize?: number;
  rotation?: number;
}

export interface ZoneSpawnPoint {
  x: number;
  y: number;
  angle?: number;
}

export interface CrowdLaneDef {
  id?: string;
  /** 'x' = left/right sidewalk stream, 'y' = north/south stream */
  axis: 'x' | 'y';
  /** Start/end coordinates along the travel axis */
  start: number;
  end: number;
  /** Perpendicular band min/max coordinate */
  bandMin: number;
  bandMax: number;
  /** Speed range in px/sec */
  minSpeed?: number;
  maxSpeed?: number;
  /** Optional relative weight for density distribution (default 1) */
  weight?: number;
}

export interface CrowdClusterDef {
  id?: string;
  x: number;
  y: number;
  radius: number;
  /** Base max agents at density=1.0 */
  maxAgents: number;
}

export interface CrowdConfig {
  /** Normalized crowd density scalar (0.0 = empty, 1.0 = packed) */
  density: number;
  /** Optional safety cap across all lanes + clusters */
  maxCount?: number;
  /** Fraction of agents carrying dark monochrome umbrellas in rainy zones (0..1) */
  umbrellaRatio?: number;
  /** Subtle neon rim highlight hex color for readability on dark asphalt */
  rimColor?: number;
  /** Optional alternate rim color tint for variety */
  secondaryRimColor?: number;
  lanes: CrowdLaneDef[];
  clusters?: CrowdClusterDef[];
}

export interface TrafficLaneDef {
  id?: string;
  axis: 'x' | 'y';
  /** Start/end coordinates along the travel axis */
  start: number;
  end: number;
  /** Center coordinate perpendicular to travel axis */
  pos: number;
  /** Travel direction along the axis (+1 or -1) */
  dir: 1 | -1;
  minSpeed?: number;
  maxSpeed?: number;
}

export interface TrafficCrosswalkDef {
  x: number;
  y: number;
  width: number;
  height: number;
  axis: 'horizontal' | 'vertical';
}

export interface TrafficConfig {
  /** Normalized traffic density scalar (0.0 = empty, 1.0 = rush hour) */
  density: number;
  /** Optional safety cap across all lanes */
  maxCount?: number;
  lanes: TrafficLaneDef[];
  crosswalks?: TrafficCrosswalkDef[];
}

export interface ZoneDefinition {
  id: string;
  name: string;
  hudLabel: string;
  width: number;
  height: number;
  rainIntensity: number;
  rainAudioLevel: number;
  musicMode: MusicMode;
  defaultSpawn: ZoneSpawnPoint;
  floors: FloorRegionDef[];
  walls: WallDef[];
  lights: LightDef[];
  props: PropDef[];
  signs: TextSignDef[];
  exteriorRects?: Array<{ x: number; y: number; w: number; h: number }>;
  crowd?: CrowdConfig;
  traffic?: TrafficConfig;
}

export interface LevelDefinition {
  id: LevelId;
  title: string;
  subtitle: string;
  timestamp: string;
  defaultZoneId: string;
  zones: Record<string, ZoneDefinition>;
}

export interface InteractableRuntime {
  id: string;
  x: number;
  y: number;
  radius: number;
  label: string;
  badge?: string;
  throughGlass?: boolean;
  allowInCombat?: boolean;
  highlightColor?: number;
  action: () => void;
}

export type LevelPhase =
  | 'explore'
  | 'cutscene'
  | 'combat'
  | 'postcombat'
  | 'dead'
  | 'victory';

export type ModalId = 'dossier' | 'pause' | 'death' | 'victory';

export interface PlayerStateData {
  hp: number;
  maxHp: number;
  weapon: WeaponId;
  ammo: Record<WeaponId, number>;
  unlockedWeapons: WeaponId[];
  stims: number;
  eurocredits: number;
}

export interface CampaignStats {
  kills: number;
  shotsFired: number;
  restarts: number;
  playTimeSec: number;
}

export interface CampaignSaveData {
  schemaVersion: 1;
  savedAt: string;
  currentLevelId: LevelId;
  currentZoneId: string;
  unlockedLevels: LevelId[];
  completedLevels: LevelId[];
  flags: Record<string, FlagValue>;
  evidence: string[];
  lore: string[];
  player: PlayerStateData;
  party: Record<PartyMemberId, PartyMemberState>;
  stats: CampaignStats;
}

export interface UserSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  crtEnabled: boolean;
  screenShake: boolean;
  showMinimap: boolean;
}

export interface BossBarSnapshot {
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2;
}

export interface HUDSnapshot {
  hp: number;
  maxHp: number;
  weaponId: WeaponId;
  weaponLabel: string;
  ammoLabel: string;
  reloading: boolean;
  dashReadyRatio: number;
  stims: number;
  stimCooldownSec?: number;
  eurocredits: number;
  zoneLabel: string;
  evidenceFound: number;
  evidenceTotal: number;
  objective: string;
  phase: LevelPhase;
  codecHint?: boolean;
  bossBar?: BossBarSnapshot | null;
}

export interface VictorySummaryData {
  levelId: LevelId;
  title: string;
  nextLeadTitle: string;
  debriefParagraph: string;
  highlights: Array<{ label: string; value: string }>;
  evidenceFound: number;
  evidenceTotal: number;
  kills: number;
  shotsFired: number;
  restarts: number;
  eurocredits: number;
  nextLevelId?: LevelId;
  nextLevelLabel?: string;
  openBaystateMap?: boolean;
}
