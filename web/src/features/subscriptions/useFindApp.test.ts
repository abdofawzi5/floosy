import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useFindApp } from './useFindApp';

describe('useFindApp', () => {
  it('is disabled when the client ID is empty', () => {
    // Arrange / Act
    const { result } = renderHook(() => useFindApp(''));

    // Assert
    expect(result.current.enabled).toBe(false);
  });

  it('sends nothing for a blank name', () => {
    // Arrange
    const { result } = renderHook(() => useFindApp('made-up-id'));

    // Act
    let started = true;
    act(() => { started = result.current.find('   '); });

    // Assert
    expect(started).toBe(false);
  });
});
