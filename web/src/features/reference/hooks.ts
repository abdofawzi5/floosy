import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { fetchCategories, fetchMerchants, fetchRates, fetchSettings, fetchTags } from '../../services/referenceData';
import type { FlagState } from '../../services/flags';

export const useCategories = () => useQuery({ queryKey: queryKeys.ref.categories(), queryFn: fetchCategories });
export const useMerchants = () => useQuery({ queryKey: queryKeys.ref.merchants(), queryFn: fetchMerchants });
export const useTags = () => useQuery({ queryKey: queryKeys.ref.tags(), queryFn: fetchTags });
export const useSettings = () => useQuery({ queryKey: queryKeys.ref.settings(), queryFn: fetchSettings });
export const useRates = () => useQuery({ queryKey: queryKeys.ref.rates(), queryFn: fetchRates });

const NO_FLAGS: FlagState = {};
// Flags live in settings: same query, so one request serves both hooks.
export const useFlags = () =>
  useQuery({ queryKey: queryKeys.ref.settings(), queryFn: fetchSettings, select: (s) => s?.flags ?? NO_FLAGS });
