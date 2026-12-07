import { txDetailStrings } from './txDetail';

describe('txDetail strings', () => {
  test.each(['en', 'ar'] as const)('%s has a saved-apps help line different from the new-app one', (lang) => {
    // Arrange
    const s = txDetailStrings[lang];
    // Act / Assert
    expect(s.sub_link_h).not.toBe(s.sub_new_h);
  });
});
