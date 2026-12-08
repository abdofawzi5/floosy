import { useMemo } from 'react';
import Button from '@mui/material/Button';
import { Notice } from '../../components/Notice';
import { PageHeader } from '../../components/PageHeader';
import { StateEmpty } from '../../components/StateEmpty';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { reportStrings } from '../../i18n/report';
import { useT } from '../../i18n/useT';
import { cairoToday, date, monthLabel } from '../../services/format';
import { anyFilter, parseReportParams, txLink } from '../../services/reportParams';
import { buildReport, filterOptions, knownIds, type ReportRefs } from '../../services/reportView';
import type { RouteParams } from '../../services/routes';
import { useUiStore } from '../../stores/uiStore';
import { useReportDayRows, useReportFilters, useReportRefs, useReportRows } from './hooks';
import { ReportBiggest } from './ReportBiggest';
import { ReportCharts } from './ReportCharts';
import { ReportFilters } from './ReportFilters';
import { ReportKpis } from './ReportKpis';
import { ReportRanks } from './ReportRanks';
import { ReportTrend } from './ReportTrend';

function ReportBody({ params, refs, usd }: { params: RouteParams; refs: ReportRefs; usd: boolean }) {
  const t = useT(reportStrings);
  const lang = useUiStore((s) => s.lang);
  const today = useMemo(() => cairoToday(), []);
  const options = useMemo(() => filterOptions(refs, lang), [refs, lang]);
  const f = useReportFilters(useMemo(() => parseReportParams(params, today, knownIds(options)), [params, today, options]));
  const rows = useReportRows(f.applied.from, f.applied.to);
  const dayRows = useReportDayRows(f.applied.from, f.applied.to);
  const currency = usd ? 'USD' : 'EGP';
  const model = useMemo(() => (rows.data ? buildReport(rows.data, f.applied, refs, { today, usd, lang }, dayRows.data) : null), [rows.data, dayRows.data, f.applied, refs, today, usd, lang]);
  const link = txLink(f.applied);
  const oneDay = f.applied.from === f.applied.to;

  let body;
  if (rows.isError || (oneDay && dayRows.isError)) body = <StateError title={t('err')} body={t('err_b')} retryLabel={t('retry')} onRetry={() => void (rows.isError ? rows : dayRows).refetch()} />;
  else if (!model || (oneDay && dayRows.isPending)) body = <StateLoading label={t('loading')} rows={4} />;
  else {
    const notice = model.missingRates && (
      <Notice kind="warn" title={t('usd_t', { m: model.missingRates.months.map((m) => monthLabel(m, lang)).join(lang === 'ar' ? '، ' : ', ') })}
        body={t('usd_b', { n: model.missingRates.count })} actions={<Button variant="outlined" href="#settings">{t('add_rate')}</Button>} />
    );
    body = model.empty ? (
      <div className="flex flex-col gap-3">
        {notice}
        <StateEmpty title={t('empty')} body={t('empty_b')} action={anyFilter(f.applied) ? <Button variant="outlined" onClick={f.clear}>{t('clear')}</Button> : undefined} />
      </div>
    ) : (
      <div className="flex flex-col gap-4">
        {notice}
        <ReportKpis model={model} currency={currency} link={link} future={f.applied.to > today} />
        {!model.day && <ReportTrend model={model} currency={currency} from={f.applied.from} to={f.applied.to} today={today} />}
        <ReportCharts model={model} currency={currency} state={f.applied} />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-6"><ReportRanks model={model} currency={currency} state={f.applied} /></div>
        <ReportBiggest model={model} currency={currency} link={link} day={model.day ? date(f.applied.from, lang, { day: 'numeric', month: 'short' }) : undefined} />
      </div>
    );
  }
  return (
    <>
      <PageHeader title={t('title')} />
      <div className="flex flex-col gap-4">
        <ReportFilters applied={f.applied} input={f.input} issue={f.issue} today={today} options={options} onRange={f.setRange} onList={f.setList} onClear={f.clear} />
        {body}
      </div>
    </>
  );
}

/** Waits for the reference data (names, rates, currency), then draws the report. */
export function ReportView({ params }: { params: RouteParams }) {
  const t = useT(reportStrings);
  const { refs, usd, error, retry } = useReportRefs();
  if (error) return <><PageHeader title={t('title')} /><StateError title={t('err')} body={t('err_b')} retryLabel={t('retry')} onRetry={retry} /></>;
  if (!refs) return <><PageHeader title={t('title')} /><StateLoading label={t('loading')} rows={4} /></>;
  return <ReportBody key={JSON.stringify(params)} params={params} refs={refs} usd={usd} />;
}
