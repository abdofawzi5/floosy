import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { overviewInsightStrings } from '../../i18n/overviewInsights';
import { useT } from '../../i18n/useT';
import { date } from '../../services/format';
import { useUiStore } from '../../stores/uiStore';
import { InsightState } from './InsightState';
import { useCheckinPrompt } from './insightBHooks';

const SHORT = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** Weekly check-in prompt: due, resumable, finished, or nothing to check. */
export function CheckinPromptCard() {
  const t = useT(overviewInsightStrings);
  const lang = useUiStore((s) => s.lang);
  const { w, view, pending, failed, retry } = useCheckinPrompt();
  if (failed || pending || !view) return <InsightState title={t('ciTitle')} failed={failed} retry={retry} />;
  const streak = view.streak > 0 && <Chip icon={<AppIcon name="sparkles" />} label={t('ciStreak', { n: view.streak })} />;
  if (view.kind !== 'due') {
    return (
      <Card title={t('ciTitle')}>
        <div className="flex flex-col gap-2">
          <Typography variant="h4" component="p"><AppIcon name="check" /> {view.kind === 'done' ? t('ciDone', { r: t('ciRange', { a: date(w.start, lang, SHORT), b: date(w.end, lang, SHORT) }) }) : t('ciNone')}</Typography>
          {streak && <div>{streak}</div>}
          <Typography variant="body2" color="text.secondary">{t('ciNext', { d: date(w.next, lang, { weekday: 'long', day: 'numeric', month: 'short' }) })}</Typography>
        </div>
      </Card>
    );
  }
  return (
    <Card title={t('ciTitle')}>
      <div className="flex flex-col gap-2">
        <Typography variant="h4" component="p">{view.resume ? t('ciCont') : t('ciReady')}</Typography>
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="warning" label={t('ciDue')} />
          <Chip label={view.resume ? t('ciLeft', { n: view.left }) : t('ciTx', { n: view.count })} />
          {streak}
        </div>
        <Typography variant="body2" color="text.secondary">{t('ciRange', { a: date(w.start, lang, SHORT), b: date(w.end, lang, SHORT) })} · {t('ciAbout')}</Typography>
        <div><Button variant="contained" href="#checkin" sx={{ minHeight: 44 }}>{view.resume ? t('ciGo') : t('ciStart')}</Button></div>
      </div>
    </Card>
  );
}
