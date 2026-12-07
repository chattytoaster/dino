import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DINO_CATEGORIES,
  fetchDinos,
  shouldFlipDinoRight,
  type DinoCategory,
  type PartnerDino,
} from '../api/partnerDino.ts';
import { useGameActions, useSelectedDino } from '../context/GameContext.tsx';

interface DinoAvatarProps {
  dino: PartnerDino;
}

const DinoAvatar: React.FC<DinoAvatarProps> = ({ dino }) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(dino.imageUrl) && failedUrl !== dino.imageUrl;
  const flipRight = shouldFlipDinoRight(dino);

  if (showImage && dino.imageUrl) {
    return (
      <img
        className={`dino-thumb${flipRight ? ' dino-face-right' : ''}`}
        src={dino.imageUrl}
        alt={dino.name}
        loading="lazy"
        onError={() => setFailedUrl(dino.imageUrl)}
      />
    );
  }

  return (
    <span className="dino-thumb-fallback" aria-hidden="true">
      🦕
    </span>
  );
};

export const DinoCatalog: React.FC = () => {
  const [category, setCategory] = useState<DinoCategory>('Tyrannosauridae');
  const [search, setSearch] = useState('');

  const { selectedDinoId, selectedDino, status: selectedStatus, errorMessage, retry } =
    useSelectedDino();
  const { setSelectedDinoId } = useGameActions();
  const queryClient = useQueryClient();

  const trimmedSearch = search.replace(/%/g, '').trim();

  const {
    data: dinos,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['partner-dinos', category, trimmedSearch],
    queryFn: ({ signal }) => fetchDinos({ category, search: trimmedSearch }, { signal }),
  });

  const handleResetFilters = () => {
    setSearch('');
    setCategory('Tyrannosauridae');
  };

  const handleRetryCatalog = () => {
    void refetch();
    if (selectedStatus === 'error') {
      retry();
    }
  };

  const handleSelectDino = (dino: PartnerDino, isSelected: boolean) => {
    if (isSelected) {
      setSelectedDinoId(null);
      return;
    }
    queryClient.setQueryData(['partner-dino', dino.id], dino);
    setSelectedDinoId(dino.id);
  };

  return (
    <section className="catalog-section" aria-label="Каталог динозавров партнёра">
      <div className="catalog-header">
        <div>
          <h2>Выбор динозавра (каталог партнёра)</h2>
          <p className="catalog-subtitle">
            {selectedStatus === 'ready' && selectedDino
              ? `Текущий бегун: ${selectedDino.name} (${selectedDino.epoch})`
              : 'Текущий бегун: Классический Дино 🦖'}
          </p>
        </div>
        <button
          type="button"
          className={`chip-btn${selectedDinoId === null ? ' is-active' : ''}`}
          onClick={() => setSelectedDinoId(null)}
          disabled={selectedDinoId === null}
        >
          Классический Дино 🦖
        </button>
      </div>

      {selectedStatus === 'missing' && (
        <div className="partner-notice partner-notice-warning" role="alert">
          <span>
            Выбранный ранее динозавр ({selectedDinoId}) больше недоступен у партнёра. Игра
            продолжается с классическим Дино, ваш прогресс сохранён.
          </span>
          <button
            type="button"
            className="chip-btn"
            onClick={() => setSelectedDinoId(null)}
          >
            Понятно
          </button>
        </div>
      )}

      {selectedStatus === 'error' && (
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
      )}

      <div className="catalog-controls">
        <div className="category-tabs" role="group" aria-label="Категории динозавров">
          {DINO_CATEGORIES.map((cat) => {
            const isActive = trimmedSearch.length === 0 && category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`chip-btn${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => {
                  setSearch('');
                  setCategory(cat.id);
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="catalog-search-box">
          <label htmlFor="dinoSearchInput" className="visually-hidden">
            Поиск динозавра по названию
          </label>
          <input
            id="dinoSearchInput"
            type="search"
            className="player-input catalog-search-input"
            placeholder="Поиск вида (например, Tyrannosaurus)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search.length > 0 && (
            <button
              type="button"
              className="chip-btn"
              onClick={() => setSearch('')}
              aria-label="Очистить поиск"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {isPending && (
        <div className="catalog-state catalog-loading" role="status">
          Загрузка динозавров из каталога партнёра...
        </div>
      )}

      {!isPending && isError && (
        <div className="catalog-state catalog-error" role="alert">
          <p>
            {error instanceof Error
              ? error.message
              : 'Не удалось загрузить каталог динозавров.'}
          </p>
          <button type="button" className="btn btn-secondary" onClick={handleRetryCatalog}>
            Повторить попытку
          </button>
        </div>
      )}

      {!isPending && !isError && dinos && dinos.length === 0 && (
        <div className="catalog-state catalog-empty" role="status">
          <p>Ничего не найдено по текущему фильтру.</p>
          <button type="button" className="chip-btn" onClick={handleResetFilters}>
            Сбросить фильтр
          </button>
        </div>
      )}

      {!isPending && !isError && dinos && dinos.length > 0 && (
        <>
          {isFetching && (
            <p className="catalog-updating" role="status">
              Обновление данных...
            </p>
          )}
          <ul className="dino-grid" aria-label="Список динозавров">
            {dinos.map((dino) => {
              const isSelected = selectedDinoId === dino.id;
              return (
                <li
                  key={dino.id}
                  className={`dino-card${isSelected ? ' is-selected' : ''}`}
                >
                  <div className="dino-card-head">
                    <DinoAvatar dino={dino} />
                    <div className="dino-card-title">
                      <strong>{dino.name}</strong>
                      {dino.author && <span className="dino-author">{dino.author}</span>}
                    </div>
                  </div>
                  <p className="dino-meta">
                    {dino.diet} • {dino.epoch}
                  </p>
                  <p className="dino-age">{dino.ageRange}</p>
                  <button
                    type="button"
                    className={`chip-btn dino-select-btn${isSelected ? ' is-active' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectDino(dino, isSelected)}
                  >
                    {isSelected ? 'Выбран ✓' : 'Выбрать'}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
};
