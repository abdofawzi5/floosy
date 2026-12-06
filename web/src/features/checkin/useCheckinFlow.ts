import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { summary, streak, type CardStatus, type WeekWindow } from '../../services/checkinCalc';
import { hasChanged, snapshotOf, undoPlan, type CheckinRow, type Snapshot, type TxFields } from '../../services/checkinCard';
import { clearProgress, loadProgress, saveProgress, type Progress } from '../../services/checkinProgress';
import { useToastStore } from '../../stores/toastStore';
import { invalidateCardSave, useCardSave, useFinishCheckin } from './hooks';

export type Phase = 'intro' | 'cards' | 'summary';
type Say = (key: 'savedOk' | 'finished', vars: Record<string, string | number>) => string;

/** The walk through the week: which card is up, what was answered, and every save. UI state only; rows and done weeks come from queries. */
export function useCheckinFlow(w: WeekWindow, rows: readonly CheckinRow[], done: readonly string[], say: Say, labelOf: (r: CheckinRow) => string) {
  const [status, setStatus] = useState<Progress>(() => loadProgress(localStorage, w.start));
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [panel, setPanel] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const snaps = useRef(new Map<string, Snapshot>()); // state when a card was first shown to be edited: Back restores it
  const qc = useQueryClient();
  const card = useCardSave(w.start);
  const finishing = useFinishCheckin(w.start);

  const left = rows.filter((r) => !status[r.id]).length;
  const firstOpen = () => { const k = rows.findIndex((r) => !status[r.id]); return k < 0 ? rows.length : k; };
  const shown: Phase = phase === 'cards' && i >= rows.length ? 'summary' : phase;

  const remember = (next: Progress) => { setStatus(next); saveProgress(localStorage, w.start, next); };
  const guard = async (fn: () => Promise<void>): Promise<void> => {
    if (busy) return;
    setBusy(true); setFailed(false);
    try { await fn(); } catch (e) { console.error(e); setFailed(true); } finally { setBusy(false); }
  };

  const save = async (row: CheckinRow, job: { fields: TxFields } | { tagId: string; on: boolean }) => {
    if (!snaps.current.has(row.id)) snaps.current.set(row.id, snapshotOf(row));
    await card.mutateAsync({ id: row.id, ...job });
  };
  const advance = (row: CheckinRow, st: CardStatus, toast = false) => {
    remember({ ...status, [row.id]: st });
    if (toast) useToastStore.getState().show(say('savedOk', { m: labelOf(row) }));
    setPanel(false); setI(i + 1);
  };
  const confirm = (row: CheckinRow) => advance(row, hasChanged(snaps.current.get(row.id) ?? snapshotOf(row), row) ? 'chg' : 'ok', true);

  const back = () => guard(async () => {
    const prev = rows[i - 1];
    if (!prev) return;
    const snap = snaps.current.get(prev.id);
    if (snap) {
      const plan = undoPlan(snap, prev);
      try {
        if (Object.keys(plan.fields).length) await card.mutateAsync({ id: prev.id, fields: plan.fields, quiet: true });
        for (const tagId of plan.addTags) await card.mutateAsync({ id: prev.id, tagId, on: true, quiet: true });
        for (const tagId of plan.removeTags) await card.mutateAsync({ id: prev.id, tagId, on: false, quiet: true });
      } finally { void invalidateCardSave(qc); }
    }
    remember(Object.fromEntries(Object.entries(status).filter(([id]) => id !== prev.id))); setI(i - 1); setPanel(false); setPhase('cards');
  });

  const start = () => { setI(firstOpen()); setPhase('cards'); };
  const reviewSkipped = () => {
    const next = Object.fromEntries(Object.entries(status).filter(([, s]) => s !== 'skp'));
    remember(next); setI(rows.findIndex((r) => !next[r.id])); setPhase('cards');
  };
  const finish = () => guard(async () => {
    const s = summary(rows, status);
    await finishing.mutateAsync({ reviewed: s.reviewed, changed: s.changed });
    clearProgress(localStorage, w.start);
    useToastStore.getState().show(say('finished', { n: streak([...done, w.start], w.start) }));
    location.hash = '#overview';
  });

  return {
    status, i, phase: shown, panel, failed, busy, left, rows,
    togglePanel: () => setPanel(!panel), openPanel: () => setPanel(true),
    start, back, confirm, reviewSkipped, finish,
    skip: (row: CheckinRow) => advance(row, 'skp'),
    saveFields: (row: CheckinRow, fields: TxFields) => guard(() => save(row, { fields })),
    saveTag: (row: CheckinRow, tagId: string, on: boolean) => guard(() => save(row, { tagId, on })),
  };
}
