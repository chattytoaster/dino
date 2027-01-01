import React from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchDinoById } from '../api/partnerDino.ts';
import { DinoAvatar } from '../components/DinoAvatar.tsx';
import { CopyLinkButton } from '../components/CopyLinkButton.tsx';
import { useGameActions, useSelectedDino } from '../context/GameContext.tsx';

interface CatalogLocationState {
  fromCatalogSearch?: unknown;
}

export const DinoDetailPage: React.FC = () => {
  const { dinoId } = useParams<{ dinoId: string }>();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { selectedDinoId } = useSelectedDino();
  const { setSelectedDinoId } = useGameActions();

  const decodedId = dinoId ? dinoId.trim() : '';

  const locationState = location.state as CatalogLocationState | null;
  const fromCatalogSearch =
    typeof locationState?.fromCatalogSearch === 'string' &&
    locationState.fromCatalogSearch.startsWith('?')
      ? locationState.fromCatalogSearch
      : '';
  const backToCatalogPath = `/catalog${fromCatalogSearch}`;

  const {
    data: dino,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['partner-dino', decodedId],
    queryFn: ({ signal }) => fetchDinoById(decodedId, { signal }),
    enabled: decodedId.length > 0,
  });

  const isSelected = Boolean(dino && selectedDinoId === dino.id);

  const handleToggleSelect = () => {
    if (!dino) return;
    if (isSelected) {
      setSelectedDinoId(null);
      return;
    }
    queryClient.setQueryData(['partner-dino', dino.id], dino);
    setSelectedDinoId(dino.id);
  };

  return (
    <section className="detail-section" aria-label="Карточка динозавра">
      <div className="detail-topbar">
        <Link to={backToCatalogPath} className="chip-btn chip-link">
          ← К каталогу
        </Link>
        <div className="detail-topbar-actions">
          <CopyLinkButton />
          <Link to="/" className="chip-btn chip-link">
            Перейти к игре
          </Link>
        </div>
      </div>

      {!decodedId && (
        <div className="catalog-state detail-missing" role="status">
          <h2>Динозавр не найден</h2>
          <p>В адресе не указан идентификатор динозавра.</p>
          <div className="state-actions">
            <Link to="/catalog" className="btn btn-primary btn-link">
              Открыть каталог динозавров
            </Link>
            <Link to="/" className="btn btn-secondary btn-link">
              Перейти к игре
            </Link>
          </div>
        </div>
      )}

      {decodedId && isPending && (
        <div className="catalog-state catalog-loading" role="status">
          Загрузка карточки динозавра ({decodedId})...
        </div>
      )}

      {decodedId && !isPending && isError && (
        <div className="catalog-state catalog-error" role="alert">
          <h2>Не удалось загрузить данные о динозавре</h2>
          <p>
            {error instanceof Error
              ? error.message
              : 'Временная ошибка при обращении к сервису партнёра.'}
          </p>
          <div className="state-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void refetch()}
            >
              Повторить попытку
            </button>
            <Link to={backToCatalogPath} className="btn btn-secondary btn-link">
              Вернуться в каталог
            </Link>
            <Link to="/" className="chip-btn chip-link">
              К игре
            </Link>
          </div>
        </div>
      )}

      {decodedId && !isPending && !isError && dino === null && (
        <div className="catalog-state detail-missing" role="status">
          <h2>Динозавр не найден</h2>
          <p>
            Похоже, динозавр с идентификатором <code>{decodedId}</code> был удалён из каталога
            партнёра или ссылка устарела.
          </p>
          <div className="state-actions">
            <Link to="/catalog" className="btn btn-primary btn-link">
              Открыть каталог динозавров
            </Link>
            <Link to="/" className="btn btn-secondary btn-link">
              Перейти к игре
            </Link>
          </div>
        </div>
      )}

      {decodedId && !isPending && !isError && dino && (
        <article className="dino-detail-card">
          {isFetching && (
            <p className="catalog-updating" role="status">
              Обновление данных...
            </p>
          )}
          <div className="dino-detail-hero">
            <div className="dino-detail-avatar">
              <DinoAvatar dino={dino} size="lg" />
            </div>
            <div className="dino-detail-heading">
              <p className="eyebrow">КАРТОЧКА ВИДА</p>
              <h2>{dino.name}</h2>
              {dino.author && <p className="dino-detail-author">Описание: {dino.author}</p>}
              <p className="dino-detail-id">ID таксона: {dino.id}</p>
            </div>
          </div>

          <dl className="dino-detail-specs">
            <div className="spec-item">
              <dt>Рацион</dt>
              <dd>{dino.diet}</dd>
            </div>
            <div className="spec-item">
              <dt>Эпоха</dt>
              <dd>{dino.epoch}</dd>
            </div>
            <div className="spec-item">
              <dt>Возраст</dt>
              <dd>{dino.ageRange}</dd>
            </div>
          </dl>

          <div className="dino-detail-actions">
            <button
              type="button"
              className={`btn ${isSelected ? 'btn-secondary' : 'btn-primary'}`}
              aria-pressed={isSelected}
              onClick={handleToggleSelect}
            >
              {isSelected ? 'Выбран для забега ✓' : 'Выбрать для забега'}
            </button>
            <Link to="/" className="btn btn-secondary btn-link">
              Играть сейчас
            </Link>
          </div>
        </article>
      )}
    </section>
  );
};
