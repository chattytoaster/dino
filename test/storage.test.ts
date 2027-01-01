import { describe, it, expect } from 'vitest';

import {
  loadGameState,
  saveGameState,
  clearGameState,
  loadSettings,
  saveSettings,
} from '../src/game/storage.ts';
import { createInitialState } from '../src/game/rules.ts';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from '../src/game/constants.ts';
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

    expect(state.status).toBe('ready');
    expect(state.score).toBe(0);
    expect(state.selectedDinoId).toBeNull();
    expect(Array.isArray(state.activeItems)).toBe(true);
  });

  it('корректно сохраняет и восстанавливает валидное состояние со всеми таймерами, флагами и selectedDinoId', () => {
    const storage = new MockStorage();
    const originalState: GameState = {
      ...createInitialState(250, 'Рекс-Бегун', 'txn:38613'),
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

    expect(loadedState.status).toBe('running');
    expect(loadedState.score).toBe(120);
    expect(loadedState.record).toBe(250);
    expect(loadedState.playerName).toBe('Рекс-Бегун');
    expect(loadedState.selectedDinoId).toBe('txn:38613');
    expect(loadedState.spawnTimer).toBe(1.2);
    expect(loadedState.nextSpawnInterval).toBe(1.5);
    expect(loadedState.recordAtStart).toBe(250);
    expect(loadedState.hasFiredRecordConfettiThisRun).toBe(true);
    expect(loadedState.activeItems).toHaveLength(1);
    expect(loadedState.activeItems[0].name).toBe('Защитный щит');
  });

  it('сохраняет обратную совместимость с сохранениями без поля selectedDinoId', () => {
    const storage = new MockStorage();
    const legacyPayload = { ...createInitialState(150, 'Старый Дино') } as Record<string, unknown>;
    delete legacyPayload.selectedDinoId;
    storage.setItem('dino-game-state', JSON.stringify(legacyPayload));

    const loaded = loadGameState(storage);
    expect(loaded.record).toBe(150);
    expect(loaded.playerName).toBe('Старый Дино');
    expect(loaded.selectedDinoId).toBeNull();
  });

  it('при повреждении JSON восстанавливает состояние заново без ошибок', () => {
    const storage = new MockStorage();
    storage.setItem('dino-game-state', '{{corrupted_json:::123');

    const state = loadGameState(storage);

    expect(state.status).toBe('ready');
    expect(state.score).toBe(0);
    expect(storage.getItem('dino-game-state')).toBeNull();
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

    expect(state.status).toBe('ready');
    expect(state.score).toBe(0);
    expect(storage.getItem('dino-game-state')).toBeNull();
  });

  it('пустой объект без обязательных полей не проходит валидацию и сбрасывается', () => {
    const storage = new MockStorage();
    storage.setItem('dino-game-state', JSON.stringify({}));

    const state = loadGameState(storage);

    expect(state.status).toBe('ready');
    expect(state.score).toBe(0);
    expect(storage.getItem('dino-game-state')).toBeNull();
  });

  it('пустое имя игрока (удалённое пользователем) корректно сохраняется и загружается', () => {
    const storage = new MockStorage();
    const stateWithEmptyName: GameState = {
      ...createInitialState(100, ''),
      playerName: '',
    };
    saveGameState(stateWithEmptyName, storage);

    const loaded = loadGameState(storage);
    expect(loaded.playerName).toBe('');
    expect(loaded.record).toBe(100);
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
    expect(loaded.score).toBe(150000);
    expect(loaded.record).toBe(250000);
  });

  it('абсурдная скорость (1000000000) отклоняется схемой', () => {
    const storage = new MockStorage();
    const absurdPayload = {
      ...createInitialState(100),
      speed: 1000000000,
    };
    storage.setItem('dino-game-state', JSON.stringify(absurdPayload));

    const state = loadGameState(storage);
    expect(state.speed).toBe(320);
  });

  it('устаревший timestamp savedAt (1000000000) отклоняется схемой', () => {
    const storage = new MockStorage();
    const oldTimestampPayload = {
      ...createInitialState(100),
      savedAt: 1000000000,
    };
    storage.setItem('dino-game-state', JSON.stringify(oldTimestampPayload));

    const state = loadGameState(storage);
    expect(state.score).toBe(0);
  });

  it('clearGameState корректно удаляет запись из хранилища', () => {
    const storage = new MockStorage();
    storage.setItem('dino-game-state', JSON.stringify(createInitialState(100)));
    clearGameState(storage);
    expect(storage.getItem('dino-game-state')).toBeNull();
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
    expect(state.status).toBe('ready');
    expect(state.player.isJumping).toBe(false);
    expect(storage.getItem('dino-game-state')).toBeNull();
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
    expect(state.status).toBe('ready');
    expect(storage.getItem('dino-game-state')).toBeNull();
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
    expect(loadGameState(storage).status).toBe('ready');

    const badStartRecord: GameState = {
      ...createInitialState(50),
      status: 'running',
      record: 100,
      recordAtStart: 200,
    };
    storage.setItem('dino-game-state', JSON.stringify(badStartRecord));
    expect(loadGameState(storage).record).toBe(0);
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
    expect(loadGameState(storage).status).toBe('ready');

    const readyWithObstacles: GameState = {
      ...createInitialState(50),
      status: 'ready',
      obstacles: [{ id: 'obs-1', x: 300, width: 26, height: 44, type: 'single' }],
    };
    storage.setItem('dino-game-state', JSON.stringify(readyWithObstacles));
    expect(loadGameState(storage).obstacles).toHaveLength(0);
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
    expect(state.status).toBe('ready');
    expect(state.activeItems).toHaveLength(0);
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
    expect(loadGameState(storage).status).toBe('ready');

    const invalidConfetti: GameState = {
      ...createInitialState(0),
      status: 'running',
      score: 10,
      record: 10,
      recordAtStart: 0,
      hasFiredRecordConfettiThisRun: true,
    };
    storage.setItem('dino-game-state', JSON.stringify(invalidConfetti));
    expect(loadGameState(storage).hasFiredRecordConfettiThisRun).toBe(false);
  });

  it('корректно сохраняет и восстанавливает настройки игрока и сбрасывает битые настройки', () => {
    const storage = new MockStorage();
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);

    saveSettings({ theme: 'dark' }, storage);
    expect(loadSettings(storage)).toEqual({ theme: 'dark' });

    storage.setItem(SETTINGS_STORAGE_KEY, '{broken_json');
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
    expect(storage.getItem(SETTINGS_STORAGE_KEY)).toBeNull();

    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ theme: 'neon' }));
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
  });
});
