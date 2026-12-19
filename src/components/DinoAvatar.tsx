import React, { useState } from 'react';
import { shouldFlipDinoRight, type PartnerDino } from '../api/partnerDino.ts';

export interface DinoAvatarProps {
  dino: PartnerDino;
  size?: 'sm' | 'lg';
}

export const DinoAvatar: React.FC<DinoAvatarProps> = ({ dino, size = 'sm' }) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(dino.imageUrl) && failedUrl !== dino.imageUrl;
  const flipRight = shouldFlipDinoRight(dino);
  const sizeClass = size === 'lg' ? ' dino-thumb-lg' : '';

  if (showImage && dino.imageUrl) {
    return (
      <img
        className={`dino-thumb${sizeClass}${flipRight ? ' dino-face-right' : ''}`}
        src={dino.imageUrl}
        alt={dino.name}
        loading="lazy"
        onError={() => setFailedUrl(dino.imageUrl)}
      />
    );
  }

  return (
    <span
      className={`dino-thumb-fallback${size === 'lg' ? ' dino-thumb-fallback-lg' : ''}`}
      aria-hidden="true"
    >
      🦕
    </span>
  );
};
