import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { loadGameState, saveGameState, clearGameState } from '../src/game/storage.ts';
import { createInitialState } from '../src/game/rules.ts';
import type { GameState } from '../src/game/types.ts';

class MockStorage {
  private store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  clear(): void {
    this.store.clear();
  }
}

describe('Сохранение и валидация через Zod (storage and recovery)', () => {
  it('возвращает исходное начальное состояние, если хранилище пустое', () => {
    const storage = new MockStorage();
    const state = loadGameState(storage);

    assert.equal(state.status, 'ready');
    assert.equal(state.score, 0);
    assert.equal(Array.isArray(state.activeItems), true);
  });

  it('корректно сохраняет и восстанавливает валидное состояние со всеми таймерами и флагами', () => {
    const storage = new MockStorage();
    const originalState: GameState = {
      ...createInitialState(250, 'Рекс-Бегун'),
      status: 'running',
      score: 120,
      spawnTimer: 1.2,
      nextSpawnInterval: 1.5,
      recordAtStart: 250,
      hasFiredRecordConfettiThisRun: true,
      activeItems: [{ id: 'bonus-1', type: 'shield', name: 'Защитный щит', icon: '🛡️' }],
    };

    saveGameState(originalState, storage);
    const loadedState = loadGameState(storage);

    assert.equal(loadedState.status, 'running');
    assert.equal(loadedState.score, 120);
    assert.equal(loadedState.record, 250);
    assert.equal(loadedState.playerName, 'Рекс-Бегун');
    assert.equal(loadedState.spawnTimer, 1.2);
    assert.equal(loadedState.nextSpawnInterval, 1.5);
    assert.equal(loadedState.recordAtStart, 250);
    assert.equal(loadedState.hasFiredRecordConfettiThisRun, true);
    assert.equal(loadedState.activeItems.length, 1);
    assert.equal(loadedState.activeItems[0].name, 'Защитный щит');
  });

  it('при повреждении JSON восстанавливает состояние заново без ошибок', () => {
    const storage = new MockStorage();
    storage.setItem('dino-game-state', '{{corrupted_json:::123');

    const state = loadGameState(storage);

    assert.equal(state.status, 'ready');
    assert.equal(state.score, 0);
    assert.equal(storage.getItem('dino-game-state'), null);
  });

  it('при порче типов данных (невалидная Zod-схема) восстанавливает состояние без ошибок', () => {
    const storage = new MockStorage();
    const corruptedPayload = {
      status: 'invalid_status_unknown',
      score: 'not_a_number',
      record: -999,
      player: { y: 'broken', vy: null },
    };
    storage.setItem('dino-game-state', JSON.stringify(corruptedPayload));

    const state = loadGameState(storage);

    assert.equal(state.status, 'ready');
    assert.equal(state.score, 0);
    assert.equal(storage.getItem('dino-game-state'), null);
  });

  it('пустой объект без обязательных полей не проходит валидацию и сбрасывается', () => {
    const storage = new MockStorage();
    storage.setItem('dino-game-state', JSON.stringify({}));

    const state = loadGameState(storage);

    assert.equal(state.status, 'ready');
    assert.equal(state.score, 0);
    assert.equal(storage.getItem('dino-game-state'), null);
  });

  it('пустое имя игрока (удалённое пользователем) корректно сохраняется и загружается', () => {
    const storage = new MockStorage();
    const stateWithEmptyName: GameState = {
      ...createInitialState(100, ''),
      playerName: '',
    };
    saveGameState(stateWithEmptyName, storage);

    const loaded = loadGameState(storage);
    assert.equal(loaded.playerName, '');
    assert.equal(loaded.record, 100);
  });

  it('счёт больше 99999 (например 100000) успешно сохраняется и восстанавливается', () => {
    const storage = new MockStorage();
    const highState: GameState = {
      ...createInitialState(250000),
      score: 150000,
      record: 250000,
    };
    saveGameState(highState, storage);

    const loaded = loadGameState(storage);
    assert.equal(loaded.score, 150000);
    assert.equal(loaded.record, 250000);
  });

  it('абсурдная скорость (1000000000) отклоняется схемой', () => {
    const storage = new MockStorage();
    const absurdPayload = {
      ...createInitialState(100),
      speed: 1000000000,
    };
    storage.setItem('dino-game-state', JSON.stringify(absurdPayload));

    const state = loadGameState(storage);
    assert.equal(state.speed, 320); // сброшено к начальному BASE_SPEED
  });

  it('устаревший timestamp savedAt (1000000000) отклоняется схемой', () => {
    const storage = new MockStorage();
    const oldTimestampPayload = {
      ...createInitialState(100),
      savedAt: 1000000000, // 1970 год
    };
    storage.setItem('dino-game-state', JSON.stringify(oldTimestampPayload));

    const state = loadGameState(storage);
    assert.equal(state.score, 0); // сброшено к начальному
  });

  it('clearGameState корректно удаляет запись из хранилища', () => {
    const storage = new MockStorage();
    storage.setItem('dino-game-state', JSON.stringify(createInitialState(100)));
    clearGameState(storage);
    assert.equal(storage.getItem('dino-game-state'), null);
  });

  it('отклоняет несогласованное состояние игрока (y = 0, vy = 0, но isJumping = true)', () => {
    const storage = new MockStorage();
    const inconsistentPlayerPayload: GameState = {
      ...createInitialState(100),
      status: 'running',
      player: { y: 0, vy: 0, isJumping: true },
    };
    storage.setItem('dino-game-state', JSON.stringify(inconsistentPlayerPayload));

    const state = loadGameState(storage);
    assert.equal(state.status, 'ready');
    assert.equal(state.player.isJumping, false);
    assert.equal(storage.getItem('dino-game-state'), null);
  });

  it('отклоняет игрока в воздухе (y > 0) с isJumping = false', () => {
    const storage = new MockStorage();
    const midAirNotJumping: GameState = {
      ...createInitialState(100),
      status: 'running',
      player: { y: 45, vy: 120, isJumping: false },
    };
    storage.setItem('dino-game-state', JSON.stringify(midAirNotJumping));

    const state = loadGameState(storage);
    assert.equal(state.status, 'ready');
    assert.equal(storage.getItem('dino-game-state'), null);
  });

  it('отклоняет состояние, где текущий счёт превышает рекорд или recordAtStart > record', () => {
    const storage = new MockStorage();
    const scoreExceedsRecord: GameState = {
      ...createInitialState(50),
      status: 'running',
      score: 120,
      record: 50,
    };
    storage.setItem('dino-game-state', JSON.stringify(scoreExceedsRecord));
    assert.equal(loadGameState(storage).status, 'ready');

    const badStartRecord: GameState = {
      ...createInitialState(50),
      status: 'running',
      record: 100,
      recordAtStart: 200,
    };
    storage.setItem('dino-game-state', JSON.stringify(badStartRecord));
    assert.equal(loadGameState(storage).record, 0);
  });

  it('отклоняет состояние с spawnTimer >= nextSpawnInterval или сущностями в статусе ready', () => {
    const storage = new MockStorage();
    const badTimer: GameState = {
      ...createInitialState(50),
      status: 'running',
      spawnTimer: 2.0,
      nextSpawnInterval: 1.5,
    };
    storage.setItem('dino-game-state', JSON.stringify(badTimer));
    assert.equal(loadGameState(storage).status, 'ready');

    const readyWithObstacles: GameState = {
      ...createInitialState(50),
      status: 'ready',
      obstacles: [{ id: 'obs-1', x: 300, width: 26, height: 44, type: 'single' }],
    };
    storage.setItem('dino-game-state', JSON.stringify(readyWithObstacles));
    assert.equal(loadGameState(storage).obstacles.length, 0);
  });

  it('отклоняет состояние с дублирующимися id в активных предметах', () => {
    const storage = new MockStorage();
    const duplicateItems: GameState = {
      ...createInitialState(50),
      status: 'running',
      activeItems: [
        { id: 'dup-1', type: 'shield', name: 'Защитный щит', icon: '🛡️' },
        { id: 'dup-1', type: 'shield', name: 'Защитный щит', icon: '🛡️' },
      ],
    };
    storage.setItem('dino-game-state', JSON.stringify(duplicateItems));

    const state = loadGameState(storage);
    assert.equal(state.status, 'ready');
    assert.equal(state.activeItems.length, 0);
  });

  it('отклоняет gameover при наличии щита и салют при нулевом стартовом рекорде', () => {
    const storage = new MockStorage();
    const gameoverWithShield: GameState = {
      ...createInitialState(50),
      status: 'gameover',
      score: 40,
      activeItems: [{ id: 's-1', type: 'shield', name: 'Защитный щит', icon: '🛡️' }],
    };
    storage.setItem('dino-game-state', JSON.stringify(gameoverWithShield));
    assert.equal(loadGameState(storage).status, 'ready');

    const invalidConfetti: GameState = {
      ...createInitialState(0),
      status: 'running',
      score: 10,
      record: 10,
      recordAtStart: 0,
      hasFiredRecordConfettiThisRun: true,
    };
    storage.setItem('dino-game-state', JSON.stringify(invalidConfetti));
    assert.equal(loadGameState(storage).hasFiredRecordConfettiThisRun, false);
  });
});
