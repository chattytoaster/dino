import React, { useCallback } from 'react';
import { Clouds } from './Clouds.tsx';
import { Ground } from './Ground.tsx';
import { Player } from './Player.tsx';
import { EntitiesLayer } from './EntitiesLayer.tsx';
import { MessageOverlay } from './MessageOverlay.tsx';
import { useGameActions, useGameSceneLifecycle, useGameSelector } from '../context/GameContext.tsx';
import { useSettings } from '../context/SettingsContext.tsx';

export const GameScene: React.FC = () => {
  useGameSceneLifecycle();
  const obstacles = useGameSelector((s) => s.obstacles);
  const collectibles = useGameSelector((s) => s.collectibles);
  const { jump } = useGameActions();
  const { theme } = useSettings();

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      e.preventDefault();
      jump();
    },
    [jump],
  );

  return (
    <section
      className={`scene${theme === 'dark' ? ' scene-dark' : ''}`}
      id="scene"
      tabIndex={0}
      aria-label="Игровое поле"
      onPointerDown={handlePointerDown}
    >
      <Clouds />
      <Player />
      <EntitiesLayer obstacles={obstacles} collectibles={collectibles} />
      <Ground />
      <MessageOverlay />
    </section>
  );
};
