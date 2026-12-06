import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { onAuthChange } from '../../services/authService';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';
import { useSession } from './useSession';

vi.mock('../../services/authService', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../services/authService')>(),
  getSession: vi.fn(async () => null),
  onAuthChange: vi.fn(() => () => {}),
}));

/** Renders useSession and returns the auth callback it registered. */
function setup() {
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
  renderHook(() => useSession(), { wrapper });
  const cb = vi.mocked(onAuthChange).mock.lastCall?.[0];
  if (!cb) throw new Error('useSession did not subscribe');
  return cb;
}

test('signing out hides the toast', () => {
  // Arrange
  const cb = setup();
  act(() => useToastStore.getState().show('Saved', { label: 'Undo', onClick: () => {} }));

  // Act
  act(() => cb(null));

  // Assert
  expect(useToastStore.getState().current).toBeNull();
});

test('signing out closes the open dialog', () => {
  // Arrange
  const cb = setup();
  act(() => useUiStore.getState().openDialog('edit'));

  // Act
  act(() => cb(null));

  // Assert
  expect(useUiStore.getState().dialog).toBeNull();
});
