import React from 'react';
import { InventoryItem } from './InventoryItem.tsx';
import { MAX_ACTIVE_ITEMS } from '../game/constants.ts';
import { useGameActions, useGameSelector } from '../context/GameContext.tsx';

export const Inventory: React.FC = () => {
  const activeItems = useGameSelector((s) => s.activeItems);
  const { removeItem, clearItems } = useGameActions();
  const isEmpty = activeItems.length === 0;

  return (
    <section className="inventory-section">
      <div className="inventory-header">
        <h2>
          Бонусы (<span id="itemsCount">{activeItems.length}</span>/{MAX_ACTIVE_ITEMS})
        </h2>
        <div className="bonus-quick-add">
          <button
            type="button"
            className="chip-btn chip-danger"
            id="clearItemsBtn"
            disabled={isEmpty}
            onClick={clearItems}
          >
            Очистить список
          </button>
        </div>
      </div>

      <ul className="items-list" id="activeItemsList">
        {isEmpty ? (
          <li className="empty-state">Список пуст. Собери щит на трассе.</li>
        ) : (
          activeItems.map((item) => (
            <InventoryItem key={item.id} item={item} onRemove={removeItem} />
          ))
        )}
      </ul>
    </section>
  );
};
