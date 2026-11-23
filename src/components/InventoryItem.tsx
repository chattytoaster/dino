import React, { useCallback } from 'react';
import type { ActiveItem } from '../game/types.ts';

export interface InventoryItemProps {
  item: ActiveItem;
  onRemove: (id: string) => void;
}

export const InventoryItem: React.FC<InventoryItemProps> = React.memo(({ item, onRemove }) => {
  const handleRemove = useCallback(() => {
    onRemove(item.id);
  }, [item.id, onRemove]);

  return (
    <li className={`item-card item-${item.type}`} data-item-id={item.id}>
      <div className="item-info">
        <span className="item-icon">{item.icon}</span>
        <div>
          <strong className="item-title">{item.name}</strong>
          <span className="item-desc">Спасает от 1 столкновения</span>
        </div>
      </div>
      <button
        type="button"
        className="item-remove-btn"
        data-remove-id={item.id}
        title="Удалить из списка"
        aria-label={`Удалить ${item.name}`}
        onClick={handleRemove}
      >
        ✕
      </button>
    </li>
  );
});

InventoryItem.displayName = 'InventoryItem';
