import React from 'react';
import { Link } from 'react-router';
import { ScoreBoard } from './ScoreBoard.tsx';
import { SettingsBar } from './SettingsBar.tsx';
import { useSelectedDino } from '../context/GameContext.tsx';

export const Header: React.FC = () => {
  const { selectedDino, status } = useSelectedDino();

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <p className="eyebrow">RUNNER</p>
        <h1 className="title">
          <Link to="/" className="title-link">
            Дино
          </Link>
        </h1>
        <p className="runner-subtitle">
          {status === 'ready' && selectedDino
            ? `Персонаж: ${selectedDino.name}`
            : 'Персонаж: Классический Дино'}
        </p>
      </div>

      <div className="topbar-right">
        <SettingsBar />
        <ScoreBoard />
      </div>
    </header>
  );
};
