import React, { useCallback } from 'react';
import { Clouds } from './Clouds.tsx';
import { Ground } from './Ground.tsx';
import { Player } from './Player.tsx';
import { EntitiesLayer } from './EntitiesLayer.tsx';
import { MessageOverlay } from './MessageOverlay.tsx';
import type { ActiveItem, Collectible, GameStatus, Obstacle, PlayerState } from '../game/types.ts';

export interface GameSceneProps {
  player: PlayerState;
  obstacles: Obstacle[];
  collectibles: Collectible[];
  status: GameStatus;
  score: number;
  activeItems: ActiveItem[];
  onJump: () => void;
}

export const GameScene: React.FC<GameSceneProps> = React.memo(
  ({ player, obstacles, collectibles, status, score, activeItems, onJump }) => {
    const hasShield = activeItems.some((item) => item.type === 'shield');

    const handlePointerDown = useCallback(
      (e: React.PointerEvent<HTMLElement>) => {
        e.preventDefault();
        onJump();
      },
      [onJump],
    );

    return (
      <section
        className="scene"
        id="scene"
        tabIndex={0}
        aria-label="Игровое поле"
        onPointerDown={handlePointerDown}
      >
        <Clouds />
        <Player player={player} hasShield={hasShield} />
        <EntitiesLayer obstacles={obstacles} collectibles={collectibles} />
        <Ground />
        <MessageOverlay status={status} score={score} />
      </section>
    );
  },
);

GameScene.displayName = 'GameScene';
