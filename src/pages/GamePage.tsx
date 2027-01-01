import React from 'react';
import { Link } from 'react-router';
import { GameScene } from '../components/GameScene.tsx';
import { Controls } from '../components/Controls.tsx';
import { Inventory } from '../components/Inventory.tsx';
import { SelectedDinoNotice } from '../components/SelectedDinoNotice.tsx';
import { useSelectedDino } from '../context/GameContext.tsx';
import { buildDinoDetailPath } from '../api/partnerDino.ts';

export const GamePage: React.FC = () => {
  const { selectedDino, status } = useSelectedDino();

  return (
    <div className="page-section">
      <SelectedDinoNotice showCatalogLink />
      <GameScene />
      <Controls />
      <Inventory />
      <section className="catalog-teaser" aria-label="Выбор персонажа в каталоге">
        <div>
          <strong>
            {status === 'ready' && selectedDino
              ? `Текущий бегун: ${selectedDino.name}`
              : 'Хотите сменить динозавра?'}
          </strong>
          <p>
            {status === 'ready' && selectedDino
              ? `${selectedDino.diet} • ${selectedDino.epoch} • ${selectedDino.ageRange}`
              : 'Откройте каталог партнёра, чтобы выбрать вид для забега или поделиться ссылкой на динозавра.'}
          </p>
        </div>
        <div className="catalog-teaser-actions">
          {status === 'ready' && selectedDino && (
            <Link to={buildDinoDetailPath(selectedDino.id)} className="chip-btn chip-link">
              Карточка бегуна
            </Link>
          )}
          <Link to="/catalog" className="btn btn-secondary btn-link">
            Открыть каталог →
          </Link>
        </div>
      </section>
    </div>
  );
};
