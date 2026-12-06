import { describe, expect, it } from 'vitest';
import { SAVE_TAG_INVALIDATES, TOGGLE_TAG_INVALIDATES } from './useTagsMutations';

describe('tag mutation keys', () => {
  it('saving a tag refreshes the tags and their ranges only', () => {
    // Arrange
    const expected = [['ref', 'tags'], ['settings', 'tagRanges']];
    // Act
    const keys = SAVE_TAG_INVALIDATES;
    // Assert
    expect(keys).toEqual(expected);
  });

  it('switching a tag on or off refreshes only ref.tags', () => {
    // Arrange
    const expected = [['ref', 'tags']];
    // Act
    const keys = TOGGLE_TAG_INVALIDATES;
    // Assert
    expect(keys).toEqual(expected);
  });
});
