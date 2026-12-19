import {
  BASE_SPEED,
  COLLECTIBLE_SIZE,
  FIXED_DT,
  ITEM_DEFINITIONS,
  SCENE_WIDTH,
  SHIELD_SPAWN_CHANCE,
} from './constants.ts';
import {
  applyJump,
  calculateSpeed,
  checkCollision,
  createInitialState,
  getPlayerBox,
  handleCollectiblePickup,
  handleObstacleCollision,
  moveEntities,
  removeActiveItem,
  updateActiveItems,
  updatePhysics,
  updateRecord,
  updateScore,
} from './rules.ts';
import { loadGameState, saveGameState } from './storage.ts';
import { fireRecordConfetti } from './confetti.ts';
import type {
  Box,
  Collectible,
  GameEngineOptions,
  GameState,
  Obstacle,
  ObstacleType,
} from './types.ts';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export class GameEngine {
  private state: GameState;
  private onRender?: (state: GameState) => void;
  private storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  private listeners: Set<() => void> = new Set();

  private lastTimestamp = 0;
  private animId: number | null = null;
  private accumulator = 0;
  private saveTimer = 0;

  constructor(options: GameEngineOptions = {}) {
    this.onRender = options.onRender;
    this.storage = options.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    this.state = loadGameState(this.storage);

    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
    this.handleWindowFocus = this.handleWindowFocus.bind(this);

    if (options.autoStartLoop !== false) {
      this.attach();
    }
  }

  public attach(): void {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('focus', this.handleWindowFocus);
      window.addEventListener('focus', this.handleWindowFocus);
    }
    if (this.state.status === 'running' && this.animId === null) {
      this.resumeLoop();
    }
  }

  public detach(): void {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('focus', this.handleWindowFocus);
    }
    this.stopLoop();
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): GameState => {
    return this.state;
  };

  private notify(): void {
    if (this.onRender) {
      this.onRender(this.state);
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  private handleVisibilityChange(): void {
    if (typeof document !== 'undefined' && !document.hidden) {
      this.lastTimestamp = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this.accumulator = 0;
    }
  }

  private handleWindowFocus(): void {
    this.lastTimestamp = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.accumulator = 0;
  }

  public start(): void {
    const prevRecord = this.state.record;
    const currentName = this.state.playerName;
    const selectedDinoId = this.state.selectedDinoId;

    this.state = {
      ...createInitialState(prevRecord, currentName, selectedDinoId),
      status: 'running',
    };
    this.saveTimer = 0;
    this.accumulator = 0;

    this.save();
    this.resumeLoop();
    this.notify();
  }

  public jump(): void {
    if (this.state.status !== 'running') {
      this.start();
      return;
    }
    const nextPlayer = applyJump(this.state.player);
    if (nextPlayer === this.state.player) {
      return;
    }
    this.state = {
      ...this.state,
      player: nextPlayer,
    };
    this.notify();
  }

  public setPlayerName(name: string): void {
    const nextName = (name || '').slice(0, 30);
    if (nextName === this.state.playerName) {
      return;
    }
    this.state = {
      ...this.state,
      playerName: nextName,
    };
    this.save();
    this.notify();
  }

  public setSelectedDinoId(dinoId: string | null): void {
    const nextId = typeof dinoId === 'string' && dinoId.trim().length > 0 ? dinoId.trim().slice(0, 64) : null;
    if (nextId === this.state.selectedDinoId) {
      return;
    }
    this.state = {
      ...this.state,
      selectedDinoId: nextId,
    };
    this.save();
    this.notify();
  }

  public removeItem(id: string): void {
    const nextItems = removeActiveItem(this.state.activeItems, id);
    if (nextItems.length === this.state.activeItems.length) {
      return;
    }
    this.state = {
      ...this.state,
      activeItems: nextItems,
    };
    this.save();
    this.notify();
  }

  public clearItems(): void {
    if (this.state.activeItems.length === 0) {
      return;
    }
    this.state = {
      ...this.state,
      activeItems: [],
    };
    this.save();
    this.notify();
  }

  public resumeLoop(): void {
    this.stopLoop();
    this.lastTimestamp = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.accumulator = 0;
    if (typeof requestAnimationFrame !== 'undefined') {
      this.animId = requestAnimationFrame((now) => this.gameLoop(now));
    }
  }

  public stopLoop(): void {
    if (this.animId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  private calculateSpawnInterval(speed: number): number {
    const speedFactor = BASE_SPEED / Math.max(BASE_SPEED, speed);
    return Math.max(1.1, 1.4 * speedFactor + Math.random() * 0.9);
  }

  private createSpawnedEntities(): { obstacle: Obstacle; collectible: Collectible | null } {
    const rand = Math.random();
    let obsType: ObstacleType = 'single';
    let width = 26;
    let height = 44;

    if (rand > 0.65) {
      obsType = 'tall';
      height = 62;
    } else if (rand > 0.4) {
      obsType = 'double';
      width = 48;
      height = 44;
    }

    const obstacle: Obstacle = {
      id: generateId(),
      x: SCENE_WIDTH + 20,
      width,
      height,
      type: obsType,
    };

    let collectible: Collectible | null = null;
    if (Math.random() < SHIELD_SPAWN_CHANCE) {
      const def = ITEM_DEFINITIONS.shield;
      const collectibleY = Math.random() < 0.5 ? 20 : 90;
      collectible = {
        id: generateId(),
        x: SCENE_WIDTH + 140,
        y: collectibleY,
        width: COLLECTIBLE_SIZE,
        height: COLLECTIBLE_SIZE,
        type: 'shield',
        name: def.name,
        icon: def.icon,
      };
    }

    return { obstacle, collectible };
  }

  public tick(dt: number): void {
    const nextScore = updateScore(this.state.score, this.state.speed, dt);
    const currentScoreInt = Math.floor(nextScore);

    let nextState: GameState = updateRecord(
      {
        ...this.state,
        player: updatePhysics(this.state.player, dt),
        score: nextScore,
      },
      currentScoreInt,
      fireRecordConfetti,
    );

    const nextSpeed = calculateSpeed(nextState.score);
    let nextSpawnTimer = nextState.spawnTimer + dt;
    let nextSpawnInterval = nextState.nextSpawnInterval;
    let nextObstacles = nextState.obstacles;
    let nextCollectibles = nextState.collectibles;

    if (nextSpawnTimer >= nextSpawnInterval) {
      const { obstacle, collectible } = this.createSpawnedEntities();
      nextObstacles = [...nextObstacles, obstacle];
      if (collectible) {
        nextCollectibles = [...nextCollectibles, collectible];
      }
      nextSpawnTimer = 0;
      nextSpawnInterval = this.calculateSpawnInterval(nextSpeed);
    }

    nextObstacles = moveEntities(nextObstacles, nextSpeed, dt);
    nextCollectibles = moveEntities(nextCollectibles, nextSpeed, dt);
    const nextActiveItems = updateActiveItems(nextState.activeItems, dt);

    nextState = {
      ...nextState,
      speed: nextSpeed,
      spawnTimer: nextSpawnTimer,
      nextSpawnInterval,
      obstacles: nextObstacles,
      collectibles: nextCollectibles,
      activeItems: nextActiveItems,
    };

    const playerBox = getPlayerBox(nextState.player);

    let pickedAny = false;
    const remainingCollectibles: Collectible[] = [];
    for (const item of nextState.collectibles) {
      const itemBox: Box = {
        x: item.x,
        y: item.y,
        width: item.width ?? COLLECTIBLE_SIZE,
        height: item.height ?? COLLECTIBLE_SIZE,
      };
      if (checkCollision(playerBox, itemBox)) {
        nextState = handleCollectiblePickup(nextState, item);
        pickedAny = true;
      } else {
        remainingCollectibles.push(item);
      }
    }
    if (pickedAny) {
      nextState = {
        ...nextState,
        collectibles: remainingCollectibles,
      };
    }

    let gameOverTriggered = false;
    let shieldAbsorbed = false;
    const remainingObstacles: Obstacle[] = [];
    for (const obstacle of nextState.obstacles) {
      const obstacleBox: Box = {
        x: obstacle.x,
        y: 0,
        width: obstacle.width,
        height: obstacle.height,
      };

      if (!gameOverTriggered && checkCollision(playerBox, obstacleBox)) {
        const result = handleObstacleCollision(nextState);
        const { shieldSaved, ...stateWithoutFlag } = result;
        nextState = stateWithoutFlag;
        if (result.status === 'gameover') {
          gameOverTriggered = true;
        } else if (shieldSaved) {
          shieldAbsorbed = true;
          continue;
        }
      }
      remainingObstacles.push(obstacle);
    }
    if (shieldAbsorbed) {
      nextState = {
        ...nextState,
        obstacles: remainingObstacles,
      };
    }

    this.state = nextState;

    if (gameOverTriggered) {
      this.save();
      this.stopLoop();
      return;
    }

    this.saveTimer += dt;
    if (this.saveTimer >= 1.0) {
      this.save();
      this.saveTimer = 0;
    }
  }

  private gameLoop(now: number): void {
    if (this.state.status !== 'running') {
      return;
    }

    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;

    this.accumulator += Math.min(Math.max(rawDt, 0), 0.25);

    while (this.accumulator >= FIXED_DT) {
      this.tick(FIXED_DT);
      this.accumulator -= FIXED_DT;
      if (this.state.status !== 'running') {
        break;
      }
    }

    this.notify();

    if (this.state.status === 'running') {
      if (typeof requestAnimationFrame !== 'undefined') {
        this.animId = requestAnimationFrame((nextNow) => this.gameLoop(nextNow));
      }
    }
  }

  public save(): void {
    saveGameState(this.state, this.storage);
  }

  public destroy(): void {
    this.detach();
    this.listeners.clear();
  }
}
