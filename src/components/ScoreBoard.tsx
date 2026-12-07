import React from 'react';
import { useGameSelector } from '../context/GameContext.tsx';

export const ScoreBoard: React.FC = () => {
  const score = useGameSelector((s) => Math.floor(s.score));
  const record = useGameSelector((s) => s.record);
  const formattedScore = String(score).padStart(5, '0');
  const formattedRecord = String(Math.floor(record)).padStart(5, '0');

  return (
    <div className="scores" aria-live="polite">
      <div className="score-card">
        <span className="label">СЧЁТ</span>
        <b id="scoreValue">{formattedScore}</b>
      </div>
      <div className="score-card">
        <span className="label">РЕКОРД</span>
        <b id="recordValue">{formattedRecord}</b>
      </div>
    </div>
  );
};
