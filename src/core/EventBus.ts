import type {
  DialogueNode,
  HUDSnapshot,
  LevelId,
  ModalId,
  MusicMode,
  SfxName,
  UserSettings,
  VictorySummaryData,
} from './Types';

export interface CinematicHudPayload {
  visible: boolean;
  kicker?: string;
  title?: string;
  subtitle?: string;
  telemetry?: string;
  canSkip?: boolean;
  skipLabel?: string;
}

export interface GameEvents {
  'app:boot-ready': void;
  'scene:launch-level': { levelId: LevelId; fromSave?: boolean; carryOver?: boolean };
  'scene:launch-cinematic': {
    cinematicId:
      | 'ch1_intro'
      | 'ep3_mitch_discovery'
      | 'ep4_state_of_emergency'
      | 'ep5_riverbed_rayner'
      | 'ep7_act1_finale';
    nextLevelId?: LevelId;
    preserveState?: boolean;
    victoryData?: VictorySummaryData;
  };
  'scene:continue-next-level': { nextLevelId: LevelId };
  'scene:return-menu': void;
  'scene:restart-encounter': void;
  'scene:keep-exploring': void;
  'scene:call-codec': void;
  'cinematic:hud': CinematicHudPayload;
  'cinematic:skip': void;
  'hud:update': HUDSnapshot;
  'hud:visible': { visible: boolean };
  'dialogue:show': { node: DialogueNode };
  'dialogue:hide': void;
  'dialogue:advance': void;
  'dialogue:choose': { index: number };
  'modal:open': { id: ModalId; data?: VictorySummaryData };
  'modal:close': { id?: ModalId };
  'modal:toggle': { id: ModalId };
  'map:open': { debugPreview?: boolean; returnMusicMode?: MusicMode };
  'map:close': void;
  'map:closed': { selectedPinId?: string | null };
  'map:travel': {
    pinId: string;
    pinType: 'main_mission' | 'side_gig' | 'bunker';
    districtId: string;
    targetLevelId?: LevelId;
  };
  'cutscene:active': { active: boolean };
  'audio:mode': { mode: MusicMode };
  'audio:rain': { level: number };
  'audio:sfx': { name: SfxName };
  'settings:changed': UserSettings;
  'toast:show': { text: string; color?: string };
  'state:changed': void;
}

type EventHandler<T> = (payload: T) => void;

export class TypedEventBus<Events extends object> {
  private listeners = new Map<keyof Events, Set<EventHandler<unknown>>>();

  on<K extends keyof Events>(event: K, handler: EventHandler<Events[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as EventHandler<unknown>);
    return () => this.off(event, handler);
  }

  off<K extends keyof Events>(event: K, handler: EventHandler<Events[K]>): void {
    const set = this.listeners.get(event);
    if (set) {
      set.delete(handler as EventHandler<unknown>);
    }
  }

  emit<K extends keyof Events>(
    event: K,
    ...args: Events[K] extends void ? [] : [Events[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    const payload = args[0];
    for (const handler of Array.from(set)) {
      handler(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const eventBus = new TypedEventBus<GameEvents>();
