import { renderHook } from '@testing-library/react';
import { useUiStore } from '../stores/uiStore';
import { defineStrings, useT } from './useT';

const table = defineStrings({
  en: { hello: 'Hello {name}' },
  ar: { hello: 'مرحبا {name}' },
});

test('useT returns the Arabic string with vars filled', () => {
  // Arrange
  useUiStore.setState({ lang: 'ar' });
  const { result } = renderHook(() => useT(table));
  // Act
  const text = result.current('hello', { name: 'Sam' });
  // Assert
  expect(text).toBe('مرحبا Sam');
});
