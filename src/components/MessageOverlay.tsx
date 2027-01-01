import React from 'react';
import { useGameSelector } from '../context/GameContext.tsx';

export const MessageOverlay: React.FC = () => {
  const status = useGameSelector((s) => s.status);
  const finalScore = useGameSelector((s) => (s.status === 'gameover' ? Math.floor(s.score) : 0));
  const isHidden = status === 'running';

  let title = 'Готов к забегу?';
  let subtitle = 'Нажми «Старт» или пробел для прыжка';

  if (status === 'gameover') {
    title = 'Игра окончена!';
    subtitle = `Счёт: ${finalScore}. Нажми «Заново» или пробел`;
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
};
