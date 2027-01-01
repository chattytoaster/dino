import { describe, it, expect } from 'vitest';

import { GameEngine } from '../src/game/engine.ts';
import { createInitialState } from '../src/game/rules.ts';
import { saveGameState } from '../src/game/storage.ts';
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
}

describe('GameEngine (иммутабельность снапшотов и подписки)', () => {
  it('не мутирует ранее выданный getSnapshot() при последующих шагах tick, jump и setPlayerName', () => {
    const storage = new MockStorage();
    const engine = new GameEngine({ storage });

    engine.start();
    const snapshotAfterStart = engine.getSnapshot();
    const frozenStartScore = snapshotAfterStart.score;
    const frozenStartName = snapshotAfterStart.playerName;
    const frozenStartPlayer = { ...snapshotAfterStart.player };

    engine.jump();
    const snapshotAfterJump = engine.getSnapshot();
    expect(snapshotAfterJump).not.toBe(snapshotAfterStart);
    expect(snapshotAfterStart.player.isJumping).toBe(frozenStartPlayer.isJumping);
    expect(snapshotAfterStart.player.vy).toBe(frozenStartPlayer.vy);
    expect(snapshotAfterJump.player.isJumping).toBe(true);

    engine.setPlayerName('Рекс');
    const snapshotAfterRename = engine.getSnapshot();
    expect(snapshotAfterRename).not.toBe(snapshotAfterJump);
    expect(snapshotAfterStart.playerName).toBe(frozenStartName);
    expect(snapshotAfterRename.playerName).toBe('Рекс');

    engine.tick(1 / 60);
    const snapshotAfterTick = engine.getSnapshot();
    expect(snapshotAfterTick).not.toBe(snapshotAfterRename);
    expect(snapshotAfterStart.score).toBe(frozenStartScore);
    expect(snapshotAfterRename.score).toBe(0);
    expect(snapshotAfterTick.score).toBeGreaterThan(0);

    engine.destroy();
  });

  it('сохраняет ссылки на неизменённые массивы (activeItems, collectibles) между кадрами для React.memo', () => {
    const storage = new MockStorage();
    const initial: GameState = {
      ...createInitialState(100, 'Дино'),
      status: 'running',
      activeItems: [{ id: 's-1', type: 'shield', name: 'Защитный щит', icon: '🛡️' }],
    };
    saveGameState(initial, storage);

    const engine = new GameEngine({ storage });
    const snap1 = engine.getSnapshot();

    engine.tick(1 / 60);
    const snap2 = engine.getSnapshot();

    expect(snap2).not.toBe(snap1);
    expect(snap2.activeItems).toBe(snap1.activeItems);
    expect(snap2.collectibles).toBe(snap1.collectibles);
    expect(snap2.playerName).toBe(snap1.playerName);

    engine.destroy();
  });

  it('синхронно уведомляет подписчиков при setPlayerName, setSelectedDinoId, removeItem и clearItems', () => {
    const storage = new MockStorage();
    const initial: GameState = {
      ...createInitialState(100, 'Дино'),
      status: 'running',
      activeItems: [
        { id: 's-1', type: 'shield', name: 'Защитный щит', icon: '🛡️' },
        { id: 's-2', type: 'shield', name: 'Защитный щит', icon: '🛡️' },
      ],
    };
    saveGameState(initial, storage);

    const engine = new GameEngine({ storage });
    let notifyCount = 0;
    engine.subscribe(() => {
      notifyCount += 1;
    });

    const snapBefore = engine.getSnapshot();

    engine.setPlayerName('Новое имя');
    expect(notifyCount).toBe(1);
    expect(snapBefore.playerName).toBe('Дино');
    expect(engine.getSnapshot().playerName).toBe('Новое имя');

    engine.setSelectedDinoId('txn:38613');
    expect(notifyCount).toBe(2);
    expect(engine.getSnapshot().selectedDinoId).toBe('txn:38613');

    engine.removeItem('s-1');
    expect(notifyCount).toBe(3);
    expect(snapBefore.activeItems).toHaveLength(2);
    expect(engine.getSnapshot().activeItems).toHaveLength(1);
    expect(engine.getSnapshot().activeItems[0].id).toBe('s-2');

    engine.clearItems();
    expect(notifyCount).toBe(4);
    expect(snapBefore.activeItems).toHaveLength(2);
    expect(engine.getSnapshot().activeItems).toHaveLength(0);

    engine.destroy();
  });

  it('tick() обновляет рекорд и обрабатывает столкновения с препятствиями (со щитом и без)', () => {
    const storage = new MockStorage();
    const stateWithShield: GameState = {
      ...createInitialState(0, 'Дино'),
      status: 'running',
      obstacles: [{ id: 'obs-1', x: 90, width: 26, height: 44, type: 'single' }],
      activeItems: [{ id: 's-1', type: 'shield', name: 'Защитный щит', icon: '🛡️' }],
    };
    saveGameState(stateWithShield, storage);

    const engine = new GameEngine({ storage });
    engine.tick(1 / 60);
    expect(engine.getSnapshot().status).toBe('running');
    expect(engine.getSnapshot().activeItems).toHaveLength(0);

    for (let i = 0; i < 120; i++) {
      engine.tick(1 / 60);
    }
    expect(engine.getSnapshot().record).toBeGreaterThan(0);

    const lethalState: GameState = {
      ...engine.getSnapshot(),
      obstacles: [{ id: 'obs-lethal', x: 90, width: 26, height: 44, type: 'single' }],
      activeItems: [],
    };
    saveGameState(lethalState, storage);
    const engine2 = new GameEngine({ storage });
    engine2.tick(1 / 60);
    expect(engine2.getSnapshot().status).toBe('gameover');

    engine.destroy();
    engine2.destroy();
  });
});
