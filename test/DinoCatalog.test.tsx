import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, delay } from 'msw';
import { server } from './mocks/server.ts';
import { TEST_API_BASE } from './mocks/handlers.ts';
import { renderWithProviders } from './helpers/renderApp.tsx';
import { DinoCatalog } from '../src/components/DinoCatalog.tsx';

describe('DinoCatalog (загрузка данных, ошибки, повтор и гонка запросов)', () => {
  it('показывает состояние загрузки, а затем отображает динозавров из API партнёра', async () => {
    server.use(
      http.get(`${TEST_API_BASE}/taxa/list.json`, async () => {
        await delay(40);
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

    renderWithProviders(<DinoCatalog />);

    expect(screen.getByRole('status')).toHaveTextContent(/Загрузка динозавров/i);

    expect(await screen.findByText('Tyrannosaurus')).toBeInTheDocument();
    expect(screen.getByText(/Хищник/i)).toBeInTheDocument();
  });

  it('показывает ошибку при сбое API и позволяет повторить попытку без перезагрузки страницы', async () => {
    const user = userEvent.setup();
    let attempt = 0;

    server.use(
      http.get(`${TEST_API_BASE}/taxa/list.json`, () => {
        attempt += 1;
        if (attempt === 1) {
          return HttpResponse.json({ error: 'Server failure' }, { status: 500 });
        }
        return HttpResponse.json({
          records: [
            {
              oid: 'txn:38613',
              nam: 'Tyrannosaurus',
              tei: 'Maastrichtian',
              jdt: 'carnivore',
            },
          ],
        });
      }),
    );

    renderWithProviders(<DinoCatalog />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/HTTP 500/i);

    await user.click(screen.getByRole('button', { name: /Повторить попытку/i }));

    expect(await screen.findByText('Tyrannosaurus')).toBeInTheDocument();
    expect(attempt).toBe(2);
  });

  it('не падает при неожиданном формате ответа сервера и отображает понятную ошибку', async () => {
    server.use(
      http.get(`${TEST_API_BASE}/taxa/list.json`, () => {
        return HttpResponse.json({ broken: true, items: 'not-an-array' });
      }),
    );

    renderWithProviders(<DinoCatalog />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Неожиданный формат ответа/i);
    expect(screen.getByRole('button', { name: /Повторить попытку/i })).toBeInTheDocument();
  });

  it('показывает пустое состояние, когда ничего не найдено, и сбрасывает фильтр', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DinoCatalog />);

    expect(await screen.findByText('Tyrannosaurus')).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/Поиск динозавра/i);
    await user.type(searchInput, 'НесуществующийЯщер');

    expect(await screen.findByText(/Ничего не найдено по текущему фильтру/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Сбросить фильтр/i }));

    expect(await screen.findByText('Tyrannosaurus')).toBeInTheDocument();
  });

  it('при быстрой смене фильтра всегда показывает результаты последнего выбранного фильтра (защита от race condition)', async () => {
    const user = userEvent.setup();

    server.use(
      http.get(`${TEST_API_BASE}/taxa/list.json`, async ({ request }) => {
        const url = new URL(request.url);
        const baseName = url.searchParams.get('base_name');

        if (baseName === 'Dromaeosauridae') {
          await delay(180);
          return HttpResponse.json({
            records: [
              {
                oid: 'txn:38564',
                nam: 'Velociraptor',
                tei: 'Campanian',
                jdt: 'carnivore',
              },
            ],
          });
        }

        if (baseName === 'Ceratopsidae') {
          await delay(15);
          return HttpResponse.json({
            records: [
              {
                oid: 'txn:38866',
                nam: 'Triceratops',
                tei: 'Maastrichtian',
                jdt: 'herbivore',
              },
            ],
          });
        }

        return HttpResponse.json({
          records: [
            {
              oid: 'txn:38613',
              nam: 'Tyrannosaurus',
              tei: 'Maastrichtian',
              jdt: 'carnivore',
            },
          ],
        });
      }),
    );

    renderWithProviders(<DinoCatalog />);
    expect(await screen.findByText('Tyrannosaurus')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Рапторы' }));
    await user.click(screen.getByRole('button', { name: 'Цератопсы' }));

    expect(await screen.findByText('Triceratops')).toBeInTheDocument();
    expect(screen.queryByText('Velociraptor')).not.toBeInTheDocument();

    await new Promise((resolve) => setTimeout(resolve, 230));
    await waitFor(() => {
      expect(screen.getByText('Triceratops')).toBeInTheDocument();
      expect(screen.queryByText('Velociraptor')).not.toBeInTheDocument();
    });
  });
});
