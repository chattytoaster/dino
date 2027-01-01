import {
  BASE_SPEED,
  GRAVITY,
  JUMP_SPEED,
  MAX_SPEED,
  SPEED_GROWTH,
  PLAYER_X,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
  COLLECTIBLE_SIZE,
  MAX_ACTIVE_ITEMS,
} from './constants.ts';
import type {
  ActiveItem,
  Box,
  Collectible,
  CollisionResult,
  GameState,
  PlayerState,
} from './types.ts';

export function createInitialState(
  record = 0,
  playerName = 'Дино',
  selectedDinoId: string | null = null,
): GameState {
  const safeRecord = Math.max(0, Math.floor(record) || 0);
  return {
    status: 'ready',
    score: 0,
    record: safeRecord,
    speed: BASE_SPEED,
    playerName: typeof playerName === 'string' ? playerName.slice(0, 30) : 'Дино',
    selectedDinoId:
      typeof selectedDinoId === 'string' && selectedDinoId.trim().length > 0
        ? selectedDinoId.trim().slice(0, 64)
        : null,
    player: {
      y: 0,
      vy: 0,
      isJumping: false,
    },
    obstacles: [],
    collectibles: [],
    activeItems: [],
    spawnTimer: 0,
    nextSpawnInterval: 1.8,
    recordAtStart: safeRecord,
    hasFiredRecordConfettiThisRun: false,
    savedAt: Date.now(),
  };
}

export function applyJump(player: PlayerState): PlayerState {
  if (player.isJumping || player.y > 0) {
    return player;
  }
  return {
    ...player,
    isJumping: true,
    vy: JUMP_SPEED,
  };
}

export function updatePhysics(player: PlayerState, dt: number): PlayerState {
  if (!player.isJumping && player.y === 0) {
    return player;
  }

  const newVy = player.vy - GRAVITY * dt;
  const newY = player.y + player.vy * dt;

  if (newY <= 0) {
    return {
      y: 0,
      vy: 0,
      isJumping: false,
    };
  }

  return {
    y: newY,
    vy: newVy,
    isJumping: true,
  };
}

export function checkCollision(playerBox: Box, entityBox: Box): boolean {
  const padX = 8;
  const padY = 6;

  const aLeft = playerBox.x + padX;
  const aRight = playerBox.x + playerBox.width - padX;
  const aBottom = playerBox.y + padY;
  const aTop = playerBox.y + playerBox.height - padY;

  const bLeft = entityBox.x + padX;
  const bRight = entityBox.x + entityBox.width - padX;
  const bBottom = entityBox.y;
  const bTop = entityBox.y + entityBox.height;

  return aLeft < bRight && aRight > bLeft && aBottom < bTop && aTop > bBottom;
}

export function updateScore(currentScore: number, speed: number, dt: number): number {
  const points = (speed / 10) * dt;
  return currentScore + points;
}

export function updateRecord(
  state: GameState,
  currentScoreInt: number,
  onRecordBreak?: () => void,
): GameState {
  if (currentScoreInt <= state.record) {
    return state;
  }

  let hasFired = state.hasFiredRecordConfettiThisRun;
  if (!hasFired && state.recordAtStart > 0 && currentScoreInt > state.recordAtStart) {
    if (typeof onRecordBreak === 'function') {
      onRecordBreak();
    }
    hasFired = true;
  }

  return {
    ...state,
    record: currentScoreInt,
    hasFiredRecordConfettiThisRun: hasFired,
  };
}

export function calculateSpeed(score: number): number {
  return Math.min(MAX_SPEED, BASE_SPEED + score * (SPEED_GROWTH / 10));
}

export function handleObstacleCollision(state: GameState): CollisionResult {
  const shield = state.activeItems.find((item) => item.type === 'shield');

  if (shield) {
    return {
      ...state,
      activeItems: removeActiveItem(state.activeItems, shield.id),
      shieldSaved: true,
    };
  }

  const finalScore = Math.floor(state.score);
  return {
    ...state,
    status: 'gameover',
    score: finalScore,
    record: Math.max(state.record, finalScore),
    shieldSaved: false,
  };
}

export function addActiveItem(items: ActiveItem[], item: ActiveItem): ActiveItem[] {
  if (items.length >= MAX_ACTIVE_ITEMS) {
    return items;
  }
  return [...items, item];
}

export function removeActiveItem(items: ActiveItem[], itemId: string): ActiveItem[] {
  return items.filter((item) => item.id !== itemId);
}

export function handleCollectiblePickup(state: GameState, collectible: Collectible): GameState {
  if (collectible.type !== 'shield' || state.activeItems.length >= MAX_ACTIVE_ITEMS) {
    return state;
  }

  const alreadyExists = state.activeItems.some((existing) => existing.id === collectible.id);
  const safeId = alreadyExists ? `${collectible.id}-${state.activeItems.length + 1}` : collectible.id;

  const item: ActiveItem = {
    id: safeId,
    type: 'shield',
    name: collectible.name,
    icon: collectible.icon,
  };

  return {
    ...state,
    activeItems: addActiveItem(state.activeItems, item),
  };
}

export function updateActiveItems(items: ActiveItem[], dt: number): ActiveItem[] {
  if (items.length === 0) {
    return items;
  }
  const hasExpiring = items.some((item) => typeof item.timeLeft === 'number');
  if (!hasExpiring) {
    return items;
  }

  const result: ActiveItem[] = [];
  for (const item of items) {
    if (typeof item.timeLeft === 'number') {
      const nextTime = item.timeLeft - dt;
      if (nextTime > 0) {
        result.push({ ...item, timeLeft: nextTime });
      }
    } else {
      result.push(item);
    }
  }
  return result;
}

export function moveEntities<T extends { x: number; width?: number }>(
  entities: T[],
  speed: number,
  dt: number,
): T[] {
  if (entities.length === 0) {
    return entities;
  }
  return entities
    .map((entity) => ({
      ...entity,
      x: entity.x - speed * dt,
    }))
    .filter((entity) => {
      const width = entity.width ?? COLLECTIBLE_SIZE;
      return entity.x + width > -50;
    });
}

export function getPlayerBox(player: PlayerState): Box {
  return {
    x: PLAYER_X,
    y: player.y,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
  };
}
