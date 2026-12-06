import { clearProgress, loadProgress, saveProgress } from './checkinProgress';

const fake = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, removeItem: (k: string) => { data.delete(k); } };
};

describe('checkin progress (per device, per week)', () => {
  test('what was saved loads back', () => {
    // Arrange
    const store = fake();
    saveProgress(store, '2026-11-21', { a: 'ok', b: 'skp' });
    // Act
    const loaded = loadProgress(store, '2026-11-21');
    // Assert
    expect(loaded).toEqual({ a: 'ok', b: 'skp' });
  });

  test('bad JSON gives an empty week', () => {
    // Arrange
    const store = fake({ 'floosy.checkin.2026-11-21': '{oops' });
    // Act
    const loaded = loadProgress(store, '2026-11-21');
    // Assert
    expect(loaded).toEqual({});
  });

  test('unknown statuses are dropped', () => {
    // Arrange
    const store = fake({ 'floosy.checkin.2026-11-21': JSON.stringify({ a: 'ok', b: 'weird', c: 3 }) });
    // Act
    const loaded = loadProgress(store, '2026-11-21');
    // Assert
    expect(loaded).toEqual({ a: 'ok' });
  });

  test('clear forgets the week', () => {
    // Arrange
    const store = fake();
    saveProgress(store, '2026-11-21', { a: 'ok' });
    // Act
    clearProgress(store, '2026-11-21');
    // Assert
    expect(loadProgress(store, '2026-11-21')).toEqual({});
  });
});
