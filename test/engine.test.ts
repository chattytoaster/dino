import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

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
    assert.notEqual(snapshotAfterJump, snapshotAfterStart);
    assert.equal(snapshotAfterStart.player.isJumping, frozenStartPlayer.isJumping);
    assert.equal(snapshotAfterStart.player.vy, frozenStartPlayer.vy);
    assert.equal(snapshotAfterJump.player.isJumping, true);

    engine.setPlayerName('Рекс');
    const snapshotAfterRename = engine.getSnapshot();
    assert.notEqual(snapshotAfterRename, snapshotAfterJump);
    assert.equal(snapshotAfterStart.playerName, frozenStartName);
    assert.equal(snapshotAfterRename.playerName, 'Рекс');

    engine.tick(1 / 60);
    const snapshotAfterTick = engine.getSnapshot();
    assert.notEqual(snapshotAfterTick, snapshotAfterRename);
    assert.equal(snapshotAfterStart.score, frozenStartScore);
    assert.equal(snapshotAfterRename.score, 0);
    assert.ok(snapshotAfterTick.score > 0);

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

    assert.notEqual(snap2, snap1);
    assert.equal(snap2.activeItems, snap1.activeItems);
    assert.equal(snap2.collectibles, snap1.collectibles);
    assert.equal(snap2.playerName, snap1.playerName);

    engine.destroy();
  });

  it('синхронно уведомляет подписчиков при setPlayerName, removeItem и clearItems без мутации прошлых снимков', () => {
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
    assert.equal(notifyCount, 1);
    assert.equal(snapBefore.playerName, 'Дино');
    assert.equal(engine.getSnapshot().playerName, 'Новое имя');

    engine.removeItem('s-1');
    assert.equal(notifyCount, 2);
    assert.equal(snapBefore.activeItems.length, 2);
    assert.equal(engine.getSnapshot().activeItems.length, 1);
    assert.equal(engine.getSnapshot().activeItems[0].id, 's-2');

    engine.clearItems();
    assert.equal(notifyCount, 3);
    assert.equal(snapBefore.activeItems.length, 2);
    assert.equal(engine.getSnapshot().activeItems.length, 0);

    engine.destroy();
  });
});
