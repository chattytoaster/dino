import { test, expect } from './fixtures.ts';

test.describe('Дино — E2E сценарии', () => {
  test('главный сценарий игры: загрузка динозавров, настройки, забег, прыжок, сохранение и рестарт', async ({
    page,
  }) => {
    await page.goto('./');

    await page.getByRole('link', { name: /Каталог динозавров/i }).click();
    await expect(page).toHaveURL(/\/catalog$/);
    await expect(page.getByText('NonExistentDinoForCIDemo')).toBeVisible({ timeout: 2000 });

    const dinoCard = page.locator('li', { hasText: 'Tyrannosaurus' });
    await dinoCard.getByRole('button', { name: 'Выбрать' }).click();
    await expect(page.getByText('Персонаж: Tyrannosaurus')).toBeVisible();

    await page.getByRole('link', { name: /🦖 Игра/i }).click();
    await expect(page).toHaveURL(/\/(?:dino\/?)?$/);

    await page.getByRole('button', { name: /Светлая тема/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const nameInput = page.getByLabel(/Имя игрока/i);
    await nameInput.fill('Рекс');

    await page.getByRole('button', { name: 'Старт' }).click();
    await expect(page.getByRole('button', { name: 'Заново' })).toBeVisible();

    await page.keyboard.press('Space');

    await expect
      .poll(async () => {
        const text = await page.locator('#scoreValue').textContent();
        return Number(text ?? '0');
      })
      .toBeGreaterThan(5);

    await page.reload();
    await expect(page.getByLabel(/Имя игрока/i)).toHaveValue('Рекс');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByText('Персонаж: Tyrannosaurus')).toBeVisible();

    await expect(page.getByText('Игра окончена!')).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Заново' }).click();
    await expect(page.getByText('Игра окончена!')).toBeHidden();
  });

  test('обработка ошибки API с повторной попыткой без перезагрузки и переключение категории', async ({
    page,
  }) => {
    let shouldFail = true;
    await page.route('**/data1.2/taxa/list.json*', async (route) => {
      if (shouldFail) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Simulated error' }),
        });
        return;
      }
      await route.fallback();
    });

    await page.goto('./catalog');

    const alert = page.getByRole('alert');
    await expect(alert).toContainText(/HTTP 500/i);

    shouldFail = false;
    await page.getByRole('button', { name: /Повторить попытку/i }).click();
    await expect(page.getByText('Tyrannosaurus')).toBeVisible();

    await page.getByRole('button', { name: 'Цератопсы' }).click();
    await expect(page).toHaveURL(/\/catalog\?category=Ceratopsidae/);
    await expect(page.getByText('Triceratops')).toBeVisible();
  });
});
