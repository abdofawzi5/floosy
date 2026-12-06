import { useMutation, useQuery, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import type { WeekWindow } from '../../services/checkinCalc';
import type { CheckinRow, RowPatch, TxFields } from '../../services/checkinCard';
import { fetchDoneWeeks, fetchRegret, fetchWeekRows, saveCheckin, updateTransaction, writeTag } from '../../services/checkinService';

// Frozen after the first load: a refetch would re-sort the cards under the owner's finger.
export const useWeekRows = (w: WeekWindow, enabled: boolean) =>
  useQuery({ queryKey: queryKeys.checkin.week(w.start), queryFn: () => fetchWeekRows(w), staleTime: Infinity, enabled });
export const useDoneWeeks = (enabled: boolean) => useQuery({ queryKey: queryKeys.checkin.done(), queryFn: fetchDoneWeeks, enabled });
export const useRegret = (month: string) => useQuery({ queryKey: queryKeys.checkin.regret(month), queryFn: () => fetchRegret(month) });

/** Keys a card save marks stale (the card's own row is patched in place, not refetched). */
export const CARD_SAVE_KEYS: readonly QueryKey[] = [queryKeys.transactions.all, queryKeys.overview.all, queryKeys.report.all, queryKeys.review.all];
/** Keys Finish refreshes: the finished-weeks list and the Overview prompt. */
export const finishKeys = (weekStart: string): readonly QueryKey[] => [queryKeys.checkin.done(), queryKeys.checkin.prompt(weekStart)];

/** `quiet` skips the invalidation: the caller sends several saves, then calls `invalidateCardSave` once. */
export type CardJob = ({ id: string; fields: TxFields } | { id: string; tagId: string; on: boolean }) & { quiet?: boolean };

export const invalidateCardSave = (qc: QueryClient) => Promise.all(CARD_SAVE_KEYS.map((queryKey) => qc.invalidateQueries({ queryKey })));

export function useCardSave(weekStart: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (job: CardJob): Promise<RowPatch> => ('fields' in job ? updateTransaction(job.id, job.fields) : writeTag(job.id, job.tagId, job.on)),
    onSuccess: (patch, job) => {
      qc.setQueryData<CheckinRow[]>(queryKeys.checkin.week(weekStart), (rows) => rows?.map((r) => (r.id === job.id ? { ...r, ...patch } : r)));
      if (!job.quiet) void invalidateCardSave(qc);
    },
  });
}

export function useFinishCheckin(weekStart: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { reviewed: number; changed: number }) => saveCheckin(weekStart, v.reviewed, v.changed),
    onSuccess: () => Promise.all(finishKeys(weekStart).map((queryKey) => qc.invalidateQueries({ queryKey }))),
  });
}
