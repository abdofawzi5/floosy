import { Ltr } from '../../components/Ltr';
import { useState } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { DataTable } from '../../components/DataTable';
import { StateEmpty } from '../../components/StateEmpty';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { settingsStrings } from '../../i18n/settings';
import { useT } from '../../i18n/useT';
import { monthLabel } from '../../services/format';
import { fmtRate, rateRows } from '../../services/settingsCalc';
import { useUiStore } from '../../stores/uiStore';
import { useRates } from '../reference/hooks';
import { RateDialog, type RateTarget } from './RateDialog';
import { useFxSources } from './useSettingsData';

const ltr = (text: string) => <Ltr>{text}</Ltr>;

/** Settings > Rates: the USD rate of every month, with add/edit. */
export function RatesPanel() {
  const t = useT(settingsStrings);
  const lang = useUiStore((s) => s.lang);
  const rates = useRates();
  const sources = useFxSources();
  const [target, setTarget] = useState<RateTarget | null>(null);

  const title = t('ratesTitle');
  if (rates.isPending || sources.isPending) return <StateLoading label={t('loading')} />;
  if (rates.isError || sources.isError) {
    return <StateError title={t('errTitle')} body={t('errBody')} retryLabel={t('retry')} onRetry={() => { void rates.refetch(); void sources.refetch(); }} />;
  }
  const rows = rateRows(rates.data, sources.data);
  const sourceText = (s: string | null) => (s === 'api' ? t('api') : s === 'manual' ? t('manual') : (s ?? '—'));

  return (
    <Card title={title}>
      <Typography variant="body2" color="text.secondary" className="mb-3">{t('ratesHelp')}</Typography>
      {rows.length === 0 ? <StateEmpty title={t('noRates')} /> : (
        <DataTable caption={title} numericCols={[1]} heads={[t('month'), t('rate'), t('source'), t('actions')]}
          rows={rows.map((r) => {
            const ml = monthLabel(r.month, lang);
            const action = t(r.exists ? 'editRate' : 'addRate');
            const own = r.kind === 'own' ? r.rate : null;
            return [
              ml,
              r.kind === 'own' ? ltr(fmtRate(r.rate ?? 0))
                : r.kind === 'estimate' ? <Chip tone="warning" label={t('estimate', { m: monthLabel(r.rateMonth ?? r.month, lang), r: fmtRate(r.rate ?? 0) })} />
                : <Chip tone="error" label={t('noRate')} />,
              r.exists ? sourceText(r.source) : '—',
              <Button key="act" size="small" aria-label={`${action} · ${ml}`} sx={{ minHeight: 44 }}
                onClick={() => setTarget({ month: r.month, current: r.exists ? own : null, exists: r.exists })}>{action}</Button>,
            ];
          })} />
      )}
      {target && <RateDialog key={target.month} target={target} onClose={() => setTarget(null)} />}
    </Card>
  );
}
