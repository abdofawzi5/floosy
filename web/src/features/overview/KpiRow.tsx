import Button from '@mui/material/Button';
import { AppIcon } from '../../components/AppIcon';
import { Chip } from '../../components/Chip';
import { KpiCard } from '../../components/KpiCard';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { overviewStrings } from '../../i18n/overview';
import { useT } from '../../i18n/useT';
import { monthLabel, prevMonth, rate as fmtRate } from '../../services/format';
import { useUiStore } from '../../stores/uiStore';
import { useDefaultCurrency } from '../settings/useSettingsMutations';
import { EmptyMonth } from './EmptyMonth';
import { Fill } from './Fill';
import { useKpiCards } from './hooks';

/** USD-mode rate notices, KPI cards and their loading / empty / error states for one month. */
export function KpiRow({ month }: { month: string }) {
  const t = useT(overviewStrings);
  const lang = useUiStore((s) => s.lang);
  const { pending, failed, empty, view, cur, retry } = useKpiCards(month);
  const saveCurrency = useDefaultCurrency();
  const m = monthLabel(month, lang);
  const settings = <Button variant="outlined" href="#settings" sx={{ minHeight: 44 }}>{t('openSettings')}</Button>;

  if (failed) return <StateError title={t('errTitle')} body={t('errBody')} retryLabel={t('retry')} onRetry={retry} />;
  if (pending) return <StateLoading label={t('loading')} shape="cards" rows={4} />;
  if (cur.usd && cur.notice === 'missing') {
    return <Notice kind="warn" title={t('missTitle', { m })} body={t('missBody')} actions={<>
      <Button variant="outlined" href="#settings?tab=rates" sx={{ minHeight: 44 }}>{t('addRate')}</Button>
      <Button variant="text" disabled={saveCurrency.isPending} onClick={() => saveCurrency.mutate('EGP')} sx={{ minHeight: 44 }}>{t('switchEgp')}</Button>
    </>} />;
  }
  if (empty || !view) return <EmptyMonth month={month} />;

  const money = (v: number) => <Money amount={v} currency={view.currency} lang={lang} />;
  const pm = monthLabel(prevMonth(month), lang);
  const change = view.fixedChange;
  const chip = change
    ? <Chip tone={change < 0 ? 'success' : 'warning'} icon={<AppIcon name={change < 0 ? 'arrow-down' : 'arrow-up'} />} label={t(change < 0 ? 'vsDown' : 'vsUp', { p: Math.abs(change), m: pm })} />
    : undefined;
  const q = `month=${month}`;
  return (
    <div className="flex flex-col gap-3">
      {cur.usd && cur.notice === 'estimated' && (
        <Notice kind="warn" body={t('estBody', { m, m2: monthLabel(cur.rateMonth ?? month, lang), r: fmtRate(cur.rate ?? 0) })} actions={settings} />
      )}
      {cur.usd && cur.notice === 'rated' && <Notice kind="info" body={t('usdBody', { r: fmtRate(cur.rate ?? 0), m })} actions={settings} />}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label={t('kSal')} value={view.salary == null ? '—' : money(view.salary)} hint={t(view.salary == null ? 'kSalNone' : 'kSalHint', { m })} />
        <KpiCard label={t('kAvg')} value={money(view.perDay ?? 0)} hint={view.perDay ? t(view.isCurrent ? 'kAvgSoFar' : 'kAvgClosed', { d: view.days }) : undefined} />
        <KpiCard label={t('kTx')} value={String(view.txCount)} hint={t(view.txCount ? 'kTxHint' : 'kTxNone')} href={`#transactions?${q}`} />
        <KpiCard
          label={t('kFix')} value={money(view.fixed)} href="#subscriptions" chip={chip}
          hint={view.fixed ? <Fill text={t('kFixHint', { a: '{a}', b: '{b}' })} parts={{ a: money(view.subs), b: money(view.inst) }} /> : t('kFixNone')}
        />
      </div>
    </div>
  );
}
