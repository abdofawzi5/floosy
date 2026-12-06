import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { Meter } from '../../components/Meter';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { overviewInsightStrings } from '../../i18n/overviewInsights';
import { useT } from '../../i18n/useT';
import { useUiStore } from '../../stores/uiStore';
import { Fill } from './Fill';
import { InsightState } from './InsightState';
import { useLeftTodayCard } from './insightHooks';

/** "Left to spend today": the budgets' remainder spread over the days left. Current month only. */
export function LeftTodayCard({ month }: { month: string }) {
  const t = useT(overviewInsightStrings);
  const lang = useUiStore((s) => s.lang);
  const { hidden, view, currency, k, pending, failed, retry } = useLeftTodayCard(month);
  if (hidden) return null;
  if (failed || pending || !view) return <InsightState title={t('ltTitle')} failed={failed} retry={retry} />;
  const M = (v: number) => <Money amount={v * k} currency={currency} lang={lang} />;
  if (view.state === 'none') {
    return (
      <Card title={t('ltTitle')}>
        <Notice title={t('noneT')} body={t('noneB')} actions={<Button variant="outlined" href="#settings?tab=categories" sx={{ minHeight: 44 }}>{t('setBudget')}</Button>} />
      </Card>
    );
  }
  if (view.state === 'over') return <Card title={t('ltTitle')}><Notice kind="warn" body={t('over')} /></Card>;
  return (
    <Card title={t('ltTitle')}>
      <div className="flex flex-col gap-2">
        <Typography variant="h4" component="p">{M(view.perDay)} <Typography component="span" variant="body2" color="text.secondary">{t('perDay')}</Typography></Typography>
        <Typography variant="body2" color="text.secondary">{view.daysLeft === 1 ? t('spread1') : t('spread', { n: view.daysLeft })}</Typography>
        <Meter value={view.spent} max={view.budget} label={t('bar')} />
        <Typography variant="body2"><Fill text={t('totals', { b: '{b}', s: '{s}' })} parts={{ b: M(view.budget), s: M(view.spent) }} /></Typography>
        <Typography variant="body2"><Fill text={t('today', { a: '{a}' })} parts={{ a: M(view.today) }} /></Typography>
      </div>
    </Card>
  );
}
