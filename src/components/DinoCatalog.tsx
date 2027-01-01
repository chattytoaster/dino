import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  buildDinoDetailPath,
  DEFAULT_DINO_CATEGORY,
  DINO_CATEGORIES,
  fetchDinos,
  isDinoCategory,
  type DinoCategory,
  type PartnerDino,
} from '../api/partnerDino.ts';
import { useGameActions, useSelectedDino } from '../context/GameContext.tsx';
import { DinoAvatar } from './DinoAvatar.tsx';
import { CopyLinkButton } from './CopyLinkButton.tsx';
import { SelectedDinoNotice } from './SelectedDinoNotice.tsx';

export const DinoCatalog: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigationType = useNavigationType();

  const rawCategory = searchParams.get('category');
  const category: DinoCategory = isDinoCategory(rawCategory)
    ? rawCategory
    : DEFAULT_DINO_CATEGORY;
  const urlSearch = searchParams.get('q') ?? '';
  const [search, setSearch] = useState(urlSearch);
  const pendingSearchRef = useRef<string | null>(null);

  useEffect(() => {
    if (navigationType === 'POP') {
      pendingSearchRef.current = null;
      setSearch(urlSearch);
      return;
    }

    if (pendingSearchRef.current !== null) {
      if (urlSearch === pendingSearchRef.current) {
        pendingSearchRef.current = null;
      }
      return;
    }

    setSearch(urlSearch);
  }, [urlSearch, navigationType]);

  const trimmedSearch = search.replace(/%/g, '').trim();

  const { selectedDinoId, selectedDino, status: selectedStatus, retry } = useSelectedDino();
  const { setSelectedDinoId } = useGameActions();
  const queryClient = useQueryClient();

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

  const handleCategoryChange = (nextCategory: DinoCategory) => {
    if (trimmedSearch.length === 0 && rawCategory === nextCategory) {
      return;
    }
    pendingSearchRef.current = null;
    setSearch('');
    const next = new URLSearchParams();
    next.set('category', nextCategory);
    setSearchParams(next);
  };

  const handleSearchChange = (nextValue: string) => {
    pendingSearchRef.current = nextValue;
    setSearch(nextValue);
    const next = new URLSearchParams();
    if (nextValue.length > 0) {
      next.set('q', nextValue);
    }
    setSearchParams(next, { replace: true });
  };

  const handleResetFilters = () => {
    pendingSearchRef.current = null;
    setSearch('');
    setSearchParams(new URLSearchParams(), { replace: true });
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
        <div className="catalog-header-actions">
          <CopyLinkButton label="Поделиться подборкой" />
          <button
            type="button"
            className={`chip-btn${selectedDinoId === null ? ' is-active' : ''}`}
            onClick={() => setSelectedDinoId(null)}
            disabled={selectedDinoId === null}
          >
            Классический Дино 🦖
          </button>
        </div>
      </div>

      <SelectedDinoNotice />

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
                onClick={() => handleCategoryChange(cat.id)}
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
            onChange={(e) => handleSearchChange(e.target.value)}
          />
          {search.length > 0 && (
            <button
              type="button"
              className="chip-btn"
              onClick={() => handleSearchChange('')}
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
              const detailPath = buildDinoDetailPath(dino.id);
              return (
                <li
                  key={dino.id}
                  className={`dino-card${isSelected ? ' is-selected' : ''}`}
                >
                  <Link
                    to={detailPath}
                    state={{ fromCatalogSearch: location.search }}
                    className="dino-card-head dino-card-link"
                  >
                    <DinoAvatar dino={dino} />
                    <div className="dino-card-title">
                      <strong>{dino.name}</strong>
                      {dino.author && <span className="dino-author">{dino.author}</span>}
                    </div>
                  </Link>
                  <p className="dino-meta">
                    {dino.diet} • {dino.epoch}
                  </p>
                  <p className="dino-age">{dino.ageRange}</p>
                  <div className="dino-card-actions">
                    <Link
                      to={detailPath}
                      state={{ fromCatalogSearch: location.search }}
                      className="chip-btn chip-link"
                    >
                      Подробнее
                    </Link>
                    <button
                      type="button"
                      className={`chip-btn dino-select-btn${isSelected ? ' is-active' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectDino(dino, isSelected)}
                    >
                      {isSelected ? 'Выбран ✓' : 'Выбрать'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
};
