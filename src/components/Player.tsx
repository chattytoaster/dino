import React from 'react';
import { PLAYER_X } from '../game/constants.ts';
import type { PlayerState } from '../game/types.ts';

export interface PlayerProps {
  player: PlayerState;
  hasShield: boolean;
}

export const Player: React.FC<PlayerProps> = React.memo(({ player, hasShield }) => {
  const classNames = ['player', player.isJumping ? 'jumping' : '', hasShield ? 'has-shield' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classNames}
      id="player"
      aria-label="Дино"
      style={{
        left: `${PLAYER_X}px`,
        bottom: `${40 + player.y}px`,
      }}
    />
  );
});

Player.displayName = 'Player';
