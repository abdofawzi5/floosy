import { useState, type ReactNode } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { StateEmpty } from '../../components/StateEmpty';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { subscriptionsStrings } from '../../i18n/subscriptions';
import { useT } from '../../i18n/useT';
import { isOn } from '../../services/flags';
import { money } from '../../services/format';
import { rowModel, rowName } from '../../services/subRowCalc';
import { alerts, cancelCandidates, type CancelReason, type WatchAlert } from '../../services/subWatchCalc';
import { alertMessage, isolate, watchSubs } from '../../services/subWatchText';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';
import { useFlags } from '../reference/hooks';
import type { SubDialogApi } from './dialogs';
import { useChargeDates, useListCard, type SubData } from './hooks';
import { SubscriptionRow } from './SubscriptionRow';

const alertKey = (a: WatchAlert) => `${a.type}:${a.id}`;
const REASON: Record<CancelReason, 'r_price' | 'r_notWorth' | 'r_back'> = { price: 'r_price', notWorth: 'r_notWorth', back: 'r_back' };

function Watch({ data, api }: { data: SubData; api: SubDialogApi }) {
  const t = useT(subscriptionsStrings);
  const lang = useUiStore((s) => s.lang);
  const show = useToastStore((s) => s.show);
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(new Set()); // session only, by design
  const dates = useChargeDates(data.rows, true);
  const { rows, ctx } = data;
  const byId = new Map(rows.map((r) => [r.id, r]));
  const nameOf = (id: string) => { const r = byId.get(id); return r ? rowName(r, ctx.merchants) : id; };
  const perOf = (cycle: string | null) => t(cycle === 'Yearly' ? 'year' : 'month');

  const body = (title: string, sub: string, content: ReactNode) => <Card title={title}><Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{sub}</Typography>{content}</Card>;
  if (dates.isPending) return body(t('alerts'), t('alerts_sub'), <StateLoading label={t('loading')} rows={2} />);
  if (dates.isError) return body(t('alerts'), t('alerts_sub'), <StateError title={t('watch_err')} body={t('err_b')} retryLabel={t('retry')} onRetry={() => void dates.refetch()} />);

  const subs = watchSubs(rows);
  const list = alerts(subs, dates.data, ctx.today);
  const live = list.filter((a) => !dismissed.has(alertKey(a)));
  const cands = cancelCandidates(subs, dates.data, ctx.today, null, nameOf);
  const dismiss = (a: WatchAlert) => { setDismissed(new Set([...dismissed, alertKey(a)])); show(t('dismissed')); };

  return (
    <>
      {body(t('alerts'), t('alerts_sub'),
        !list.length ? <StateEmpty title={t('no_alerts')} body={t('no_alerts_b')} />
          : !live.length ? <Typography role="status" color="text.secondary">{t('all_dismissed')}</Typography>
            : live.map((a) => {
              const s = byId.get(a.id);
              if (!s) return null;
              const m = rowModel(s, ctx);
              return (
                <div key={alertKey(a)}>
                  <SubscriptionRow model={m} api={api} extraChip={<Chip tone={a.type === 'price' ? 'warning' : 'info'} label={t(`a_${a.type}`)} />} />
                  <div className="flex flex-wrap items-center gap-2 ps-2">
                    <Typography variant="body2" sx={{ flex: 1 }}>{alertMessage(a, s, perOf(m.cycle), lang, t)}</Typography>
                    <Button sx={{ minHeight: 44 }} aria-label={t('dismiss_l', { n: m.name })} onClick={() => dismiss(a)}>{t('dismiss')}</Button>
                  </div>
                </div>
              );
            }))}
      {body(t('cand'), t('cand_sub'), (
        <>
          {!cands.length ? <StateEmpty title={t('no_cand')} body={t('no_cand_b')} /> : cands.map((c) => {
            const s = byId.get(c.id);
            if (!s) return null;
            const m = rowModel(s, ctx);
            return (
              <div key={c.id}>
                <SubscriptionRow model={m} api={api} extraChip={c.reasons.map((w) => <Chip key={w} tone={w === 'back' ? 'info' : 'warning'} label={t(REASON[w], { p: c.pct ?? 0 })} />)} />
                <Typography variant="body2" color="text.secondary" className="ps-2">{t('yr_cost', { a: isolate(money(c.yearlyCost, m.currency, lang)) })}</Typography>
              </div>
            );
          })}
          <Typography variant="subtitle2" component="h3" sx={{ mt: 2 }}>{t('how_h')}</Typography>
          <Typography variant="body2">{t('how_lead')}</Typography>
          <ul className="ms-5 list-disc text-sm"><li>{t('how_price')}</li><li>{t('how_back')}</li></ul>
          <Typography variant="body2">{t('how_p')}</Typography>
        </>
      ))}
    </>
  );
}

/** Alerts and cancel candidates. Off unless the sub_watch flag is on; its extra query runs only then. */
export function WatchCards({ api }: { api: SubDialogApi }) {
  const t = useT(subscriptionsStrings);
  const flags = useFlags();
  const card = useListCard();
  if (!isOn(flags.data ?? {}, 'sub_watch')) return null;
  if (card.status === 'ready') return <Watch data={card.data} api={api} />;
  return (
    <Card title={t('alerts')}>
      {card.status === 'pending' ? <StateLoading label={t('loading')} rows={2} /> : <StateError title={t('watch_err')} body={t('err_b')} retryLabel={t('retry')} onRetry={card.retry} />}
    </Card>
  );
}
