import { test, expect, type Page } from '@playwright/test';

// The preview is dev-only, so these tests use the dev server (see playwright.config.ts).
test.use({ baseURL: 'http://127.0.0.1:5174' });

const open = async (page: Page) => {
  await page.goto('/#theme-preview');
  await page.getByRole('heading', { name: 'Shared components' }).waitFor();
};

const useArabic = (page: Page) => page.getByRole('switch', { name: 'Arabic (RTL)' }).click();

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
};

test('every visible button, tab and option is at least 44px high', async ({ page }) => {
  // Arrange
  await open(page);
  await page.getByRole('combobox', { name: 'Category' }).press('ArrowDown');
  await page.getByRole('option').first().waitFor();

  // Act
  const tooShort = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, [role=tab], [role=option]')]
      .filter((el) => el.getClientRects().length > 0 && !el.closest('[aria-hidden=true]'))
      // A chip is 32px to the eye; its 44px hit area is a ::after (checked in the chip test below).
      .filter((el) => !el.classList.contains('MuiChip-root'))
      // A chip's X button is 20px with a 44px ::after (edge clicks checked in tx-inherited-tag-remove.spec.ts).
      .filter((el) => !el.classList.contains('MuiChip-deleteIcon'))
      // BarChart's per-bar options are visually hidden (sr-only) screen-reader stand-ins; the chart itself is the target.
      .filter((el) => !el.classList.contains('sr-only'))
      .map((el) => ({ el, h: el.getBoundingClientRect().height }))
      .filter(({ h }) => h < 44)
      .map(({ el, h }) => `${el.tagName} "${(el.getAttribute("aria-label") || el.closest("label")?.textContent || el.textContent || "").trim().slice(0, 30)}" ${Math.round(h)}px`),
  );

  // Assert
  expect(tooShort).toEqual([]);
});

test('switching to Arabic sets dir=rtl on the page', async ({ page }) => {
  // Arrange
  await open(page);

  // Act
  await useArabic(page);

  // Assert
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('Esc closes AppDialog and focus returns to the button that opened it', async ({ page }) => {
  // Arrange
  await open(page);
  const opener = page.getByRole('button', { name: 'Open app dialog' });
  await opener.click();
  await page.getByRole('dialog').waitFor();

  // Act
  await page.keyboard.press('Escape');

  // Assert
  await expect(opener).toBeFocused();
});

test('Tab from the switch reaches the Combobox', async ({ page }) => {
  // Arrange
  await open(page);
  await page.getByRole('switch', { name: 'Notify me' }).focus();

  // Act
  await page.keyboard.press('Tab');

  // Assert
  await expect(page.getByRole('combobox', { name: 'Category' })).toBeFocused();
});

test('ArrowDown opens the Combobox list', async ({ page }) => {
  // Arrange
  await open(page);
  const combobox = page.getByRole('combobox', { name: 'Category' });
  await combobox.focus();

  // Act
  await page.keyboard.press('ArrowDown');

  // Assert
  await expect(page.getByRole('listbox', { name: 'Category' })).toBeVisible();
});

test('ArrowRight moves the selected bar to the next one', async ({ page }) => {
  // Arrange
  await open(page);
  const chart = page.getByRole('listbox', { name: 'Spending bars' });
  await chart.focus();

  // Act
  await page.keyboard.press('ArrowRight');

  // Assert
  await expect(page.getByText('Week 2 ·')).toBeVisible();
});

test('the preview logs no console errors in English', async ({ page }) => {
  // Arrange
  const errors = errorsOf(page);

  // Act
  await open(page);

  // Assert
  expect(errors).toEqual([]);
});

test('the preview logs no console errors in Arabic', async ({ page }) => {
  // Arrange
  const errors = errorsOf(page);
  await open(page);

  // Act
  await useArabic(page);
  await page.locator('html[dir=rtl]').waitFor();

  // Assert
  expect(errors).toEqual([]);
});

test('a clickable chip has a 44px hit area', async ({ page }) => {
  // Arrange
  await open(page);

  // Act
  const heights = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.MuiChip-clickable')].map((el) => parseFloat(getComputedStyle(el, '::after').height)),
  );

  // Assert
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
});
