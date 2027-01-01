import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { server } from './mocks/server.ts';
import { TEST_API_BASE } from './mocks/handlers.ts';
import { renderWithProviders } from './helpers/renderApp.tsx';
import App from '../src/App.tsx';
import { useSettings } from '../src/context/SettingsContext.tsx';
import { useGameState } from '../src/context/GameContext.tsx';
import { createInitialState } from '../src/game/rules.ts';
import { saveGameState } from '../src/game/storage.ts';

describe('App integration (игровой интерфейс, прогресс, настройки и контекст)', () => {
  it('позволяет ввести имя игрока, запустить игру и очищать бонусы', async () => {
    const user = userEvent.setup();
    saveGameState({
      ...createInitialState(50, 'Дино'),
      activeItems: [{ id: 's-1', type: 'shield', name: 'Защитный щит', icon: '🛡️' }],
    });

    renderWithProviders(<App />);

    const nameInput = screen.getByLabelText(/Имя игрока/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Рекс');
    expect(nameInput).toHaveValue('Рекс');

    await user.click(screen.getByRole('button', { name: /Очистить список/i }));
    expect(screen.getByText(/Список пуст/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Старт' }));
    expect(screen.getByRole('button', { name: 'Заново' })).toBeInTheDocument();
  });

  it('позволяет удалить отдельный щит, а пробел на сфокусированной кнопке не запускает прыжок динозавра', async () => {
    const user = userEvent.setup();
    saveGameState({
      ...createInitialState(50, 'Дино'),
      activeItems: [{ id: 's-1', type: 'shield', name: 'Защитный щит', icon: '🛡️' }],
    });

    renderWithProviders(<App />);

    const removeBtn = screen.getByRole('button', { name: /Удалить Защитный щит/i });
    removeBtn.focus();
    await user.keyboard(' ');

    expect(screen.getByText(/Список пуст/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Старт' })).toBeInTheDocument();
  });

  it('выбор динозавра из каталога обновляет заголовок, игрока и футер и сохраняется между запусками', async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(<App />);

    await user.click(screen.getByRole('link', { name: /Каталог динозавров/i }));
    expect(await screen.findByText('Tyrannosaurus')).toBeInTheDocument();
    const selectButtons = screen.getAllByRole('button', { name: 'Выбрать' });
    await user.click(selectButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Персонаж: Tyrannosaurus')).toBeInTheDocument();
    });
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/Бегун: Tyrannosaurus/i);

    await user.click(screen.getByRole('link', { name: /🦖 Игра/i }));
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Заново' })).toBeInTheDocument();
    expect(screen.getByText('Персонаж: Tyrannosaurus')).toBeInTheDocument();

    unmount();
    renderWithProviders(<App />);

    await waitFor(() => {
      expect(screen.getByText('Персонаж: Tyrannosaurus')).toBeInTheDocument();
    });
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/Бегун: Tyrannosaurus/i);
  });

  it('обновляет персонажа в игре мгновенно после нажатия «Выбрать», не дожидаясь ответа single.json', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${TEST_API_BASE}/taxa/single.json`, async () => {
        await delay(500);
        return HttpResponse.json({
          records: [
            {
              oid: 'txn:38613',
              nam: 'Tyrannosaurus',
              tei: 'Maastrichtian',
              jdt: 'carnivore',
              img: 'php:11819',
            },
          ],
        });
      }),
    );

    renderWithProviders(<App />, { initialEntries: ['/catalog'] });

    expect(await screen.findByText('Tyrannosaurus')).toBeInTheDocument();
    const selectButtons = screen.getAllByRole('button', { name: 'Выбрать' });
    await user.click(selectButtons[0]);

    expect(screen.getByText('Персонаж: Tyrannosaurus')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/Бегун: Tyrannosaurus/i);

    await user.click(screen.getByRole('link', { name: /🦖 Игра/i }));
    expect(screen.getByLabelText('Tyrannosaurus')).toBeInTheDocument();
    expect(screen.getByAltText('Tyrannosaurus')).toBeInTheDocument();
  });

  it('сохраняет прогресс и продолжает работать, если партнёр удалил выбранного динозавра', async () => {
    const user = userEvent.setup();
    saveGameState(createInitialState(420, 'Алекс', 'txn:removed-by-partner'));

    renderWithProviders(<App />);

    expect(screen.getByText('00420')).toBeInTheDocument();
    expect(screen.getByLabelText(/Имя игрока/i)).toHaveValue('Алекс');

    const notice = await screen.findByRole('alert');
    expect(notice).toHaveTextContent(/больше недоступен у партнёра/i);
    expect(notice).toHaveTextContent(/прогресс сохранён/i);

    await user.click(screen.getByRole('button', { name: 'Старт' }));
    expect(screen.getByRole('button', { name: 'Заново' })).toBeInTheDocument();
  });

  it('отображает актуальные данные динозавра, если партнёр обновил его имя, сохраняя прогресс', async () => {
    saveGameState(createInitialState(330, 'Пётр', 'txn:38613'));

    server.use(
      http.get(`${TEST_API_BASE}/taxa/single.json`, () => {
        return HttpResponse.json({
          records: [
            {
              oid: 'txn:38613',
              nam: 'Tyrannosaurus Updated',
              tei: 'Maastrichtian',
              jdt: 'carnivore',
            },
          ],
        });
      }),
    );

    renderWithProviders(<App />);

    expect(screen.getByText('00330')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/Персонаж: Tyrannosaurus Updated/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/Бегун: Tyrannosaurus Updated/i);
  });

  it('настройка темы влияет на удалённые части интерфейса и сохраняется между запусками', async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(<App />);

    await user.click(screen.getByRole('button', { name: /Светлая тема/i }));

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: /Ночная тема/i })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/Тема: Ночная/i);

    unmount();
    renderWithProviders(<App />);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: /Ночная тема/i })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/Тема: Ночная/i);
  });

  it('новый вложенный компонент получает общие данные игры и настройки без изменения промежуточных компонентов', async () => {
    const user = userEvent.setup();

    const DeepCustomWidget: React.FC = () => {
      const { theme } = useSettings();
      const { record } = useGameState();
      return (
        <div data-testid="deep-widget">
          {theme}:{record}
        </div>
      );
    };

    const IntermediateWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <section>
        <div>{children}</div>
      </section>
    );

    saveGameState(createInitialState(777, 'Дино'));

    renderWithProviders(
      <>
        <App />
        <IntermediateWrapper>
          <DeepCustomWidget />
        </IntermediateWrapper>
      </>,
    );

    expect(screen.getByTestId('deep-widget')).toHaveTextContent('light:777');

    await user.click(screen.getByRole('button', { name: /Светлая тема/i }));

    expect(screen.getByTestId('deep-widget')).toHaveTextContent('dark:777');
  });
});
