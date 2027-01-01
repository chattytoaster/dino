import React from 'react';
import { Link } from 'react-router';
import { useGameActions, useSelectedDino } from '../context/GameContext.tsx';

export interface SelectedDinoNoticeProps {
  showCatalogLink?: boolean;
}

export const SelectedDinoNotice: React.FC<SelectedDinoNoticeProps> = ({
  showCatalogLink = false,
}) => {
  const { selectedDinoId, status: selectedStatus, errorMessage, retry } = useSelectedDino();
  const { setSelectedDinoId } = useGameActions();

  if (selectedStatus === 'missing') {
    return (
      <div className="partner-notice partner-notice-warning" role="alert">
        <span>
          Выбранный ранее динозавр ({selectedDinoId}) больше недоступен у партнёра. Игра
          продолжается с классическим Дино, ваш прогресс сохранён.
        </span>
        <div className="partner-notice-actions">
          {showCatalogLink && (
            <Link to="/catalog" className="chip-btn chip-link">
              Открыть каталог
            </Link>
          )}
          <button
            type="button"
            className="chip-btn"
            onClick={() => setSelectedDinoId(null)}
          >
            Понятно
          </button>
        </div>
      </div>
    );
  }

  if (selectedStatus === 'error') {
    return (
      <div className="partner-notice partner-notice-error" role="alert">
        <span>
          {errorMessage ?? 'Не удалось проверить выбранного динозавра.'} Игра продолжается с
          классическим Дино.
        </span>
        <div className="partner-notice-actions">
          <button type="button" className="chip-btn" onClick={retry}>
            Повторить
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() => setSelectedDinoId(null)}
          >
            Сбросить выбор
          </button>
        </div>
      </div>
    );
  }

  return null;
};
