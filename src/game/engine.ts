import {
  BASE_SPEED,
  COLLECTIBLE_SIZE,
  FIXED_DT,
  ITEM_DEFINITIONS,
  SCENE_WIDTH,
  SHIELD_SPAWN_CHANCE,
} from './constants.ts';
import {
  addActiveItem,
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
  ActiveItem,
  Box,
  Collectible,
  GameEngineOptions,
  GameState,
  Obstacle,
  ObstacleType,
} from './types.ts';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export class GameEngine {
  public state: GameState;
  private onRender?: (state: GameState) => void;
  private storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  private listeners: Set<() => void> = new Set();

  private lastTimestamp = 0;
  private animId: number | null = null;
  private renderAnimId: number | null = null;
  private accumulator = 0;
  private saveTimer = 0;

  constructor(options: GameEngineOptions = {}) {
    this.onRender = options.onRender;
    this.storage = options.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    this.state = loadGameState(this.storage);

    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
    this.handleWindowFocus = this.handleWindowFocus.bind(this);

    this.attach();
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
    this.state = {
      ...this.state,
      player: { ...this.state.player },
      obstacles: [...this.state.obstacles],
      collectibles: [...this.state.collectibles],
      activeItems: [...this.state.activeItems],
    };
    if (this.onRender) {
      this.onRender(this.state);
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  public requestRender(): void {
    if (this.state.status === 'running') {
      return;
    }
    if (this.renderAnimId !== null) {
      return;
    }
    if (typeof requestAnimationFrame !== 'undefined') {
      this.renderAnimId = requestAnimationFrame(() => {
        this.renderAnimId = null;
        this.notify();
      });
    } else {
      this.notify();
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

    this.state = createInitialState(prevRecord, currentName);
    this.state.status = 'running';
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
    this.state.player = applyJump(this.state.player);
    this.notify();
  }

  public setPlayerName(name: string): void {
    this.state.playerName = (name || '').slice(0, 30);
    this.save();
    this.requestRender();
  }

  public addItem(type: 'shield' = 'shield'): void {
    const def = ITEM_DEFINITIONS[type] || ITEM_DEFINITIONS.shield;
    const newItem: ActiveItem = {
      id: generateId(),
      type: def.type,
      name: def.name,
      icon: def.icon,
    };
    this.state.activeItems = addActiveItem(this.state.activeItems, newItem);
    this.save();
    this.requestRender();
  }

  public removeItem(id: string): void {
    this.state.activeItems = removeActiveItem(this.state.activeItems, id);
    this.save();
    this.requestRender();
  }

  public clearItems(): void {
    this.state.activeItems = [];
    this.save();
    this.requestRender();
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

  private calculateSpawnInterval(): number {
    const speedFactor = BASE_SPEED / Math.max(BASE_SPEED, this.state.speed);
    return Math.max(1.1, 1.4 * speedFactor + Math.random() * 0.9);
  }

  private spawnEntities(): void {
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
    this.state.obstacles.push(obstacle);

    if (Math.random() < SHIELD_SPAWN_CHANCE) {
      const def = ITEM_DEFINITIONS.shield;
      const collectibleY = Math.random() < 0.5 ? 20 : 90;
      this.state.collectibles.push({
        id: generateId(),
        x: SCENE_WIDTH + 140,
        y: collectibleY,
        width: COLLECTIBLE_SIZE,
        height: COLLECTIBLE_SIZE,
        type: 'shield',
        name: def.name,
        icon: def.icon,
      });
    }
  }

  public tick(dt: number): void {
    this.state.player = updatePhysics(this.state.player, dt);
    this.state.score = updateScore(this.state.score, this.state.speed, dt);
    const currentScoreInt = Math.floor(this.state.score);

    this.state = updateRecord(this.state, currentScoreInt, fireRecordConfetti);

    this.state.speed = calculateSpeed(this.state.score);

    this.state.spawnTimer += dt;
    if (this.state.spawnTimer >= this.state.nextSpawnInterval) {
      this.spawnEntities();
      this.state.spawnTimer = 0;
      this.state.nextSpawnInterval = this.calculateSpawnInterval();
    }

    this.state.obstacles = moveEntities(this.state.obstacles, this.state.speed, dt);
    this.state.collectibles = moveEntities(this.state.collectibles, this.state.speed, dt);
    this.state.activeItems = updateActiveItems(this.state.activeItems, dt);

    const playerBox = getPlayerBox(this.state.player);

    const remainingCollectibles: Collectible[] = [];
    for (const item of this.state.collectibles) {
      const itemBox: Box = {
        x: item.x,
        y: item.y,
        width: item.width ?? COLLECTIBLE_SIZE,
        height: item.height ?? COLLECTIBLE_SIZE,
      };
      if (checkCollision(playerBox, itemBox)) {
        this.state = handleCollectiblePickup(this.state, item);
      } else {
        remainingCollectibles.push(item);
      }
    }
    this.state.collectibles = remainingCollectibles;

    let gameOverTriggered = false;
    const remainingObstacles: Obstacle[] = [];
    for (const obstacle of this.state.obstacles) {
      const obstacleBox: Box = {
        x: obstacle.x,
        y: 0,
        width: obstacle.width,
        height: obstacle.height,
      };

      if (!gameOverTriggered && checkCollision(playerBox, obstacleBox)) {
        const result = handleObstacleCollision(this.state);
        this.state = result;
        if (result.status === 'gameover') {
          gameOverTriggered = true;
        } else if (result.shieldSaved) {
          continue;
        }
      }
      remainingObstacles.push(obstacle);
    }
    this.state.obstacles = remainingObstacles;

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
    if (this.renderAnimId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.renderAnimId);
      this.renderAnimId = null;
    }
    this.listeners.clear();
  }
}
