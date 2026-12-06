import { currentMonth, directionOf, readLang, readTheme, resolveMode, saveTheme, titleFor } from './uiPrefs';

const store = (v: string | null) => ({ getItem: () => v });

describe('uiPrefs', () => {
  test('readLang falls back to en for unknown values', () => {
    // Arrange
    const s = store('fr');
    // Act
    const lang = readLang(s);
    // Assert
    expect(lang).toBe('en');
  });

  test('readLang keeps ar', () => {
    // Arrange
    const s = store('ar');
    // Act
    const lang = readLang(s);
    // Assert
    expect(lang).toBe('ar');
  });

  test('readTheme treats a missing key as system', () => {
    // Arrange
    const s = store(null);
    // Act
    const theme = readTheme(s);
    // Assert
    expect(theme).toBe('system');
  });

  test('readTheme keeps dark', () => {
    // Arrange
    const s = store('dark');
    // Act
    const theme = readTheme(s);
    // Assert
    expect(theme).toBe('dark');
  });

  test('saveTheme system removes the key', () => {
    // Arrange
    const removeItem = vi.fn();
    // Act
    saveTheme({ setItem: vi.fn(), removeItem }, 'system');
    // Assert
    expect(removeItem).toHaveBeenCalledWith('floosy.theme');
  });

  test('directionOf ar is rtl', () => {
    // Arrange / Act
    const dir = directionOf('ar');
    // Assert
    expect(dir).toBe('rtl');
  });

  test('resolveMode system follows the OS', () => {
    // Arrange / Act
    const mode = resolveMode('system', true);
    // Assert
    expect(mode).toBe('dark');
  });

  test('currentMonth pads the month', () => {
    // Arrange
    const now = new Date(2026, 2, 9);
    // Act
    const month = currentMonth(now);
    // Assert
    expect(month).toBe('2026-03');
  });

  test('titleFor uses the Arabic brand in ar', () => {
    // Arrange / Act
    const title = titleFor('Home', 'ar');
    // Assert
    expect(title).toBe('Home · فلوسي');
  });
});
