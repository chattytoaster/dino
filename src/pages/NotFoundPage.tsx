import React from 'react';
import { Link, useLocation } from 'react-router';

export const NotFoundPage: React.FC = () => {
  const location = useLocation();

  return (
    <section className="not-found-section" aria-label="Страница не найдена">
      <div className="catalog-state not-found-card" role="status">
        <p className="eyebrow">ОШИБКА 404</p>
        <h2>Такой страницы не существует</h2>
        <p>
          По адресу <code>{location.pathname}</code> ничего не найдено. Проверьте ссылку или
          перейдите в один из разделов приложения.
        </p>
        <div className="state-actions">
          <Link to="/" className="btn btn-primary btn-link">
            Перейти к игре
          </Link>
          <Link to="/catalog" className="btn btn-secondary btn-link">
            Открыть каталог динозавров
          </Link>
        </div>
      </div>
    </section>
  );
};
