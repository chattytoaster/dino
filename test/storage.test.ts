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
});
