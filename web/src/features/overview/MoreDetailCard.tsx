import type { ReactNode } from 'react';
import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { DataTable } from '../../components/DataTable';
import { Disclosure } from '../../components/Disclosure';
import { Money } from '../../components/Money';
import { overviewStrings } from '../../i18n/overview';
import { useT } from '../../i18n/useT';
import { useUiStore } from '../../stores/uiStore';
import { useDetailCard } from './heroHooks';

/** Two closed panels: what counts as an expense, and money moving that is not spent. */
export function MoreDetailCard({ month }: { month: string }) {
  const t = useT(overviewStrings);
  const lang = useUiStore((s) => s.lang);
  const { view, currency } = useDetailCard(month);
  if (!view) return null;
  const M = (v: number) => <Money amount={v} currency={currency} lang={lang} />;
  const label = (text: string, hint?: string): ReactNode => (hint ? <span>{text} <Typography component="small" variant="body2" color="text.secondary">{hint}</Typography></span> : text);
  const heads = [t('colItem'), t('colAmount')];
  return (
    <Card title={t('more')}>
      <Disclosure label={t('incl')}>
        <DataTable caption={t('incl')} heads={heads} numericCols={[1]} rows={[
          [t('iCard'), M(view.card)],
          [label(t(view.allUsd ? 'iUsd' : 'iForeign'), view.foreignCount ? t('iForeignHint', { n: view.foreignCount }) : undefined), M(view.foreign)],
          [t('iCash'), M(view.cash)], [t('iRef'), M(-view.refunds)],
          [<strong key="t">{t('iTotal')}</strong>, <strong key="v">{M(view.spent)}</strong>],
        ]} />
      </Disclosure>
      <Disclosure label={t('moving')}>
        <Typography variant="body2" color="text.secondary">{t('mvNote')}</Typography>
        <DataTable caption={t('moving')} heads={heads} numericCols={[1]} rows={[
          [label(t('mAtm'), t('mAtmHint')), M(view.withdrawn)], [label(t('mCash'), t('mCashHint')), M(view.cash)],
          [t('mIn'), M(view.xIn)], [t('mOut'), M(view.xOut)], [t('mCard'), M(view.repaid)],
        ]} />
      </Disclosure>
    </Card>
  );
}
