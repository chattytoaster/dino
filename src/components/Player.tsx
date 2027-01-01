import React, { useState } from 'react';
import { PLAYER_X } from '../game/constants.ts';
import { shouldFlipDinoRight } from '../api/partnerDino.ts';
import { useGameSelector, useSelectedDino } from '../context/GameContext.tsx';

export const Player: React.FC = () => {
  const player = useGameSelector((s) => s.player);
  const hasShield = useGameSelector((s) => s.activeItems.some((item) => item.type === 'shield'));
  const { selectedDino, status } = useSelectedDino();
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const imageUrl = status === 'ready' ? selectedDino?.imageUrl ?? null : null;
  const showCustomImage = Boolean(imageUrl) && failedImageUrl !== imageUrl;
  const flipRight = selectedDino ? shouldFlipDinoRight(selectedDino) : false;

  const classNames = [
    'player',
    player.isJumping ? 'jumping' : '',
    hasShield ? 'has-shield' : '',
    showCustomImage ? 'player-custom' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classNames}
      id="player"
      aria-label={status === 'ready' && selectedDino ? selectedDino.name : 'Дино'}
      style={{
        left: `${PLAYER_X}px`,
        bottom: `${40 + player.y}px`,
      }}
    >
      {showCustomImage && imageUrl ? (
        <img
          className={`player-custom-img${flipRight ? ' dino-face-right' : ''}`}
          src={imageUrl}
          alt={selectedDino?.name ?? 'Дино'}
          onError={() => setFailedImageUrl(imageUrl)}
        />
      ) : null}
    </div>
  );
};
