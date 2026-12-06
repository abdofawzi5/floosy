import { handTags, hasChanged, signedAmountEgp, snapshotOf, toggledTag, undoPlan, type RowPatch } from './checkinCard';

const row = (over: Partial<RowPatch> = {}): RowPatch => ({ category_id: 'food', category_override: null, tag_ids: ['t1', 't2'], inherited_tag_ids: ['t2'], worth_it: null, ...over });

describe('checkin card helpers', () => {
  test('hand tags leave out inherited ones', () => {
    // Arrange
    const r = row();
    // Act
    const tags = handTags(r);
    // Assert
    expect([...tags]).toEqual(['t1']);
  });

  test('an untouched row is not changed', () => {
    // Arrange
    const r = row();
    // Act
    const changed = hasChanged(snapshotOf(r), r);
    // Assert
    expect(changed).toBe(false);
  });

  test('a new category override counts as changed', () => {
    // Arrange
    const snap = snapshotOf(row());
    // Act
    const changed = hasChanged(snap, row({ category_override: 'fun' }));
    // Assert
    expect(changed).toBe(true);
  });

  test('undo puts back the override, the rating and the tags', () => {
    // Arrange
    const snap = snapshotOf(row());
    const now = row({ category_override: 'fun', worth_it: false, tag_ids: ['t2', 't3'] });
    // Act
    const plan = undoPlan(snap, now);
    // Assert
    expect(plan).toEqual({ fields: { category_override: null, worth_it: null }, addTags: ['t1'], removeTags: ['t3'] });
  });

  test('toggledTag finds the added tag', () => {
    // Arrange
    const prev = new Set(['a']);
    // Act
    const k = toggledTag(prev, new Set(['a', 'b']));
    // Assert
    expect(k).toEqual({ id: 'b', on: true });
  });

  test('toggledTag finds the removed tag', () => {
    // Arrange
    const prev = new Set(['a', 'b']);
    // Act
    const k = toggledTag(prev, new Set(['a']));
    // Assert
    expect(k).toEqual({ id: 'b', on: false });
  });

  test('a refund counts against the week', () => {
    // Arrange
    const r = { kind: 'refund', amount: 20, amount_egp: 20 };
    // Act
    const v = signedAmountEgp(r);
    // Assert
    expect(v).toBe(-20);
  });
});
