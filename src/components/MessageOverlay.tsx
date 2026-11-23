import React from 'react';
import type { GameStatus } from '../game/types.ts';

export interface MessageOverlayProps {
  status: GameStatus;
  score: number;
}

export const MessageOverlay: React.FC<MessageOverlayProps> = React.memo(({ status, score }) => {
  const isHidden = status === 'running';

  let title = 'Готов к забегу?';
  let subtitle = 'Нажми «Старт» или пробел для прыжка';

  if (status === 'gameover') {
    title = 'Игра окончена!';
    subtitle = `Счёт: ${Math.floor(score)}. Нажми «Заново» или пробел`;
  }

  return (
    <div
      className={`message${isHidden ? ' hidden' : ''}`}
      id="messageOverlay"
      aria-hidden={isHidden}
    >
      <strong id="messageTitle">{title}</strong>
      <span id="messageSubtitle">{subtitle}</span>
    </div>
  );
});

MessageOverlay.displayName = 'MessageOverlay';
