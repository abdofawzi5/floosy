import { useUiStore } from './uiStore';

beforeEach(() => localStorage.clear());

test('setLang persists under floosy.lang', () => {
  // Arrange / Act
  useUiStore.getState().setLang('ar');
  // Assert
  expect(localStorage.getItem('floosy.lang')).toBe('ar');
});

test('setTheme dark persists under floosy.theme', () => {
  // Arrange / Act
  useUiStore.getState().setTheme('dark');
  // Assert
  expect(localStorage.getItem('floosy.theme')).toBe('dark');
});

test('openDialog then closeDialog clears the dialog', () => {
  // Arrange
  useUiStore.getState().openDialog('edit');
  // Act
  useUiStore.getState().closeDialog();
  // Assert
  expect(useUiStore.getState().dialog).toBeNull();
});
