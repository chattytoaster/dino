export type GameStatus = 'ready' | 'running' | 'gameover';

export type ThemeMode = 'light' | 'dark';

export interface PlayerSettings {
  theme: ThemeMode;
}

export interface PlayerState {
  y: number;
  vy: number;
  isJumping: boolean;
}

export type ObstacleType = 'single' | 'tall' | 'double';

export interface Obstacle {
  id: string;
  x: number;
  width: number;
  height: number;
  type: ObstacleType;
}

export type ItemType = 'shield';

export interface Collectible {
  id: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  type: ItemType;
  name: string;
  icon: string;
}

export interface ActiveItem {
  id: string;
  type: ItemType;
  name: string;
  icon: string;
  timeLeft?: number;
}

export interface GameState {
  status: GameStatus;
  score: number;
  record: number;
  speed: number;
  playerName: string;
  selectedDinoId: string | null;
  player: PlayerState;
  obstacles: Obstacle[];
  collectibles: Collectible[];
  activeItems: ActiveItem[];
  spawnTimer: number;
  nextSpawnInterval: number;
  recordAtStart: number;
  hasFiredRecordConfettiThisRun: boolean;
  savedAt: number;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CollisionResult extends GameState {
  shieldSaved: boolean;
}

export interface ItemDefinition {
  type: ItemType;
  name: string;
  icon: string;
  description: string;
}

export interface GameEngineOptions {
  onRender?: (state: GameState) => void;
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  autoStartLoop?: boolean;
}
