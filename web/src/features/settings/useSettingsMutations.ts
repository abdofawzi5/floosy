import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useT } from '../../i18n/useT';
import { settingsStrings } from '../../i18n/settings';
import { queryKeys } from '../../services/queryKeys';
import { invalidateKeys } from '../../services/queryClient';
import { monthLabel } from '../../services/format';
import { fmtRate } from '../../services/settingsCalc';
import { saveDefaultCurrency, saveFlag, saveRate } from '../../services/settingsApi';
import type { FlagKey } from '../../services/flags';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';

// The only keys each mutation refreshes. Flags live in the settings row, so both settings writes refresh ref.settings.
export const CURRENCY_INVALIDATES: readonly QueryKey[] = [queryKeys.ref.settings()];
export const FLAG_INVALIDATES: readonly QueryKey[] = [queryKeys.ref.settings()];
// A rate changes the rates card, its source column and the USD figures of the months.
export const RATE_INVALIDATES: readonly QueryKey[] = [queryKeys.ref.rates(), queryKeys.settings.fxRates(), queryKeys.usd.all, queryKeys.overview.all];

function useRefresh(keys: readonly QueryKey[]) {
  const client = useQueryClient();
  return () => invalidateKeys(client, keys);
}

export function useDefaultCurrency() {
  const t = useT(settingsStrings);
  const refresh = useRefresh(CURRENCY_INVALIDATES);
  return useMutation({
    mutationFn: saveDefaultCurrency,
    onSuccess: (_, c) => { useToastStore.getState().show(t('curSaved', { c })); return refresh(); },
    onError: () => useToastStore.getState().show(t('saveFail')),
  });
}

export function useFlagToggle() {
  const t = useT(settingsStrings);
  const refresh = useRefresh(FLAG_INVALIDATES);
  return useMutation({
    mutationFn: ({ key, next }: { key: FlagKey; next: boolean }) => saveFlag(key, next),
    scope: { id: 'settings-features' }, // one save at a time
    onSuccess: (_, { key, next }) => { useToastStore.getState().show(t('flagSaved', { n: t(`flag_${key}`), s: t(next ? 'on' : 'off') })); return refresh(); },
  });
}

export function useSaveRate() {
  const t = useT(settingsStrings);
  const lang = useUiStore((s) => s.lang);
  const refresh = useRefresh(RATE_INVALIDATES);
  return useMutation({
    mutationFn: ({ month, rate, exists }: { month: string; rate: number; exists: boolean }) => saveRate(month, rate, exists),
    onSuccess: (_, { month, rate }) => { useToastStore.getState().show(t('rateSaved', { m: monthLabel(month, lang), r: fmtRate(rate) })); return refresh(); },
  });
}
