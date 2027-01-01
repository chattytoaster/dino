import React from 'react';
import type { Collectible } from '../game/types.ts';

export interface CollectibleItemProps {
  collectible: Collectible;
}

export const CollectibleItem: React.FC<CollectibleItemProps> = React.memo(({ collectible }) => {
  return (
    <div
      className="collectible"
      title={collectible.name}
      style={{
        left: `${collectible.x}px`,
        bottom: `${44 + collectible.y}px`,
      }}
    >
      <span>{collectible.icon}</span>
    </div>
  );
});

CollectibleItem.displayName = 'CollectibleItem';
