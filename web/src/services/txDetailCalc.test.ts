import { describe, expect, it } from 'vitest';
import { changedTag, parseDetailId, groupRanges, handTags, tagSource, parseRate, ratePreview, saveRecord, subStart, suggestedTag, rowTagIds } from './txDetailCalc';

const base = { cat: '', note: ' hi ', sub: null, subStart: '', rate: null };

describe('txDetailCalc', () => {
  it('parseRate rejects zero', () => {
    // Arrange / Act
    const r = parseRate('0');
    // Assert
    expect(r).toBeNull();
  });

  it('parseRate rejects more than 8 decimals', () => {
    // Arrange / Act
    const r = parseRate('1.123456789');
    // Assert
    expect(r).toBeNull();
  });

  it('ratePreview rounds to 2 decimals', () => {
    // Arrange / Act
    const a = ratePreview(10.5, '30.555');
    // Assert
    expect(a).toBe(320.83);
  });

  it('saveRecord clears an Automatic category and trims the note', () => {
    // Arrange / Act
    const rec = saveRecord(base);
    // Assert
    expect(rec).toEqual({ category_override: null, note: 'hi' });
  });

  it('saveRecord sends a hand pick as manual with the numeric id', () => {
    // Arrange / Act
    const rec = saveRecord({ ...base, sub: '7' });
    // Assert
    expect(rec).toMatchObject({ subscription_link_source: 'manual', subscription_link_id: 7 });
  });

  it('saveRecord sends Automatic as auto without touching the link id', () => {
    // Arrange / Act
    const rec = saveRecord({ ...base, sub: '', subStart: '-' });
    // Assert
    expect(rec).not.toHaveProperty('subscription_link_id');
  });

  it('saveRecord sends "not a subscription" as manual with a null link', () => {
    // Arrange / Act
    const rec = saveRecord({ ...base, sub: '-' });
    // Assert
    expect(rec).toMatchObject({ subscription_link_source: 'manual', subscription_link_id: null });
  });

  it('saveRecord skips an unchanged subscription', () => {
    // Arrange / Act
    const rec = saveRecord({ ...base, sub: '7', subStart: '7' });
    // Assert
    expect(rec).not.toHaveProperty('subscription_link_source');
  });

  it('saveRecord adds a valid typed rate as manual', () => {
    // Arrange / Act
    const rec = saveRecord({ ...base, rate: '48.5' });
    // Assert
    expect(rec).toMatchObject({ fx_rate: 48.5, fx_source: 'manual' });
  });

  it('saveRecord refuses an invalid typed rate', () => {
    // Arrange / Act
    const rec = saveRecord({ ...base, rate: 'abc' });
    // Assert
    expect(rec).toBe('bad-rate');
  });

  it('subStart shows "-" for a manual row without a link', () => {
    // Arrange / Act
    const s = subStart({ subscription_link_source: 'manual', subscription_link_id: null });
    // Assert
    expect(s).toBe('-');
  });

  it('changedTag finds the added tag', () => {
    // Arrange / Act
    const id = changedTag(new Set(['a']), new Set(['a', 'b']));
    // Assert
    expect(id).toBe('b');
  });

  it('changedTag finds the removed tag', () => {
    // Arrange / Act
    const id = changedTag(new Set(['a', 'b']), new Set(['a']));
    // Assert
    expect(id).toBe('b');
  });

  it('handTags leaves out inherited tags', () => {
    // Arrange / Act
    const s = handTags({ tag_ids: ['a', 'b'], inherited_tag_ids: ['b'] });
    // Assert
    expect([...s]).toEqual(['a']);
  });

  it('suggestedTag skips a tag already on the row', () => {
    // Arrange
    const ranges = new Map([['a', [{ since: '2026-01-01', until: '2026-01-31' }]]]);
    // Act
    const s = suggestedTag([{ id: 'a', disabled: false }], ranges, '2026-01-10', ['a']);
    // Assert
    expect(s).toBeNull();
  });

  it('suggestedTag finds an enabled tag whose range holds the day', () => {
    // Arrange
    const ranges = new Map([['a', [{ since: '2026-01-01', until: '2026-01-31' }]]]);
    // Act
    const s = suggestedTag([{ id: 'a', disabled: false }], ranges, '2026-01-10', []);
    // Assert
    expect(s?.tag.id).toBe('a');
  });

  it('suggestedTag skips a tag the owner removed from the row', () => {
    // Arrange
    const ranges = new Map([['a', [{ since: '2026-01-01', until: '2026-01-31' }]]]);
    const onRow = rowTagIds({ tag_ids: [], excluded_tag_ids: ['a'] });
    // Act
    const s = suggestedTag([{ id: 'a', disabled: false }], ranges, '2026-01-10', onRow);
    // Assert
    expect(s).toBeNull();
  });

  it('tagSource says "range" when neither account nor category carries the tag', () => {
    // Arrange / Act
    const s = tagSource(false, false);
    // Assert
    expect(s).toBe('range');
  });

  it('tagSource says "acc" for an account-only tag', () => {
    // Arrange / Act
    const s = tagSource(true, false);
    // Assert
    expect(s).toBe('acc');
  });

  it('tagSource says "both" when account and category carry it', () => {
    // Arrange / Act
    const s = tagSource(true, true);
    // Assert
    expect(s).toBe('both');
  });

  it('groupRanges keeps several ranges of one tag', () => {
    // Arrange
    const rows = [{ tag_id: 'a', since: '2026-01-01', until: '2026-01-02' }, { tag_id: 'a', since: '2026-02-01', until: '2026-02-02' }];
    // Act
    const g = groupRanges(rows);
    // Assert
    expect(g.get('a')).toHaveLength(2);
  });

  it('parseDetailId reads the subscription link to pick after the transaction id', () => {
    // Arrange / Act
    const p = parseDetailId('tx-1:42');
    // Assert
    expect(p).toEqual({ id: 'tx-1', pickSub: '42' });
  });

  it('parseDetailId keeps the colon in a manual transaction id', () => {
    // Arrange / Act
    const p = parseDetailId('manual:12f9bded-0000-4000-8000-000000000000');
    // Assert
    expect(p).toEqual({ id: 'manual:12f9bded-0000-4000-8000-000000000000' });
  });
});
