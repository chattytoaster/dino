import React from 'react';
import { InventoryItem } from './InventoryItem.tsx';
import type { ActiveItem } from '../game/types.ts';

export interface InventoryProps {
  items: ActiveItem[];
  maxItems: number;
  onAddItem: (type?: 'shield') => void;
  onRemoveItem: (id: string) => void;
  onClearItems: () => void;
}

export const Inventory: React.FC<InventoryProps> = React.memo(
  ({ items, maxItems, onAddItem, onRemoveItem, onClearItems }) => {
    const isFull = items.length >= maxItems;
    const isEmpty = items.length === 0;

    return (
      <section className="inventory-section">
        <div className="inventory-header">
          <h2>
            Бонусы (<span id="itemsCount">{items.length}</span>/{maxItems})
          </h2>
          <div className="bonus-quick-add">
            <button
              type="button"
              className="chip-btn"
              data-add-bonus="shield"
              disabled={isFull}
              onClick={() => onAddItem('shield')}
            >
              + 🛡️ Добавить щит
            </button>
            <button
              type="button"
              className="chip-btn chip-danger"
              id="clearItemsBtn"
              disabled={isEmpty}
              onClick={onClearItems}
            >
              Очистить список
            </button>
          </div>
        </div>

        <ul className="items-list" id="activeItemsList">
          {isEmpty ? (
            <li className="empty-state">
              Список пуст. Собери щит на трассе или добавь кнопкой выше.
            </li>
          ) : (
            items.map((item) => <InventoryItem key={item.id} item={item} onRemove={onRemoveItem} />)
          )}
        </ul>
      </section>
    );
  },
);

Inventory.displayName = 'Inventory';
