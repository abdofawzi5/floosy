import { reloadOnStaleChunk, type ReloadDeps } from './staleChunkReload';

const chunkError = new TypeError('Failed to fetch dynamically imported module: https://x.test/assets/a-1.js');

function deps(stored: string | null, nowMs: number) {
  const reload = vi.fn();
  const setItem = vi.fn();
  const d: ReloadDeps = { storage: { getItem: () => stored, setItem }, now: () => nowMs, reload };
  return { d, reload, setItem };
}

test('reloads the page on a chunk error with no earlier reload', () => {
  // Arrange
  const { d, reload } = deps(null, 50_000);
  // Act
  reloadOnStaleChunk(chunkError, d);
  // Assert
  expect(reload).toHaveBeenCalledTimes(1);
});

test('records the reload time', () => {
  // Arrange
  const { d, setItem } = deps(null, 50_000);
  // Act
  reloadOnStaleChunk(chunkError, d);
  // Assert
  expect(setItem).toHaveBeenCalledWith('floosy:chunk-reload-at', '50000');
});

test('does not reload again within 10 s', () => {
  // Arrange
  const { d, reload } = deps('45000', 50_000);
  // Act
  reloadOnStaleChunk(chunkError, d);
  // Assert
  expect(reload).not.toHaveBeenCalled();
});

test('returns false when the reload is blocked by the guard', () => {
  // Arrange
  const { d } = deps('45000', 50_000);
  // Act
  const result = reloadOnStaleChunk(chunkError, d);
  // Assert
  expect(result).toBe(false);
});

test('reloads again once 10 s have passed', () => {
  // Arrange
  const { d, reload } = deps('30000', 50_000);
  // Act
  reloadOnStaleChunk(chunkError, d);
  // Assert
  expect(reload).toHaveBeenCalledTimes(1);
});

test('ignores errors that are not chunk-load errors', () => {
  // Arrange
  const { d, reload } = deps(null, 50_000);
  // Act
  reloadOnStaleChunk(new Error('boom'), d);
  // Assert
  expect(reload).not.toHaveBeenCalled();
});
