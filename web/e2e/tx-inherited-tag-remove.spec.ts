import { test, expect, type Locator, type Page } from '@playwright/test';
import { openSignedIn } from './support/app';
import { watchWrites } from './support/writes';
import { txAccounts, txCategories, txRows } from './fixtures/transactions';

test.use({ colorScheme: 'light' });

// Made-up tags. Long names so the inherited chips wrap on a narrow screen.
const tag = (id: string, name: string, name_ar: string) => ({ id, name, name_ar, color: 3, color_hex: null, disabled: false, created_at: '2026-01-01T00:00:00Z' });
const tags = [
  tag('t1', 'Sample trip alpha', 'رحلة تجريبية ألف'), tag('t2', 'Sample trip bravo', 'رحلة تجريبية باء'), tag('t3', 'Sample trip charlie', 'رحلة تجريبية جيم'),
  tag('t4', 'Sample trip delta', 'رحلة تجريبية دال'), tag('t5', 'Sample trip echo', 'رحلة تجريبية هاء'),
];
const IDS = tags.map((x) => x.id);
const byId = (a: string, b: string) => IDS.indexOf(a) - IDS.indexOf(b);

// Fresh row per test: the request listener moves ids between the two lists like the view would after a write.
const rowWith = (inherited: string[], excluded: string[], reviewed = false) => ({ ...txRows[0], reviewed, tag_ids: [...inherited], inherited_tag_ids: [...inherited], excluded_tag_ids: [...excluded] });

type Row = ReturnType<typeof rowWith>;
type Call = { method: string; table: string; tagId: string | null };

/** Opens the dialog of a row with inherited tags. `calls` lists every write to the exclusions table; nothing reaches a real database. */
async function open(page: Page, row: Row, { lang = 'en', width = 360 }: { lang?: 'en' | 'ar'; width?: number } = {}) {
  const calls: Call[] = [];
  page.on('request', (r) => {
    const table = new URL(r.url()).pathname.split('/').pop() ?? '';
    if (table !== 'transaction_tag_exclusions' || r.method() === 'OPTIONS') return;
    const tagId = r.method() === 'POST' ? (r.postDataJSON() as { tag_id: string }).tag_id : (decodeURIComponent(r.url()).match(/tag_id=eq\.([^&]+)/)?.[1] ?? null);
    calls.push({ method: r.method(), table, tagId });
    if (!tagId) return;
    if (r.method() === 'POST') { row.inherited_tag_ids = row.inherited_tag_ids.filter((x) => x !== tagId); row.excluded_tag_ids = [...row.excluded_tag_ids, tagId].sort(byId); }
    else { row.excluded_tag_ids = row.excluded_tag_ids.filter((x) => x !== tagId); row.inherited_tag_ids = [...row.inherited_tag_ids, tagId].sort(byId); }
  });
  await page.setViewportSize({ width, height: 900 });
  await page.addInitScript((l) => localStorage.setItem('floosy.lang', l), lang);
  await openSignedIn(page, { tables: { v_transactions: [row], v_accounts: txAccounts, categories: txCategories, tags, transaction_tags: [] }, hash: '#transactions' });
  await watchWrites(page);
  await page.getByRole('button', { name: /Sample Cafe/ }).click();
  await page.locator('[data-tag]').first().waitFor();
  return calls;
}

// The X is a real button named by its label (EN names; AR names are built from the same ids).
const NAMES: Record<'en' | 'ar', Record<string, string>> = { en: Object.fromEntries(tags.map((g) => [g.id, g.name])), ar: Object.fromEntries(tags.map((g) => [g.id, g.name_ar])) };
const x = (page: Page, id: string, lang: 'en' | 'ar' = 'en') => page.getByRole('button', { name: lang === 'ar' ? `أزل الوسم ${NAMES.ar[id]} من هذه العملية` : `Remove tag ${NAMES.en[id]} from this transaction` });
const boxOf = async (l: Locator) => { const b = await l.boundingBox(); if (!b) throw new Error('not visible'); return b; };
const order = (page: Page) => page.locator('[data-tag]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tag')));

test('removing an inherited tag sends one exclusion insert for that tag', async ({ page }) => {
  // Arrange
  const calls = await open(page, rowWith(['t1'], []));

  // Act
  await page.getByRole('button', { name: 'Remove tag Sample trip alpha from this transaction' }).click();
  await page.getByRole('button', { name: 'Restore tag Sample trip alpha' }).waitFor();

  // Assert
  expect(calls).toEqual([{ method: 'POST', table: 'transaction_tag_exclusions', tagId: 't1' }]);
});

test('a removed tag shows as Removed with a Restore button', async ({ page }) => {
  // Arrange
  await open(page, rowWith(['t1'], []));

  // Act
  await page.getByRole('button', { name: 'Remove tag Sample trip alpha from this transaction' }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Restore tag Sample trip alpha' })).toBeVisible();
});

test('a removed tag no longer has its X', async ({ page }) => {
  // Arrange
  await open(page, rowWith(['t1'], []));

  // Act
  await page.getByRole('button', { name: 'Remove tag Sample trip alpha from this transaction' }).click();
  await page.getByRole('button', { name: 'Restore tag Sample trip alpha' }).waitFor();

  // Assert
  await expect(page.getByRole('button', { name: 'Remove tag Sample trip alpha from this transaction' })).toHaveCount(0);
});

test('Restore sends one exclusion delete for that tag', async ({ page }) => {
  // Arrange
  const calls = await open(page, rowWith([], ['t1']));

  // Act
  await page.getByRole('button', { name: 'Restore tag Sample trip alpha' }).click();
  await page.getByRole('button', { name: 'Remove tag Sample trip alpha from this transaction' }).waitFor();

  // Assert
  expect(calls).toEqual([{ method: 'DELETE', table: 'transaction_tag_exclusions', tagId: 't1' }]);
});

test('Restore brings the chip back with its X', async ({ page }) => {
  // Arrange
  await open(page, rowWith([], ['t1']));

  // Act
  await page.getByRole('button', { name: 'Restore tag Sample trip alpha' }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Remove tag Sample trip alpha from this transaction' })).toBeVisible();
});

test('removing one tag leaves the others with their X', async ({ page }) => {
  // Arrange
  await open(page, rowWith(['t1', 't2'], []));

  // Act
  await page.getByRole('button', { name: 'Remove tag Sample trip alpha from this transaction' }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Remove tag Sample trip bravo from this transaction' })).toBeVisible();
});

test('a failed exclusion write shows the error with Retry', async ({ page }) => {
  // Arrange
  await open(page, rowWith(['t1'], []));
  await page.route('**/rest/v1/transaction_tag_exclusions*', (route) => route.request().method() === 'POST' ? route.fulfill({ status: 500, json: { message: 'boom' }, headers: { 'access-control-allow-origin': '*' } }) : route.fallback());

  // Act
  await page.getByRole('button', { name: 'Remove tag Sample trip alpha from this transaction' }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('focus stays on the same chip after remove (on its Restore button)', async ({ page }) => {
  // Arrange
  await open(page, rowWith(['t1', 't2'], []));

  // Act
  await page.getByRole('button', { name: 'Remove tag Sample trip bravo from this transaction' }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Restore tag Sample trip bravo' })).toBeFocused();
});

test('focus returns to the same chip after Restore', async ({ page }) => {
  // Arrange
  await open(page, rowWith(['t1'], ['t2']));

  // Act
  await page.getByRole('button', { name: 'Restore tag Sample trip bravo' }).click();

  // Assert
  await expect(x(page, 't2')).toBeFocused();
});

test('on a reviewed transaction the X is disabled', async ({ page }) => {
  // Arrange
  await open(page, rowWith(['t1'], [], true));

  // Act
  const remove = x(page, 't1');

  // Assert
  await expect(remove).toBeDisabled();
});

test('on a reviewed transaction the X sends nothing when clicked', async ({ page }) => {
  // Arrange
  const calls = await open(page, rowWith(['t1'], [], true));

  // Act
  await x(page, 't1').dispatchEvent('click');
  await page.getByText('Reviewed and locked').waitFor();

  // Assert
  expect(calls).toEqual([]);
});

test('on a reviewed transaction Restore is disabled', async ({ page }) => {
  // Arrange
  await open(page, rowWith([], ['t1'], true));

  // Act
  const restore = page.getByRole('button', { name: 'Restore tag Sample trip alpha' });

  // Assert
  await expect(restore).toBeDisabled();
});

test('Tab from the tag toggles reaches the first X', async ({ page }) => {
  // Arrange
  await open(page, rowWith(['t1', 't2'], []));
  await page.getByRole('group', { name: 'Tags' }).getByRole('button').last().focus();

  // Act
  await page.keyboard.press('Tab');

  // Assert
  await expect(x(page, 't1')).toBeFocused();
});

test('Enter on the focused X removes that tag', async ({ page }) => {
  // Arrange
  const calls = await open(page, rowWith(['t1', 't2'], []));
  await x(page, 't2').focus();

  // Act
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Restore tag Sample trip bravo' }).waitFor();

  // Assert
  expect(calls.map((c) => c.tagId)).toEqual(['t2']);
});

test('Space on the focused X removes that tag', async ({ page }) => {
  // Arrange
  const calls = await open(page, rowWith(['t1', 't2'], []));
  await x(page, 't2').focus();

  // Act
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: 'Restore tag Sample trip bravo' }).waitFor();

  // Assert
  expect(calls.map((c) => c.tagId)).toEqual(['t2']);
});

test('a removed chip keeps its place in the list', async ({ page }) => {
  // Arrange
  await open(page, rowWith(['t1', 't2', 't3'], []));

  // Act
  await x(page, 't2').click();
  await page.getByRole('button', { name: 'Restore tag Sample trip bravo' }).waitFor();

  // Assert
  expect(await order(page)).toEqual(['t1', 't2', 't3']);
});

test('remove, restore, remove again keeps focus on the same chip', async ({ page }) => {
  // Arrange
  await open(page, rowWith(['t1', 't2'], []));
  await x(page, 't2').click();
  await page.getByRole('button', { name: 'Restore tag Sample trip bravo' }).click();
  await x(page, 't2').waitFor();

  // Act
  await x(page, 't2').click();

  // Assert
  await expect(page.getByRole('button', { name: 'Restore tag Sample trip bravo' })).toBeFocused();
});

// The X is 20px with an invisible 44px touch square; chips wrap on a narrow screen. A click at the edge of the
// square must remove this chip's tag, never a neighbour's.
for (const lang of ['en', 'ar'] as const) {
  test(`${lang}: the tag chips wrap onto more than one row`, async ({ page }) => {
    // Arrange
    await open(page, rowWith(IDS, []), { lang });

    // Act
    const tops = await Promise.all(IDS.map(async (id) => Math.round((await boxOf(x(page, id, lang))).y)));

    // Assert
    expect(new Set(tops).size).toBeGreaterThan(1);
  });

  for (const id of IDS) {
    for (const [name, dx, dy] of [['far side', 1, 0], ['below', 0, 1], ['below, far corner', 1, 1], ['above', 0, -1], ['near side', -1, 0]] as const) {
      test(`${lang}: a click at the ${name} edge of the X of ${id} removes only ${id}`, async ({ page }) => {
        // Arrange
        const calls = await open(page, rowWith(IDS, []), { lang });
        await x(page, id, lang).scrollIntoViewIfNeeded();
        const box = await boxOf(x(page, id, lang));
        // Inline end is right in LTR, left in RTL; 21px from the icon centre is inside the 44px square.
        const sign = { en: 1, ar: -1 }[lang];

        // Act
        await page.mouse.click(box.x + box.width / 2 + dx * sign * 21, box.y + box.height / 2 + dy * 21);
        await page.getByRole('button', { name: /^(Restore tag|استعد الوسم)/ }).first().waitFor();

        // Assert
        expect(calls.map((c) => c.tagId)).toEqual([id]);
      });
    }
  }
}

// The Report's "Transfers out" bar opens Transactions with category=transfer_out; the list must filter by it.
test('Transactions accepts category=transfer_out and filters the list by it', async ({ page }) => {
  // Arrange
  const asked = page.waitForRequest((r) => r.url().includes('/rest/v1/v_transactions') && decodeURIComponent(r.url()).includes('category_id=eq.transfer_out'));

  // Act
  await openSignedIn(page, { tables: { v_transactions: [txRows[0]], v_accounts: txAccounts, categories: txCategories }, hash: '#transactions?category=transfer_out' });

  // Assert
  expect((await asked).url()).toContain('category_id');
});
