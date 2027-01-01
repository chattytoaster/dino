import React from 'react';
import { PlayerNameInput } from './PlayerNameInput.tsx';
import { PrimaryActions } from './PrimaryActions.tsx';
import { useGameActions, useGameSelector } from '../context/GameContext.tsx';

export const Controls: React.FC = () => {
  const playerName = useGameSelector((s) => s.playerName);
  const status = useGameSelector((s) => s.status);
  const { setPlayerName, start, jump } = useGameActions();

  return (
    <section className="gameplay-bar">
      <PlayerNameInput value={playerName} onChange={setPlayerName} />
      <PrimaryActions status={status} onStart={start} onJump={jump} />
    </section>
  );
};
