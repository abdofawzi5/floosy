import { describe, expect, it } from 'vitest';
import { categoryItems, shareView, tagItems } from './overviewCategoryView';
import type { Category, Tag } from '../types/domain';

const cat = (id: string, extra: object = {}) => ({ id, name: id, name_ar: null, type: 'expense', icon: null, color: 1, color_hex: null, monthly_budget_egp: null, disabled: false, ...extra }) as unknown as Category;
const summary = [{ category_id: 'a', spent_egp: 300 }, { category_id: 'b', spent_egp: 100 }] as never;

describe('categoryItems', () => {
  it('largest first, over budget carries the overshoot in the shown currency', () => {
    // Arrange
    const cats = [cat('a', { monthly_budget_egp: 200 }), cat('b')];
    // Act
    const r = categoryItems(summary, cats, 'en', 0.5);
    // Assert
    expect(r.map((x) => [x.id, x.spent, x.state, x.diff])).toEqual([['a', 150, 'over', 50], ['b', 50, 'none', 0]]);
  });
});

describe('shareView', () => {
  it('percentages sum to 100', () => {
    // Arrange
    const items = categoryItems(summary, [cat('a'), cat('b')], 'en', 1);
    // Act
    const s = shareView(items, 'en');
    // Assert
    expect(s.slices.reduce((a, x) => a + x.p, 0)).toBe(100);
  });
});

describe('tagItems', () => {
  it('a purchase with two tags counts under both', () => {
    // Arrange
    const rows = [{ spend_amount: 40, category_id: 'a', tag_ids: ['t1', 't2'] }] as never;
    const tags = [{ id: 't1', name: 'One', name_ar: null, color: 2, color_hex: null, disabled: false }, { id: 't2', name: 'Two' }] as unknown as Tag[];
    // Act
    const r = tagItems(rows, [cat('a')], tags, 'en', 1);
    // Assert
    expect(r.map((x) => x.id).sort()).toEqual(['t1', 't2']);
  });

  it('a tagged xfer_out counts', () => {
    // Arrange
    const rows = [{ spend_amount: 40, category_id: 'xfer', tag_ids: ['t1'], kind: 'xfer_out' }] as never;
    // Act
    const r = tagItems(rows, [cat('xfer', { type: 'transfer' })], [{ id: 't1', name: 'One' }] as unknown as Tag[], 'en', 1);
    // Assert
    expect(r.map((x) => x.spent)).toEqual([40]);
  });
});
