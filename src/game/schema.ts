import { z } from 'zod';
import { BASE_SPEED, JUMP_SPEED, MAX_SPEED, MAX_ACTIVE_ITEMS, SCENE_HEIGHT } from './constants.ts';

export const PlayerSettingsSchema = z.object({
  theme: z.enum(['light', 'dark']),
});

export const ActiveItemSchema = z.object({
  id: z.string().min(1).max(64),
  type: z.literal('shield'),
  name: z.string().min(1).max(50),
  icon: z.string().min(1).max(10),
  timeLeft: z.number().positive().optional(),
});

export const ObstacleSchema = z.object({
  id: z.string().min(1).max(64),
  x: z.number().min(-300).max(3000),
  width: z.number().min(10).max(200),
  height: z.number().min(10).max(200),
  type: z.enum(['single', 'tall', 'double']),
});

export const CollectibleSchema = z.object({
  id: z.string().min(1).max(64),
  x: z.number().min(-300).max(3000),
  y: z.number().min(0).max(SCENE_HEIGHT),
  width: z.number().min(10).max(100),
  height: z.number().min(10).max(100),
  type: z.literal('shield'),
  name: z.string().min(1).max(50),
  icon: z.string().min(1).max(10),
});

export const PlayerSchema = z
  .object({
    y: z.number().min(0).max(SCENE_HEIGHT),
    vy: z.number().min(-2500).max(JUMP_SPEED),
    isJumping: z.boolean(),
  })
  .superRefine((player, ctx) => {
    if (player.y > 0 && !player.isJumping) {
      ctx.addIssue({
        code: 'custom',
        message: 'Игрок в воздухе (y > 0) должен находиться в состоянии прыжка',
        path: ['isJumping'],
      });
    }
    if (player.y === 0 && player.isJumping && player.vy <= 0) {
      ctx.addIssue({
        code: 'custom',
        message: 'Игрок на земле в прыжке должен иметь положительную вертикальную скорость',
        path: ['vy'],
      });
    }
    if (!player.isJumping && (player.y !== 0 || player.vy !== 0)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Игрок вне прыжка должен находиться на земле с нулевой скоростью',
        path: ['y'],
      });
    }
  });

function hasUniqueIds(items: ReadonlyArray<{ id: string }>): boolean {
  const ids = new Set(items.map((item) => item.id));
  return ids.size === items.length;
}

export const GameStateSchema = z
  .object({
    status: z.enum(['ready', 'running', 'gameover']),
    score: z.number().min(0).finite(),
    record: z.number().min(0).finite(),
    speed: z
      .number()
      .min(BASE_SPEED - 1)
      .max(MAX_SPEED + 50),
    playerName: z.string().max(30),
    selectedDinoId: z.string().min(1).max(64).nullable().optional().default(null),
    player: PlayerSchema,
    obstacles: z.array(ObstacleSchema),
    collectibles: z.array(CollectibleSchema),
    activeItems: z.array(ActiveItemSchema).max(MAX_ACTIVE_ITEMS),
    spawnTimer: z.number().min(0).max(60),
    nextSpawnInterval: z.number().min(0.5).max(10),
    recordAtStart: z.number().min(0).finite(),
    hasFiredRecordConfettiThisRun: z.boolean(),
    savedAt: z.number().min(1700000000000).max(2500000000000),
  })
  .superRefine((state, ctx) => {
    if (Math.floor(state.score) > state.record) {
      ctx.addIssue({
        code: 'custom',
        message: 'Текущий счёт не может превышать рекорд',
        path: ['score'],
      });
    }
    if (state.recordAtStart > state.record) {
      ctx.addIssue({
        code: 'custom',
        message: 'Стартовый рекорд не может превышать текущий рекорд',
        path: ['recordAtStart'],
      });
    }
    if (state.spawnTimer >= state.nextSpawnInterval) {
      ctx.addIssue({
        code: 'custom',
        message: 'Таймер спавна не может превышать или быть равен интервалу спавна',
        path: ['spawnTimer'],
      });
    }
    if (state.status === 'ready') {
      if (state.obstacles.length > 0 || state.collectibles.length > 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'В состоянии готовности на трассе не может быть сущностей',
          path: ['obstacles'],
        });
      }
      if (state.spawnTimer !== 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'В состоянии готовности spawnTimer должен быть равен 0',
          path: ['spawnTimer'],
        });
      }
      if (state.player.isJumping || state.player.y !== 0 || state.player.vy !== 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'В состоянии готовности игрок должен находиться на земле',
          path: ['player'],
        });
      }
    }
    if (state.hasFiredRecordConfettiThisRun && state.recordAtStart === 0) {
      ctx.addIssue({
        code: 'custom',
        message: 'Салют нового рекорда не может сработать при нулевом стартовом рекорде',
        path: ['hasFiredRecordConfettiThisRun'],
      });
    }
    if (state.status === 'gameover') {
      if (!Number.isInteger(state.score)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Итоговый счёт при завершении игры должен быть целым числом',
          path: ['score'],
        });
      }
      if (state.activeItems.length > 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'Игра не может завершиться поражением при наличии активного щита',
          path: ['activeItems'],
        });
      }
    }
    if (!hasUniqueIds(state.obstacles)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Идентификаторы препятствий должны быть уникальными',
        path: ['obstacles'],
      });
    }
    if (!hasUniqueIds(state.collectibles)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Идентификаторы бонусов на трассе должны быть уникальными',
        path: ['collectibles'],
      });
    }
    if (!hasUniqueIds(state.activeItems)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Идентификаторы активных предметов должны быть уникальными',
        path: ['activeItems'],
      });
    }
  });

export type GameStateFromSchema = z.infer<typeof GameStateSchema>;
