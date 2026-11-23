import React from 'react';
import { PlayerNameInput } from './PlayerNameInput.tsx';
import { PrimaryActions } from './PrimaryActions.tsx';
import type { GameStatus } from '../game/types.ts';

export interface ControlsProps {
  playerName: string;
  status: GameStatus;
  onPlayerNameChange: (name: string) => void;
  onStart: () => void;
  onJump: () => void;
}

export const Controls: React.FC<ControlsProps> = React.memo(
  ({ playerName, status, onPlayerNameChange, onStart, onJump }) => {
    return (
      <section className="gameplay-bar">
        <PlayerNameInput value={playerName} onChange={onPlayerNameChange} />
        <PrimaryActions status={status} onStart={onStart} onJump={onJump} />
      </section>
    );
  },
);

Controls.displayName = 'Controls';
