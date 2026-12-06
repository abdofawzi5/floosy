import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { fetchFxSources } from '../../services/settingsApi';

/** fx_rates source by month: its own key, so a rate edit refreshes only this card and the rates card. */
export const useFxSources = () => useQuery({ queryKey: queryKeys.settings.fxRates(), queryFn: fetchFxSources });
