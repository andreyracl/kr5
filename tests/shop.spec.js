import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';

const route = async (page, path = '') => {
  await page.goto('/#/' + path);
  await page.waitForFunction(
    (path) => location.hash === '#/' + path && document.title.endsWith('— Ресток'),
    path,
  );
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
  await expect(page.locator('main')).toBeVisible();
};
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const field = (page, name) => page.locator('[name="' + name + '"]');
const catalogAdd = async (page, index = 0) => page.locator('.card .button').nth(index).click();
const cart = async (page) => page.locator('.basket').click();
const customer = async (page) => {
  await field(page, 'name').fill('Андрей');
  await field(page, 'email').fill('andrey@example.org');
  await field(page, 'phone').fill('+7 999 123-45-67');
};
const schedule = async (page) => {
  const date = field(page, 'date');
  await date.fill(await date.getAttribute('min'));
  await field(page, 'time').selectOption({ index: 1 });
  await field(page, 'agree').check();
};
let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.route('https://yandex.ru/**', (r) => r.fulfill({ body: '', contentType: 'text/html' }));
});
test.afterEach(() => expect(errors).toEqual([]));

test('Поиск по нескольким словам с опечаткой, фильтры, сортировка и сброс', async ({ page }) => {
  await route(page, 'catalog');
  const search = page.getByRole('searchbox');
  const cards = page.locator('.card');
  await search.fill('iphne 128');
  await expect(cards).toHaveCount(10);
  await btn(page, 'Найти').click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('iPhone 13');
  await search.fill('айфон 128');
  await search.press('Enter');
  await expect(cards).toHaveCount(1);
  await search.fill('Телевизор');
  await search.press('Enter');
  await expect(page.locator('.empty')).toBeVisible();
  await btn(page, 'Сбросить').click();
  await field(page, 'category').selectOption({ label: 'Смартфоны' });
  await expect(cards).toHaveCount(3);
  await field(page, 'stock').check();
  await field(page, 'sort').selectOption('asc');
  await expect(cards.first()).toContainText('Samsung');
  await field(page, 'maxPrice').fill('30000');
  await expect(cards).toHaveCount(1);
  await field(page, 'condition').selectOption({ label: 'Отличное' });
  await expect(cards).toHaveCount(0);
});
test('Избранное сохраняется при перезагрузке', async ({ page }) => {
  await route(page, 'catalog');
  await page.locator('.favorite').first().click();
  await page.locator('.tools a[href="#/favorites"]').click();
  await page.reload();
  await expect(page.locator('.card')).toHaveCount(1);
  await page.locator('.favorite').click();
  await expect(page.locator('.empty')).toBeVisible();
});
test('Корзина, суммы, счётчик, диапазон 1–20, удаление', async ({ page }) => {
  await route(page, 'catalog');
  await catalogAdd(page);
  await catalogAdd(page, 1);
  await expect(page.locator('.basket b')).toHaveText('2');
  await cart(page);
  const total = page.locator('.total strong');
  await expect(total).toHaveText('63 800 ₽');
  await page.getByLabel('Удалить — Samsung Galaxy S22').click();
  await expect(total).toHaveText('36 900 ₽');
  await expect(page.getByLabel('Уменьшить — iPhone 13')).toBeDisabled();
  await page.getByLabel('Увеличить — iPhone 13').click();
  await page.reload();
  await expect(total).toHaveText('73 800 ₽');
  const n = page.getByRole('spinbutton');
  await n.fill('27');
  await n.blur();
  await expect(n).toHaveValue('20');
  await expect(page.getByLabel('Увеличить — iPhone 13')).toBeDisabled();
  await n.fill('0');
  await n.blur();
  await expect(n).toHaveValue('1');
  await page.getByLabel('Удалить — iPhone 13').click();
  await expect(page.locator('.empty')).toHaveText(/Корзина пуста/);
});
test('Промокоды, замена, порог скидки и пересчёт', async ({ page }) => {
  await route(page, 'catalog');
  await catalogAdd(page);
  await cart(page);
  const apply = async (code) => {
    await page.locator('#promo').fill(code);
    await btn(page, 'Применить').click();
  };
  const total = page.locator('.total strong');
  await apply('TECH15');
  await expect(page.locator('.promo')).toContainText('50 000');
  await apply(' restok10 ');
  await expect(total).toHaveText('33 210 ₽');
  await apply('Неизвестный');
  await expect(page.getByRole('alert')).toContainText('Такого промокода нет');
  await expect(total).toHaveText('33 210 ₽');
  await page.locator('.stepper button').last().click();
  await apply('TECH15');
  await expect(total).toHaveText('62 730 ₽');
  await page.locator('.stepper button').first().click();
  await expect(total).toHaveText('36 900 ₽');
  await page.locator('.stepper button').last().click();
  await expect(total).toHaveText('62 730 ₽');
  await btn(page, 'Удалить TECH15').click();
  await expect(total).toHaveText('73 800 ₽');
});
test('Очистка с подтверждением, пустая корзина и недоступный товар', async ({ page }) => {
  await route(page, 'catalog');
  await expect(page.locator('.card .button').last()).toBeDisabled();
  await catalogAdd(page);
  await cart(page);
  await btn(page, 'Очистить корзину').click();
  await btn(page, 'Отмена').click();
  await expect(page.locator('.line')).toHaveCount(1);
  await btn(page, 'Очистить корзину').click();
  await btn(page, 'Очистить').click();
  await route(page, 'checkout');
  await expect(page.locator('.empty')).toContainText('Корзина пуста');
  await route(page, 'checkout?buy=redmi-note');
  await expect(page.locator('.empty')).toContainText('недоступен');
});
test('Профиль, ошибки, фокус, автозаполнение', async ({ page }) => {
  await route(page, 'profile');
  await btn(page, 'Редактировать').click();
  await btn(page, 'Сохранить профиль').click();
  await expect(page.locator('.errors')).toBeFocused();
  await page.locator('.errors button').first().click();
  await expect(field(page, 'name')).toBeFocused();
  await customer(page);
  await btn(page, 'Сохранить профиль').click();
  await expect(page.locator('.toast')).toContainText('Профиль сохранён');
  await page.reload();
  await route(page, 'checkout?buy=iphone-13');
  await expect(field(page, 'name')).toHaveValue('Андрей');
  await expect(field(page, 'email')).toHaveValue('andrey@example.org');
});
test('Оформление, проверка полей, история, комментарий, повтор по актуальной цене', async ({ page }) => {
  await route(page, 'catalog');
  await catalogAdd(page);
  await cart(page);
  await page.locator('#promo').fill('RESTOK10');
  await btn(page, 'Применить').click();
  await page.getByText('Оформить заказ', { exact: true }).click();
  const submit = btn(page, 'Подтвердить заказ');
  await submit.click();
  await expect(page.locator('.errors')).toBeFocused();
  await expect(page.locator('.error')).toHaveCount(6);
  await customer(page);
  await field(page, 'delivery').selectOption('courier');
  await field(page, 'payment').selectOption('sbp');
  await expect(page.getByText(/отсканируйте QR-код/)).toBeVisible();
  await schedule(page);
  await submit.click();
  await expect(page.locator('#address-error')).toBeVisible();
  await field(page, 'address').fill('Москва, ул. Тестовая, 1');
  const comment = '<img src=x onerror=alert(1)>';
  await field(page, 'comment').fill(comment);
  await submit.click();
  await expect(page.locator('.success')).toContainText('33 210 ₽');
  await expect(page.locator('.basket b')).toHaveCount(0);
  await page.getByText('История заказов', { exact: true }).click();
  await page.reload();
  await expect(page.locator('.order')).toContainText(comment);
  await expect(page.locator('.order img')).toHaveCount(0);
  await expect(page.locator('.order')).toContainText('RESTOK10');
  await expect(page.locator('.order')).toContainText('33 210 ₽');
  await btn(page, 'Повторить заказ').click();
  await expect(page.locator('.total strong')).toHaveText('36 900 ₽');
});
test('Прямая покупка, сдача и сохранение остальной корзины', async ({ page }) => {
  await route(page, 'catalog');
  await catalogAdd(page, 1);
  await page.locator('.product-link').first().click();
  await page.getByText('Купить сейчас').click();
  await customer(page);
  await schedule(page);
  await field(page, 'payment').selectOption('cash');
  await field(page, 'cash').fill('30000');
  await btn(page, 'Подтвердить заказ').click();
  await expect(page.locator('#cash-error')).toBeVisible();
  await field(page, 'cash').fill('40000');
  await expect(page.getByText('Сдача 3 100 ₽')).toBeVisible();
  await btn(page, 'Подтвердить заказ').click();
  await expect(page.locator('.success')).toBeVisible();
  await cart(page);
  await expect(page.locator('.line')).toContainText('Samsung');
  await expect(page.locator('.total strong')).toHaveText('26 900 ₽');
});
test('Темы и уменьшение движения', async ({ page }) => {
  await route(page);
  await btn(page, 'Включить светлую тему').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await btn(page, 'Включить тёмную тему').click();
  expect(await page.locator('body').evaluate((el) => getComputedStyle(el).transitionDuration)).toBe(
    '0s',
  );
});
test('Повреждённое и заблокированное хранилище', async ({ page }) => {
  await route(page);
  await page.evaluate(() =>
    localStorage.setItem(
      'restok:kr5:v1',
      JSON.stringify({
        cart: [null, { id: 'bad' }, { id: 'iphone-13', quantity: 250 }],
        orders: [{}],
        favorites: ['bad'],
        promo: {},
      }),
    ),
  );
  await page.reload();
  await cart(page);
  await expect(page.getByRole('spinbutton')).toHaveValue('20');
  await page.evaluate(() => localStorage.setItem('restok:kr5:v1', '{'));
  await page.reload();
  await expect(page.locator('.empty')).toBeVisible();
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('disabled');
      },
    }),
  );
  await page.reload();
  await expect(page.locator('.warning')).toBeVisible();
  await route(page, 'catalog');
  await catalogAdd(page);
  await cart(page);
  await expect(page.locator('.line')).toHaveCount(1);
});
test('Мобильная навигация и корзина', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await route(page);
  await page.locator('nav').getByText('Каталог').click();
  await catalogAdd(page);
  await cart(page);
  await expect(page.locator('.total strong')).toHaveText('36 900 ₽');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
test('Адаптивность десяти страниц на пяти ширинах и снимки интерфейса', async ({ page }) => {
  test.setTimeout(120000);
  mkdirSync('reports', { recursive: true });
  const checks = [];
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await route(page, 'catalog');
  await catalogAdd(page);
  await cart(page);
  await page.getByText('Оформить заказ', { exact: true }).click();
  await customer(page);
  await schedule(page);
  await btn(page, 'Подтвердить заказ').click();
  await expect(page.locator('.success')).toBeVisible();
  await route(page, 'catalog');
  await catalogAdd(page);
  await catalogAdd(page, 1);
  await page.reload();
  for (const width of [360, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      '',
      'catalog',
      'product/iphone-13',
      'cart',
      'checkout',
      'favorites',
      'profile',
      'orders',
      'about',
      'contacts',
    ]) {
      await route(page, path);
      await expect(page.locator('main h1')).toBeVisible();
      const info = await page.evaluate(async () => {
        await document.fonts.ready;
        const images = Array.from(document.images);
        await Promise.all(
          images.map((img) => {
            img.loading = 'eager';
            return img.decode().catch(() => {});
          }),
        );
        return {
          route: location.hash,
          scrollWidth: document.documentElement.scrollWidth,
          brokenImages: images.filter((img) => !img.naturalWidth).length,
          missingAlt: images.filter(
            (img) => !img.hasAttribute('alt') || (!img.alt && !img.closest('.brand')),
          ).length,
          headings: document.querySelectorAll('h1').length,
        };
      });
      checks.push({ width, ...info });
      if (
        (width === 1440 && ['', 'catalog', 'cart', 'checkout'].includes(path)) ||
        (width === 360 && path === 'catalog')
      ) {
        if (path === 'checkout') {
          for (const name of ['name', 'email', 'phone']) await field(page, name).fill('');
        }
        await page.screenshot({
          path:
            'reports/react-' + (path || 'home') + '-' + (width === 360 ? 'mobile' : 'desktop') + '.jpg',
          type: 'jpeg',
          quality: 88,
          fullPage: true,
        });
      }
    }
  }
  await route(page, 'catalog');
  await btn(page, 'Включить светлую тему').click();
  await page.screenshot({
    path: 'reports/react-catalog-light.jpg',
    type: 'jpeg',
    quality: 88,
    fullPage: true,
  });
  writeFileSync('reports/responsive-check.json', JSON.stringify({ checks }, null, 2));
  expect(
    checks.filter((c) => c.width < c.scrollWidth || c.brokenImages || c.missingAlt || c.headings !== 1),
  ).toEqual([]);
});

test('Подвал — значки, ссылка на карту и электронная почта', async ({ page }) => {
  await route(page);
  const contacts = page.locator('footer .footer-contacts');
  await expect(contacts.locator('svg[aria-hidden="true"]')).toHaveCount(3);
  await expect(contacts.locator('p')).toContainText('Ежедневно с 10:00 до 20:00');
  await expect(contacts.getByText('restok@shop.ru')).toBeVisible();
  await expect(contacts.locator('a[href^="mailto:"]')).toHaveAttribute('href', 'mailto:restok@shop.ru');
  await contacts.getByText('Москва, просп. Вернадского, 113').click();
  await expect(page.locator('main h1')).toHaveText('Контакты');
  await expect(page.locator('main iframe')).toHaveAttribute('src', /yandex\.ru\/map-widget/);
});

test('Закрепление шапки и фильтров, кнопка «Наверх» и мобильная панель', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: width === 390 ? 'reduce' : 'no-preference' });
    await route(page, 'catalog');
    const up = btn(page, 'Наверх');
    await expect(up).toBeHidden();
    await expect(page.locator('footer button')).toHaveCount(0);
    await page.evaluate(() => window.scrollTo(0, 650));
    await expect(up).toBeVisible();
    await expect
      .poll(async () => page.locator('header').evaluate((el) => el.getBoundingClientRect().top))
      .toBe(0);
    await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished)));
    const gap = await page.evaluate(
      () =>
        document.querySelector('.filters').getBoundingClientRect().top -
        document.querySelector('header').getBoundingClientRect().bottom,
    );
    expect(gap).toBeGreaterThanOrEqual(-1);
    expect(gap).toBeLessThanOrEqual(17);
    const pos = await up.boundingBox();
    expect(pos.x).toBeGreaterThan(width - 90);
    expect(pos.y).toBeGreaterThan(710);
    await up.click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(up).toBeHidden();
    if (width === 390) {
      await page.evaluate(() => window.scrollTo(0, 700));
      await page.locator('.filter-toggle').click();
      await field(page, 'category').selectOption({ label: 'Ноутбуки' });
      await page.locator('.show-results').click();
      await expect(page.locator('.card')).toHaveCount(2);
      await expect(page.locator('.filter-toggle')).toHaveAttribute('aria-expanded', 'false');
      await btn(page, 'Сбросить').click();
      await expect(page.locator('.card')).toHaveCount(10);
    }
  }
});
test('Личный кабинет — адрес, отмена изменений, счётчики и детали заказа', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await route(page, 'profile');
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: 'reports/react-profile-' + (width === 390 ? 'mobile' : 'desktop') + '.jpg',
      type: 'jpeg',
      quality: 90,
      fullPage: true,
    });
  }
  await btn(page, 'Редактировать').click();
  await customer(page);
  await field(page, 'address').fill('Тестовая ул., 11');
  await btn(page, 'Сохранить профиль').click();
  await page.reload();
  await expect(page.locator('.avatar')).toHaveText('А');
  await btn(page, 'Редактировать').click();
  await field(page, 'name').fill('Иван');
  await btn(page, 'Отмена').click();
  await expect(page.locator('.identity strong')).toHaveText('Андрей');
  await route(page, 'catalog');
  await page.locator('.favorite').first().click();
  await catalogAdd(page);
  await route(page, 'checkout?buy=iphone-13');
  await field(page, 'delivery').selectOption('courier');
  await expect(field(page, 'address')).toHaveValue('Тестовая ул., 11');
  await field(page, 'delivery').selectOption('pickup');
  await schedule(page);
  await btn(page, 'Подтвердить заказ').click();
  await expect(page.locator('.success')).toBeVisible();
  await route(page, 'profile');
  await expect(page.locator('.personal-data')).toContainText('Тестовая ул., 11');
  await expect(page.locator('.account-links a span')).toHaveText(['1', '1', '1']);
  await page.locator('.recent-row').click();
  await expect(page.locator('h1')).toHaveText('Детали заказа');
  await expect(page.locator('.total strong')).toHaveText('36 900 ₽');
});
