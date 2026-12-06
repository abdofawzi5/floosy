import { Fragment } from 'react';
import Typography from '@mui/material/Typography';
import { DataTable } from '../../components/DataTable';
import { Money } from '../../components/Money';
import { subscriptionsStrings } from '../../i18n/subscriptions';
import { useT } from '../../i18n/useT';
import { money } from '../../services/format';
import { payModel } from '../../services/subRowCalc';
import { useUiStore } from '../../stores/uiStore';
import { usePayCard } from './hooks';
import { SubCardFrame } from './SubCardFrame';

/** "What you pay": per currency, monthly and yearly. The "about EGP" row is only for USD at the saved rate. */
export function PayCard() {
  const t = useT(subscriptionsStrings);
  const lang = useUiStore((s) => s.lang);
  const sep = lang === 'ar' ? '، ' : ', ';
  return (
    <SubCardFrame card={usePayCard()} title={t('pay')} rows={2}>
      {({ every, ctx }) => {
        const p = payModel(every, ctx.merchants, ctx.usdRate);
        const about = (n: number) => t('about', { a: money(n, 'EGP', lang) });
        const rows = [
          ...p.currencies.map((c) => [c.currency, <Money key="m" amount={c.month} currency={c.currency} lang={lang} />, <Money key="y" amount={c.year} currency={c.currency} lang={lang} />]),
          ...(p.usdAbout ? [[t('usd_egp'), about(p.usdAbout.month), about(p.usdAbout.year)]] : []),
        ];
        return (
          <div className="flex flex-col gap-2">
            {rows.length ? <DataTable caption={t('pay')} heads={[t('cur'), t('mcost'), t('ycost')]} rows={rows} numericCols={[1, 2]} />
              : <Typography color="text.secondary">{t('no_cost')}</Typography>}
            {p.yearly.length > 0 && (
              <Typography variant="body2" color="text.secondary">
                {t('bill_a')}
                {p.yearly.map((y, i) => (
                  <Fragment key={i}>{i > 0 && sep}<bdi>{y.name}</bdi> (<Money amount={y.amount} currency={y.currency} lang={lang} />)</Fragment>
                ))}
                {t('bill_b')}
              </Typography>
            )}
            <Typography variant="body2" color="text.secondary">
              {t('left_out')}
              {p.left.length > 0 && <> {t('left_cyc')}{p.left.map((n, i) => <Fragment key={i}>{i > 0 && sep}<bdi>{n}</bdi></Fragment>)}</>}
            </Typography>
          </div>
        );
      }}
    </SubCardFrame>
  );
}
