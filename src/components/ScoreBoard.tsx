import React from 'react';

export interface ScoreBoardProps {
  score: number;
  record: number;
}

export const ScoreBoard: React.FC<ScoreBoardProps> = React.memo(({ score, record }) => {
  const formattedScore = String(Math.floor(score)).padStart(5, '0');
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
});

ScoreBoard.displayName = 'ScoreBoard';
