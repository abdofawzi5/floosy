import { describe, expect, it } from 'vitest';
import { TAG_SPEND_KEYS } from '../../../services/queryKeys';
import { CATEGORY_TAG_INVALIDATES, SAVE_CATEGORY_INVALIDATES, TOGGLE_CATEGORY_INVALIDATES } from './useCategoryMutations';

describe('category mutation keys', () => {
  it('a save refreshes categories, their tag links and the overview', () => {
    // Arrange
    const expected = [['ref', 'categories'], ['settings', 'categoryTags', null], ['overview']];
    // Act
    const keys = SAVE_CATEGORY_INVALIDATES;
    // Assert
    expect(keys).toEqual(expected);
  });

  it('a toggle refreshes categories and the overview', () => {
    // Arrange
    const expected = [['ref', 'categories'], ['overview']];
    // Act
    const keys = TOGGLE_CATEGORY_INVALIDATES;
    // Assert
    expect(keys).toEqual(expected);
  });

  it('a tag change refreshes both link lists and every spend view', () => {
    // Arrange
    const expected = [['settings', 'categoryTags', null], ['settings', 'tagLinks'], ...TAG_SPEND_KEYS];
    // Act
    const keys = CATEGORY_TAG_INVALIDATES;
    // Assert
    expect(keys).toEqual(expected);
  });
});
