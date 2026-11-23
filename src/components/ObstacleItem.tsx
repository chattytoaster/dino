import React from 'react';
import type { Obstacle } from '../game/types.ts';

export interface ObstacleItemProps {
  obstacle: Obstacle;
}

export const ObstacleItem: React.FC<ObstacleItemProps> = React.memo(({ obstacle }) => {
  const cls =
    obstacle.type === 'tall'
      ? 'obstacle tall'
      : obstacle.type === 'double'
        ? 'obstacle double'
        : 'obstacle';

  return (
    <div
      className={cls}
      style={{
        left: `${obstacle.x}px`,
        width: `${obstacle.width}px`,
        height: `${obstacle.height}px`,
      }}
    />
  );
});

ObstacleItem.displayName = 'ObstacleItem';
