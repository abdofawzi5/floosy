import { translate } from '../i18n/useT';
import { reviewStrings } from '../i18n/review';
import { checkDomain, checkRate, itemRows, type Ctx } from './reviewMissingView';
import type { ReviewGroup } from './reviewMissingData';
import type { SubscriptionLink } from '../types/domain';

const t: Ctx['t'] = (k, v) => translate(reviewStrings, 'en', k, v);
const ctx: Ctx = { t, lang: 'en', merchants: [] };
const link: SubscriptionLink = {
  id: 7, name: 'Acme Video', plan: 'Basic', amount: 120, currency: 'EGP', cycle: null, merchant_id: 'm-acme', category_id: null,
  next_renewal: null, app_domain: null, note: null, logo_data: null, logo_checked_at: null, updated_at: '2026-01-01T00:00:00Z',
};

test('a website row shows the app name and plan, with no charges button', () => {
  // Arrange
  const group: ReviewGroup = { case: 'B', items: [{ link }] };
  // Act
  const [row] = itemRows(group, ctx);
  // Assert
  expect(row).toEqual({ key: '7', title: 'Acme Video', meta: 'Basic', linkLogo: null, rowId: null, hasCharges: false });
});

test('a rate row shows the month and how many charges wait', () => {
  // Arrange
  const group: ReviewGroup = { case: 'G', items: [{ month: '2026-03', count: 2 }] };
  // Act
  const [row] = itemRows(group, ctx);
  // Assert
  expect(row?.meta).toBe('2 charges');
});

test('a website is trimmed and lowercased', () => {
  // Arrange / Act
  const r = checkDomain('  Acme.Example ', t);
  // Assert
  expect(r).toEqual({ value: 'acme.example' });
});

test('a website with a scheme is refused', () => {
  // Arrange / Act
  const r = checkDomain('https://acme.example', t);
  // Assert
  expect(r).toHaveProperty('error');
});

test('a rate with a comma is read as a number', () => {
  // Arrange / Act
  const r = checkRate('48,5', t);
  // Assert
  expect(r).toEqual({ value: 48.5 });
});

test('a zero rate is refused', () => {
  // Arrange / Act
  const r = checkRate('0', t);
  // Assert
  expect(r).toHaveProperty('error');
});
