import React from 'react';
import type { GameStatus } from '../game/types.ts';

export interface PrimaryActionsProps {
  status: GameStatus;
  onStart: () => void;
  onJump: () => void;
}

export const PrimaryActions: React.FC<PrimaryActionsProps> = React.memo(
  ({ status, onStart, onJump }) => {
    const startButtonText = status === 'ready' ? 'Старт' : 'Заново';

    return (
      <div className="primary-actions">
        <button type="button" className="btn btn-primary" id="startBtn" onClick={onStart}>
          {startButtonText}
        </button>
        <button type="button" className="btn btn-secondary" id="jumpBtn" onClick={onJump}>
          Прыжок
        </button>
      </div>
    );
  },
);

PrimaryActions.displayName = 'PrimaryActions';
