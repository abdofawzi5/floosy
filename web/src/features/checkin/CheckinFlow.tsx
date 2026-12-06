import Button from '@mui/material/Button';
import { AppIcon } from '../../components/AppIcon';
import { StateEmpty } from '../../components/StateEmpty';
import { checkinStrings } from '../../i18n/checkin';
import { useT } from '../../i18n/useT';
import { streak, summary, type WeekWindow } from '../../services/checkinCalc';
import { date, type Lang } from '../../services/format';
import { rowLabel } from '../../services/referenceHelpers';
import type { CheckinRow } from '../../services/checkinCard';
import type { Category, MerchantRef, Tag } from '../../types/domain';
import { CheckinCard } from './CheckinCard';
import { CheckinIntro } from './CheckinIntro';
import { CheckinProgress } from './CheckinProgress';
import { CheckinSummary } from './CheckinSummary';
import { useCheckinFlow } from './useCheckinFlow';

interface Props {
  w: WeekWindow;
  rows: readonly CheckinRow[];
  done: readonly string[];
  lang: Lang;
  worthOn: boolean;
  merchants: readonly MerchantRef[];
  categories: readonly Category[];
  tags: readonly Tag[];
}

export function CheckinFlow({ w, rows, done, lang, worthOn, merchants, categories, tags }: Props) {
  const t = useT(checkinStrings);
  const flow = useCheckinFlow(w, rows, done, (k, v) => t(k, v), (r) => rowLabel(r, merchants));
  const fmt = (d: string) => date(d, lang, { weekday: 'long', day: 'numeric', month: 'short' });
  const range = t('range', { a: fmt(w.start), b: fmt(w.end) });
  const row = rows[flow.i];
  const nowStreak = streak(done, w.start);

  if (!rows.length) {
    // An empty week needs no answers: one Finish keeps the streak.
    return <StateEmpty title={t('empty')} body={t('emptyBody')} action={<Button variant="contained" sx={{ minHeight: 44 }} disabled={flow.busy} onClick={flow.finish}>{t('finish')}</Button>} icon={<AppIcon name="check" />} />;
  }
  if (flow.phase === 'intro') {
    return <CheckinIntro range={range} total={rows.length} needCategory={rows.filter((r) => r.category_id === 'uncategorised').length} streak={nowStreak} left={flow.left} onStart={flow.start} />;
  }
  if (flow.phase === 'summary') {
    return (
      <CheckinSummary totals={summary(rows, flow.status)} range={range} month={w.end.slice(0, 7)} streak={nowStreak + 1} lang={lang} worthOn={worthOn} categories={categories}
        busy={flow.busy} failed={flow.failed} onFinish={flow.finish} onReviewSkipped={flow.reviewSkipped} />
    );
  }
  return (
    <>
      <CheckinProgress index={flow.i} total={rows.length} status={flow.status} canBack={flow.i > 0 && !flow.busy} onBack={flow.back} />
      {row && <CheckinCard row={row} flow={flow} lang={lang} merchants={merchants} categories={categories} tags={tags} worthOn={worthOn} />}
    </>
  );
}
