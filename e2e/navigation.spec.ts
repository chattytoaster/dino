import { test, expect, attachMockPartnerApi } from './fixtures.ts';

test.describe('Навигация и прямые ссылки — E2E сценарии', () => {
  test('сценарий 1: открытие объекта из результатов фильтрации и возврат кнопкой «Назад» сохраняет условия', async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByRole('link', { name: /Каталог динозавров/i }).click();
    await expect(page).toHaveURL(/\/catalog$/);

    await page.getByRole('button', { name: 'Цератопсы' }).click();
    await expect(page).toHaveURL(/\/catalog\?category=Ceratopsidae/);
    await expect(page.getByText('Triceratops')).toBeVisible();
    await expect(page.getByText('Styracosaurus')).toBeVisible();

    const triceratopsCard = page.locator('li', { hasText: 'Triceratops' });
    await triceratopsCard.getByRole('link', { name: 'Подробнее' }).click();

    await expect(page).toHaveURL(/\/catalog\/txn:38866$/);
    await expect(page.getByRole('heading', { name: 'Triceratops' })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/catalog\?category=Ceratopsidae/);
    await expect(page.getByRole('button', { name: 'Цератопсы' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByText('Triceratops')).toBeVisible();
    await expect(page.getByText('Styracosaurus')).toBeVisible();

    await page.goForward();
    await expect(page).toHaveURL(/\/catalog\/txn:38866$/);
    await expect(page.getByRole('heading', { name: 'Triceratops' })).toBeVisible();
  });

  test('текстовый поиск сохраняется при «Назад» из карточки и не создаёт запись истории на каждую букву', async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByRole('link', { name: /Каталог динозавров/i }).click();
    await expect(page).toHaveURL(/\/catalog$/);

    const searchInput = page.getByLabel(/Поиск динозавра/i);
    await searchInput.click();
    await searchInput.pressSequentially('raptor');

    await expect(page).toHaveURL(/\/catalog\?q=raptor/);
    await expect(page.getByText('Velociraptor')).toBeVisible();
    await expect(page.getByText('Utahraptor')).toBeVisible();

    const velociraptorCard = page.locator('li', { hasText: 'Velociraptor' });
    await velociraptorCard.getByRole('link', { name: 'Подробнее' }).click();

    await expect(page).toHaveURL(/\/catalog\/txn:38564$/);
    await expect(page.getByRole('heading', { name: 'Velociraptor' })).toBeVisible();

    // Одно нажатие «Назад» возвращает к результатам поиска с тем же запросом
    await page.goBack();
    await expect(page).toHaveURL(/\/catalog\?q=raptor/);
    await expect(page.getByLabel(/Поиск динозавра/i)).toHaveValue('raptor');
    await expect(page.getByText('Velociraptor')).toBeVisible();

    // «Вперёд» снова открывает выбранного динозавра
    await page.goForward();
    await expect(page).toHaveURL(/\/catalog\/txn:38564$/);
    await expect(page.getByRole('heading', { name: 'Velociraptor' })).toBeVisible();

    // Возврат к поиску и ещё один «Назад» возвращает сразу в раздел игры (не побуквенно)
    await page.goBack();
    await expect(page).toHaveURL(/\/catalog\?q=raptor/);
    await page.goBack();
    await expect(page).toHaveURL(/\/(?:dino\/?)?$/);
    await expect(page.getByRole('link', { name: /🦖 Игра/i })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('сценарий 2: прямая ссылка на объект в чистой сессии и обновление страницы показывают нужный объект', async ({
    browser,
    baseURL,
  }) => {
    const cleanContext = await browser.newContext({ baseURL });
    await attachMockPartnerApi(cleanContext);
    const page = await cleanContext.newPage();

    try {
      await page.goto('./catalog/txn:38866');

      await expect(page.getByRole('heading', { name: 'Triceratops' })).toBeVisible();
      await expect(page.getByText(/Marsh 1889/i)).toBeVisible();
      await expect(page.getByText('Травоядный')).toBeVisible();
      await expect(page.getByText('Maastrichtian')).toBeVisible();
      await expect(page.getByText('Персонаж: Классический Дино')).toBeVisible();

      await page.reload();

      await expect(page.getByRole('heading', { name: 'Triceratops' })).toBeVisible();
      await expect(page.getByText(/Marsh 1889/i)).toBeVisible();
      await expect(page.getByText('Травоядный')).toBeVisible();
      await expect(page.getByText('Maastrichtian')).toBeVisible();
    } finally {
      await cleanContext.close();
    }
  });

  test('открытие ссылки на объект в новой вкладке оставляет исходную страницу на месте', async ({
    page,
    context,
  }) => {
    await page.goto('./catalog?category=Stegosauria');
    await expect(page.getByRole('button', { name: 'Стегозавры' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByText('Stegosaurus')).toBeVisible();

    const detailLink = page
      .locator('li', { hasText: 'Stegosaurus' })
      .getByRole('link', { name: 'Подробнее' });

    const [newPage] = await Promise.all([
      context.waitForEvent('page'),
      detailLink.click({ modifiers: ['ControlOrMeta'] }),
    ]);

    await newPage.waitForLoadState();
    await expect(newPage).toHaveURL(/\/catalog\/txn:38818$/);
    await expect(newPage.getByRole('heading', { name: 'Stegosaurus' })).toBeVisible();

    // Исходная вкладка осталась на отфильтрованном каталоге
    await expect(page).toHaveURL(/\/catalog\?category=Stegosauria/);
    await expect(page.getByText('Stegosaurus')).toBeVisible();
    await newPage.close();
  });

  test('обработка неизвестного адреса (404), удалённого объекта и временной ошибки загрузки с повтором', async ({
    page,
  }) => {
    // Неизвестный адрес
    await page.goto('./unknown-page-404');
    await expect(
      page.getByRole('heading', { name: /Такой страницы не существует/i }),
    ).toBeVisible();
    await page.getByRole('link', { name: /Открыть каталог динозавров/i }).click();
    await expect(page).toHaveURL(/\/catalog$/);
    await expect(page.getByText('Tyrannosaurus')).toBeVisible();

    // Старая ссылка на удалённый объект
    await page.goto('./catalog/txn:deleted-by-partner');
    await expect(page.getByRole('heading', { name: /Динозавр не найден/i })).toBeVisible();
    await expect(page.getByText(/удалён из каталога партнёра/i)).toBeVisible();
    await page.getByRole('link', { name: /Открыть каталог динозавров/i }).click();
    await expect(page).toHaveURL(/\/catalog$/);

    // Временная ошибка загрузки карточки объекта и повтор по тому же адресу
    let shouldFail = true;
    await page.route('**/data1.2/taxa/single.json*', async (route) => {
      if (shouldFail) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Temporary failure' }),
        });
        return;
      }
      await route.fallback();
    });

    await page.goto('./catalog/txn:38613');
    await expect(page.getByRole('alert')).toContainText(/HTTP 500/i);

    shouldFail = false;
    await page.getByRole('button', { name: /Повторить попытку/i }).click();
    await expect(page).toHaveURL(/\/catalog\/txn:38613$/);
    await expect(page.getByRole('heading', { name: 'Tyrannosaurus' })).toBeVisible();
  });
});
