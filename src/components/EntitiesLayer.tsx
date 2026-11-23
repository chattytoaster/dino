import React from 'react';
import { ObstacleItem } from './ObstacleItem.tsx';
import { CollectibleItem } from './CollectibleItem.tsx';
import type { Collectible, Obstacle } from '../game/types.ts';

export interface EntitiesLayerProps {
  obstacles: Obstacle[];
  collectibles: Collectible[];
}

export const EntitiesLayer: React.FC<EntitiesLayerProps> = React.memo(
  ({ obstacles, collectibles }) => {
    return (
      <div className="entities-layer" id="entitiesLayer">
        {obstacles.map((obs) => (
          <ObstacleItem key={obs.id} obstacle={obs} />
        ))}
        {collectibles.map((item) => (
          <CollectibleItem key={item.id} collectible={item} />
        ))}
      </div>
    );
  },
);

EntitiesLayer.displayName = 'EntitiesLayer';
