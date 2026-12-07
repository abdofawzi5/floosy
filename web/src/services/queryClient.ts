import { MutationCache, QueryClient } from '@tanstack/react-query';
import { txDetailStrings } from '../i18n/txDetail';
import { translate } from '../i18n/useT';
import { useToastStore } from '../stores/toastStore';
import { useUiStore } from '../stores/uiStore';
import { isReviewedLock } from './reviewedLock';

export const queryClient = new QueryClient({
  // A write the database refused because the row is reviewed: say why, whichever screen wrote it.
  mutationCache: new MutationCache({
    onError: (e) => { if (isReviewedLock(e)) useToastStore.getState().show(translate(txDetailStrings, useUiStore.getState().lang, 'lock_toast')); },
  }),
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
