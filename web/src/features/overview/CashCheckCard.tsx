import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { Disclosure } from '../../components/Disclosure';
import { Meter } from '../../components/Meter';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { overviewInsightStrings } from '../../i18n/overviewInsights';
import { useT } from '../../i18n/useT';
import { date, money } from '../../services/format';
import { useUiStore } from '../../stores/uiStore';
import { addPrefillId } from '../../services/txFormCalc';
import { Fill } from './Fill';
import { InsightState } from './InsightState';
import { useCashCheckCard } from './insightHooks';

/** ATM cash of the last 30 days that no cash expense accounts for yet. A prompt, not a balance. */
export function CashCheckCard() {
  const t = useT(overviewInsightStrings);
  const lang = useUiStore((s) => s.lang);
  const openDialog = useUiStore((s) => s.openDialog);
  const { view, pending, failed, retry } = useCashCheckCard();
  if (failed || pending || !view) return <InsightState title={t('ccTitle')} failed={failed} retry={retry} />;
  const { check, pending: waiting } = view;
  const egp = (v: number) => <Money amount={v} lang={lang} />;
  const dFull = (day: string) => date(day, lang, { weekday: 'short', day: 'numeric', month: 'short' });
  const how = <Disclosure label={t('how')}><ul className="m-0 ps-5">{(['r1', 'r2', 'r3', 'r4'] as const).map((k) => <li key={k}><Typography variant="body2">{t(k)}</Typography></li>)}</ul></Disclosure>;
  const wait = waiting ? <Notice body={t(waiting === 1 ? 'pend' : 'pendN', { n: waiting })} /> : null;
  const sub = <Typography variant="body2" color="text.secondary">{t('ccSub')}</Typography>;
  if (!check.list.length) {
    return (
      <Card title={t('ccTitle')}>
        <div className="flex flex-col gap-2">{sub}{wait}<Typography>{t('ccEmpty')}</Typography><Typography variant="body2" color="text.secondary">{t('ccEmptyB')}</Typography>{how}</div>
      </Card>
    );
  }
  return (
    <Card title={t('ccTitle')}>
      <div className="flex flex-col gap-3">
        {sub}
        <div aria-live="polite">
          {check.open === 0 ? (
            <><Chip tone="success" icon={<AppIcon name="check" />} label={t('ok')} /><Typography variant="body2" color="text.secondary">{t('okB')}</Typography></>
          ) : (
            <>
              <Typography variant="h6" component="p"><Fill text={t('sum', { a: '{a}' })} parts={{ a: egp(check.left) }} /></Typography>
              <Typography variant="body2" color="text.secondary">{check.open === 1 ? t('sumB1') : t('sumB', { n: check.open })}</Typography>
            </>
          )}
        </div>
        {wait}
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {check.list.map((w) => {
            const fin = w.left <= 0;
            const msg = fin ? 'mOk' : w.logged > 0 ? 'mPart' : 'mNone';
            return (
              <li key={w.id} className="flex flex-col gap-2">
                <Typography><strong>{t('atm')}</strong> <Typography component="span" variant="body2" color="text.secondary">{dFull(w.day)}</Typography></Typography>
                <Typography><Fill text={t(msg, { a: '{a}', l: '{l}', t: '{t}', d: dFull(w.day) })} parts={{ a: egp(w.left), l: egp(w.left), t: egp(w.total) }} /></Typography>
                <Meter value={w.logged} max={w.total} label={t('of', { a: money(w.logged, 'EGP', lang), t: money(w.total, 'EGP', lang) })} decorative />
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone={fin ? 'success' : 'warning'} icon={<AppIcon name={fin ? 'check' : 'triangle-alert'} />} label={fin ? t('chipOk') : t('chipWarn')} />
                  <Typography variant="body2" color="text.secondary"><Fill text={t('of', { a: '{a}', t: '{t}' })} parts={{ a: egp(w.logged), t: egp(w.total) }} /></Typography>
                  {!fin && (
                    <Button variant="outlined" sx={{ minHeight: 44 }} aria-label={t('logL', { a: money(w.left, 'EGP', lang), d: dFull(w.day) })} onClick={() => openDialog(addPrefillId(w.left, w.day))}>{t('log')}</Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <Typography variant="body2" color="text.secondary">{t('note')}</Typography>
        {how}
      </div>
    </Card>
  );
}
