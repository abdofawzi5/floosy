import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFindApp } from './useFindApp';

type Hook = { current: { state: { status: string } } };
// Waits for the state without a second assertion.
const until = (result: Hook, status: string) => waitFor(() => { if (result.current.state.status !== status) throw new Error(`waiting for ${status}`); });
const answer = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

afterEach(() => vi.unstubAllGlobals());

describe('useFindApp with a mocked Brandfetch answer', () => {
  it('asks only for the typed name, with digit tokens stripped', async () => {
    // Arrange
    const fetchMock = answer([{ name: 'Acme Video', domain: 'acme-video.example.com' }]);
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() => useFindApp('made-up-id'));

    // Act
    act(() => { result.current.find('Acme Video 1234'); });
    await until(result, 'results');

    // Assert
    expect((fetchMock.mock.calls as unknown[][])[0]?.[0]).toBe('https://api.brandfetch.io/v2/search/Acme%20Video?c=made-up-id');
  });

  it('keeps the name and domain of a valid answer', async () => {
    // Arrange
    vi.stubGlobal('fetch', answer([{ name: 'Acme Video', domain: 'acme-video.example.com', extra: 'x' }]));
    const { result } = renderHook(() => useFindApp('made-up-id'));

    // Act
    act(() => { result.current.find('Acme Video'); });
    await until(result, 'results');

    // Assert
    expect(result.current.state).toEqual({ status: 'results', q: 'Acme Video', results: [{ name: 'Acme Video', domain: 'acme-video.example.com' }] });
  });

  it('drops an answer whose domain is not valid', async () => {
    // Arrange
    vi.stubGlobal('fetch', answer([{ name: 'Bad', domain: 'not a domain' }]));
    const { result } = renderHook(() => useFindApp('made-up-id'));

    // Act
    act(() => { result.current.find('Bad'); });
    await until(result, 'error');

    // Assert
    expect(result.current.state).toMatchObject({ error: 'none' });
  });

  it('reports a rate limit as the rate error', async () => {
    // Arrange
    vi.stubGlobal('fetch', answer({}, 429));
    const { result } = renderHook(() => useFindApp('made-up-id'));

    // Act
    act(() => { result.current.find('Acme Video'); });
    await until(result, 'error');

    // Assert
    expect(result.current.state).toMatchObject({ error: 'rate' });
  });

  it('sends nothing when the client ID is empty', () => {
    // Arrange
    const fetchMock = answer([]);
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() => useFindApp(''));

    // Act
    act(() => { result.current.find('Acme Video'); });

    // Assert
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
