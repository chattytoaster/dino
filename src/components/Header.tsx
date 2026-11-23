import React from 'react';
import { ScoreBoard } from './ScoreBoard.tsx';

export interface HeaderProps {
  score: number;
  record: number;
}

export const Header: React.FC<HeaderProps> = React.memo(({ score, record }) => {
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">RUNNER</p>
        <h1 className="title">Дино</h1>
      </div>
      <ScoreBoard score={score} record={record} />
    </header>
  );
});

Header.displayName = 'Header';
