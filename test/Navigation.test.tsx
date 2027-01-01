import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from './mocks/server.ts';
import { TEST_API_BASE } from './mocks/handlers.ts';
import { renderWithProviders } from './helpers/renderApp.tsx';
import App from '../src/App.tsx';
import { createInitialState } from '../src/game/rules.ts';
import { saveGameState } from '../src/game/storage.ts';

describe('Маршрутизация и навигация (разделы, прямые ссылки, 404 и ошибки)', () => {
  it('отображает активный раздел в навигации и сохраняет состояние игры при переходе между разделами', async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />);

    const gameLink = screen.getByRole('link', { name: /🦖 Игра/i });
    const catalogLink = screen.getByRole('link', { name: /🦕 Каталог динозавров/i });

    expect(gameLink).toHaveAttribute('aria-current', 'page');
    expect(catalogLink).not.toHaveAttribute('aria-current', 'page');

    const nameInput = screen.getByLabelText(/Имя игрока/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Палеонтолог');

    await user.click(catalogLink);

    expect(catalogLink).toHaveAttribute('aria-current', 'page');
    expect(gameLink).not.toHaveAttribute('aria-current', 'page');
    expect(await screen.findByText('Tyrannosaurus')).toBeInTheDocument();

    await user.click(gameLink);

    expect(gameLink).toHaveAttribute('aria-current', 'page');
    expect(screen.getByLabelText(/Имя игрока/i)).toHaveValue('Палеонтолог');
  });

  it('открывает прямую ссылку на динозавра в чистой сессии и не перезаписывает выбор пользователя', async () => {
    saveGameState(createInitialState(250, 'Мария', 'txn:38818'));

    renderWithProviders(<App />, { initialEntries: ['/catalog/txn:38866'] });

    expect(await screen.findByRole('heading', { name: 'Triceratops' })).toBeInTheDocument();
    expect(screen.getByText(/Marsh 1889/i)).toBeInTheDocument();
    expect(screen.getByText(/Травоядный/i)).toBeInTheDocument();

    // Выбор пользователя из localStorage (Stegosaurus) остаётся прежним
    expect(await screen.findByText('Персонаж: Stegosaurus')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Выбрать для забега' })).toBeInTheDocument();
  });

  it('открывает прямую ссылку на отфильтрованный каталог по категории и по поисковому запросу', async () => {
    const { unmount } = renderWithProviders(<App />, {
      initialEntries: ['/catalog?category=Ceratopsidae'],
    });

    expect(await screen.findByText('Triceratops')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Цератопсы' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.queryByText('Tyrannosaurus')).not.toBeInTheDocument();

    unmount();

    renderWithProviders(<App />, {
      initialEntries: ['/catalog?q=Veloc'],
    });

    expect(screen.getByLabelText(/Поиск динозавра/i)).toHaveValue('Veloc');
    expect(await screen.findByText('Velociraptor')).toBeInTheDocument();
    expect(screen.queryByText('Triceratops')).not.toBeInTheDocument();
  });

  it('показывает понятную страницу 404 для неизвестного адреса и даёт перейти в рабочие разделы', async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { initialEntries: ['/unknown/address'] });

    expect(screen.getByRole('heading', { name: /Такой страницы не существует/i })).toBeInTheDocument();
    expect(screen.getByText('/unknown/address')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Открыть каталог динозавров/i }));
    expect(await screen.findByText('Tyrannosaurus')).toBeInTheDocument();
  });

  it('показывает понятное сообщение для ссылки на удалённый объект и позволяет перейти в каталог', async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { initialEntries: ['/catalog/txn:deleted-999'] });

    expect(await screen.findByRole('heading', { name: /Динозавр не найден/i })).toBeInTheDocument();
    expect(screen.getByText(/удалён из каталога партнёра/i)).toBeInTheDocument();
    expect(screen.getByText('txn:deleted-999')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Открыть каталог динозавров/i }));
    expect(await screen.findByText('Tyrannosaurus')).toBeInTheDocument();
  });

  it('при временной ошибке загрузки объекта позволяет повторить попытку по тому же адресу', async () => {
    const user = userEvent.setup();
    let attempt = 0;

    server.use(
      http.get(`${TEST_API_BASE}/taxa/single.json`, () => {
        attempt += 1;
        if (attempt === 1) {
          return HttpResponse.json({ error: 'Temporary outage' }, { status: 500 });
        }
        return HttpResponse.json({
          records: [
            {
              oid: 'txn:38613',
              nam: 'Tyrannosaurus',
              att: 'Osborn 1905',
              tei: 'Maastrichtian',
              fea: 72.2,
              lla: 66.0,
              jdt: 'carnivore',
              img: 'php:11819',
            },
          ],
        });
      }),
    );

    renderWithProviders(<App />, { initialEntries: ['/catalog/txn:38613'] });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/HTTP 500/i);

    await user.click(screen.getByRole('button', { name: /Повторить попытку/i }));

    expect(await screen.findByRole('heading', { name: 'Tyrannosaurus' })).toBeInTheDocument();
    expect(attempt).toBe(2);
  });

  it('ссылки на разделы и карточки объектов являются настоящими HTML-ссылками <a href>', async () => {
    renderWithProviders(<App />, { initialEntries: ['/catalog'] });

    expect(await screen.findByText('Tyrannosaurus')).toBeInTheDocument();

    const detailLinks = screen.getAllByRole('link', { name: /Tyrannosaurus|Подробнее/i });
    expect(detailLinks.length).toBeGreaterThan(0);
    expect(detailLinks[0]).toHaveAttribute('href', '/catalog/txn:38613');

    expect(screen.getByRole('link', { name: /🦖 Игра/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /🦕 Каталог динозавров/i })).toHaveAttribute(
      'href',
      '/catalog',
    );
  });
});
