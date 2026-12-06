import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000, // data is fresh for a minute; mutations invalidate their own keys sooner
      refetchOnWindowFocus: false, // no refetch storm when the owner switches tabs
      retry: 1, // one retry for a network blip, then show the error
    },
  },
});

export const invalidateKeys = (client: QueryClient, keys: readonly (readonly unknown[])[]) =>
  Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
