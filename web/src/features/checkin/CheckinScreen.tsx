import { useEffect, useMemo } from 'react';
import { AppIcon } from '../../components/AppIcon';
import { PageHeader } from '../../components/PageHeader';
import { StateEmpty } from '../../components/StateEmpty';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { checkinStrings } from '../../i18n/checkin';
import { useT } from '../../i18n/useT';
import { streak, weekWindow } from '../../services/checkinCalc';
import { isOn } from '../../services/flags';
import { cairoToday, date } from '../../services/format';
import { useUiStore } from '../../stores/uiStore';
import { useCategories, useFlags, useMerchants, useTags } from '../reference/hooks';
import { CheckinFlow } from './CheckinFlow';
import { useDoneWeeks, useWeekRows } from './hooks';

/** Weekly check-in (flag checkin): the flag gate, the loads, and the done / loading / error states. */
export function CheckinScreen() {
  const t = useT(checkinStrings);
  const lang = useUiStore((s) => s.lang);
  const w = useMemo(() => weekWindow(cairoToday()), []);
  const flags = useFlags();
  const on = flags.data !== undefined && isOn(flags.data, 'checkin');
  const rows = useWeekRows(w, on);
  const done = useDoneWeeks(on);
  const merchants = useMerchants();
  const categories = useCategories();
  const tags = useTags();
  const queries = [flags, rows, done, merchants, categories, tags];

  useEffect(() => { // flag off: no UI, no queries
    if (flags.data !== undefined && !on) { history.replaceState(history.state, '', '#overview'); dispatchEvent(new Event('hashchange')); }
  }, [flags.data, on]);

  let body;
  if (queries.some((q) => q.isError)) {
    body = <StateError title={t('loadFail')} body={t('loadFailBody')} retryLabel={t('again')} onRetry={() => queries.forEach((q) => void q.refetch())} />;
  } else if (!on || !rows.data || !done.data || !merchants.data || !categories.data || !tags.data) {
    body = on || flags.isPending ? <StateLoading label={t('loading')} rows={2} /> : null;
  } else if (done.data.includes(w.start)) {
    const next = date(w.next, lang, { weekday: 'long', day: 'numeric', month: 'short' });
    const range = t('range', { a: date(w.start, lang, { weekday: 'long', day: 'numeric', month: 'short' }), b: date(w.end, lang, { weekday: 'long', day: 'numeric', month: 'short' }) });
    body = <StateEmpty icon={<AppIcon name="check" fontSize="large" />} title={t('doneH', { r: range })} body={`${t('streak', { n: streak(done.data, w.start) })}. ${t('doneBody', { d: next })}`} />;
  } else {
    body = <CheckinFlow w={w} rows={rows.data} done={done.data} lang={lang} worthOn={isOn(flags.data ?? {}, 'worth_it')} merchants={merchants.data} categories={categories.data} tags={tags.data} />;
  }
  return (
    <>
      <PageHeader title={t('title')} />
      <div className="mx-auto max-w-[720px]">{body}</div>
    </>
  );
}
