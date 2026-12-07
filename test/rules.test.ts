import { describe, it, expect } from 'vitest';

import {
  applyJump,
  updatePhysics,
  checkCollision,
  handleObstacleCollision,
  handleCollectiblePickup,
  updateScore,
  calculateSpeed,
  addActiveItem,
  removeActiveItem,
  createInitialState,
  moveEntities,
  updateRecord,
  updateActiveItems,
  getPlayerBox,
} from '../src/game/rules.ts';
import { BASE_SPEED, JUMP_SPEED, MAX_SPEED, MAX_ACTIVE_ITEMS } from '../src/game/constants.ts';
import type { ActiveItem, Collectible, GameState } from '../src/game/types.ts';

describe('Правила игры (game rules)', () => {
  describe('Правило 1: Физика прыжка и ограничения в воздухе', () => {
    it('игрок на земле начинает прыжок с заданной начальной скоростью', () => {
      const groundPlayer = { y: 0, vy: 0, isJumping: false };
      const jumpingPlayer = applyJump(groundPlayer);

      expect(jumpingPlayer.isJumping).toBe(true);
      expect(jumpingPlayer.vy).toBe(JUMP_SPEED);
      expect(jumpingPlayer.y).toBe(0);
    });

    it('игрок уже в воздухе не может прыгнуть повторно', () => {
      const midAirPlayer = { y: 40, vy: 200, isJumping: true };
      const result = applyJump(midAirPlayer);

      expect(result.vy).toBe(200);
      expect(result.y).toBe(40);
    });

    it('гравитация тянет игрока вниз и при приземлении сбрасывает скорость', () => {
      const player = { y: 20, vy: -100, isJumping: true };
      const dt = 0.5;
      const landedPlayer = updatePhysics(player, dt);

      expect(landedPlayer.y).toBe(0);
      expect(landedPlayer.vy).toBe(0);
      expect(landedPlayer.isJumping).toBe(false);
    });
  });

  describe('Правило 2: Определение столкновений (hitbox collision)', () => {
    it('фиксирует столкновение, когда хитбоксы игрока и препятствия пересекаются', () => {
      const playerBox = { x: 80, y: 0, width: 48, height: 50 };
      const obstacleBox = { x: 90, y: 0, width: 26, height: 44 };

      expect(checkCollision(playerBox, obstacleBox)).toBe(true);
    });

    it('не фиксирует столкновение, если препятствие далеко впереди', () => {
      const playerBox = { x: 80, y: 0, width: 48, height: 50 };
      const farObstacleBox = { x: 500, y: 0, width: 26, height: 44 };

      expect(checkCollision(playerBox, farObstacleBox)).toBe(false);
    });

    it('не фиксирует столкновение, если игрок перепрыгнул препятствие', () => {
      const jumpingPlayerBox = { x: 80, y: 80, width: 48, height: 50 };
      const lowObstacleBox = { x: 85, y: 0, width: 26, height: 40 };

      expect(checkCollision(jumpingPlayerBox, lowObstacleBox)).toBe(false);
    });
  });

  describe('Правило 3: Столкновение с препятствием и спасение щитом', () => {
    it('столкновение без щита приводит к завершению игры (gameover)', () => {
      const state: GameState = {
        ...createInitialState(100),
        status: 'running',
        score: 150,
        record: 100,
        activeItems: [],
      };

      const result = handleObstacleCollision(state);

      expect(result.status).toBe('gameover');
      expect(result.shieldSaved).toBe(false);
      expect(result.record).toBe(150);
    });

    it('наличие щита поглощает удар, тратит щит и спасает от gameover', () => {
      const state: GameState = {
        ...createInitialState(100),
        status: 'running',
        score: 80,
        activeItems: [{ id: 'shield-1', type: 'shield', name: 'Защитный щит', icon: '🛡️' }],
      };

      const result = handleObstacleCollision(state);

      expect(result.status).toBe('running');
      expect(result.shieldSaved).toBe(true);
      expect(result.activeItems).toHaveLength(0);
    });
  });

  describe('Правило 4: Начисление очков и рост скорости', () => {
    it('очки начисляются пропорционально скорости и времени', () => {
      const score = updateScore(10, 300, 1);
      expect(score).toBe(40);
    });

    it('скорость растёт вместе со счётом, но не превышает MAX_SPEED', () => {
      const startSpeed = calculateSpeed(0);
      expect(startSpeed).toBe(BASE_SPEED);

      const highSpeed = calculateSpeed(10000);
      expect(highSpeed).toBe(MAX_SPEED);
    });
  });

  describe('Правило 5: Работа со списком активных предметов (щитов)', () => {
    it('щит успешно добавляется в список с ограничением максимума', () => {
      let items: ActiveItem[] = [];
      const item: ActiveItem = { id: 'shield-1', type: 'shield', name: 'Щит', icon: '🛡️' };
      items = addActiveItem(items, item);

      expect(items).toHaveLength(1);
      expect(items[0].id).toBe('shield-1');
      expect(items[0].type).toBe('shield');

      for (let i = 2; i <= MAX_ACTIVE_ITEMS + 2; i++) {
        items = addActiveItem(items, {
          id: `shield-${i}`,
          type: 'shield',
          name: 'Щит',
          icon: '🛡️',
        });
      }
      expect(items).toHaveLength(MAX_ACTIVE_ITEMS);
    });

    it('щит успешно удаляется из списка по id', () => {
      const items: ActiveItem[] = [
        { id: 'shield-1', type: 'shield', name: 'Щит 1', icon: '🛡️' },
        { id: 'shield-2', type: 'shield', name: 'Щит 2', icon: '🛡️' },
      ];
      const updated = removeActiveItem(items, 'shield-1');

      expect(updated).toHaveLength(1);
      expect(updated[0].id).toBe('shield-2');
    });

    it('подбор щита на трассе добавляет его в список активных предметов', () => {
      const state = createInitialState();
      const collectible: Collectible = {
        id: 'shield-road-1',
        type: 'shield',
        name: 'Защитный щит',
        icon: '🛡️',
        x: 100,
        y: 20,
        width: 32,
        height: 32,
      };
      const updated = handleCollectiblePickup(state, collectible);

      expect(updated.activeItems).toHaveLength(1);
      expect(updated.activeItems[0].type).toBe('shield');
    });

    it('подбор щита с совпадающим id не создаёт дубликат id в инвентаре', () => {
      const state: GameState = {
        ...createInitialState(),
        activeItems: [{ id: 'dup-id', type: 'shield', name: 'Защитный щит', icon: '🛡️' }],
      };
      const collectible: Collectible = {
        id: 'dup-id',
        type: 'shield',
        name: 'Защитный щит',
        icon: '🛡️',
        x: 100,
        y: 20,
      };
      const updated = handleCollectiblePickup(state, collectible);

      expect(updated.activeItems).toHaveLength(2);
      expect(new Set(updated.activeItems.map((i) => i.id)).size).toBe(2);
    });
  });

  describe('Правило 6: Движение сущностей (препятствий и бонусов)', () => {
    it('бонусы перемещаются по экрану и не отфильтровываются ошибочно', () => {
      const collectibles: Collectible[] = [
        {
          id: 'c-1',
          x: 200,
          y: 20,
          width: 32,
          height: 32,
          type: 'shield',
          name: 'Щит',
          icon: '🛡️',
        },
        { id: 'c-2', x: 100, y: 80, type: 'shield', name: 'Щит', icon: '🛡️' },
      ];
      const moved = moveEntities(collectibles, 100, 0.5);

      expect(moved).toHaveLength(2);
      expect(moved[0].x).toBe(150);
      expect(moved[1].x).toBe(50);
    });
  });

  describe('Правило 7: Побитие рекорда за партию (конфетти только 1 раз)', () => {
    it('функция updateRecord обновляет рекорд и вызывает коллбэк салюта ровно один раз за забег', () => {
      let state: GameState = {
        ...createInitialState(100),
        status: 'running',
        record: 100,
        recordAtStart: 100,
        hasFiredRecordConfettiThisRun: false,
      };
      let fireCount = 0;
      const onRecordBreak = () => {
        fireCount += 1;
      };

      state = updateRecord(state, 99, onRecordBreak);
      expect(state.record).toBe(100);
      expect(fireCount).toBe(0);
      expect(state.hasFiredRecordConfettiThisRun).toBe(false);

      state = updateRecord(state, 101, onRecordBreak);
      expect(state.record).toBe(101);
      expect(fireCount).toBe(1);
      expect(state.hasFiredRecordConfettiThisRun).toBe(true);

      state = updateRecord(state, 102, onRecordBreak);
      state = updateRecord(state, 150, onRecordBreak);
      expect(state.record).toBe(150);
      expect(fireCount).toBe(1);
    });

    it('при recordAtStart равном 0 салют не вызывается', () => {
      let state: GameState = {
        ...createInitialState(0),
        status: 'running',
        record: 0,
        recordAtStart: 0,
        hasFiredRecordConfettiThisRun: false,
      };
      let fireCount = 0;
      state = updateRecord(state, 10, () => {
        fireCount += 1;
      });
      expect(state.record).toBe(10);
      expect(fireCount).toBe(0);
    });

    it('после перезагрузки страницы с hasFiredRecordConfettiThisRun: true салют не вызывается повторно', () => {
      let state: GameState = {
        ...createInitialState(100),
        status: 'running',
        record: 150,
        recordAtStart: 100,
        hasFiredRecordConfettiThisRun: true,
      };
      let fireCount = 0;
      state = updateRecord(state, 160, () => {
        fireCount += 1;
      });
      expect(state.record).toBe(160);
      expect(fireCount).toBe(0);
    });
  });

  describe('Правило 8: Обновление таймеров активных предметов', () => {
    it('уменьшает timeLeft и удаляет истёкшие предметы, сохраняя бессрочные', () => {
      const items: ActiveItem[] = [
        { id: '1', type: 'shield', name: 'Временный', icon: '🛡️', timeLeft: 1.0 },
        { id: '2', type: 'shield', name: 'Постоянный', icon: '🛡️' },
      ];

      const afterHalfSec = updateActiveItems(items, 0.5);
      expect(afterHalfSec).toHaveLength(2);
      expect(afterHalfSec[0].timeLeft).toBe(0.5);

      const afterExpiry = updateActiveItems(afterHalfSec, 0.6);
      expect(afterExpiry).toHaveLength(1);
      expect(afterExpiry[0].id).toBe('2');
    });
  });

  describe('Правило 9: Получение хитбокса игрока', () => {
    it('возвращает корректные координаты и размеры хитбокса', () => {
      const player = { y: 45, vy: 100, isJumping: true };
      const box = getPlayerBox(player);

      expect(box.x).toBe(80);
      expect(box.y).toBe(45);
      expect(box.width).toBe(48);
      expect(box.height).toBe(50);
    });
  });
});
