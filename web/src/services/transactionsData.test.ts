import { likePattern } from './transactionsData';

vi.mock('./supabase', () => ({ db: {} }));

test('a star in the search text is dropped', () => {
  // Arrange / Act
  const p = likePattern('a*b');

  // Assert
  expect(p).toBe('%ab%');
});

test('a percent in the search text is escaped so it matches itself', () => {
  // Arrange / Act
  const p = likePattern('50%');

  // Assert
  expect(p).toBe('%50\\\\%%');
});
