import { useRef, useState } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Avatar } from '../../components/Avatar';
import { GroupBlock } from '../../components/GroupBlock';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { Segmented } from '../../components/Segmented';
import { StateEmpty } from '../../components/StateEmpty';
import { subscriptionsStrings } from '../../i18n/subscriptions';
import { useT } from '../../i18n/useT';
import { money } from '../../services/format';
import { filterLooks, groupHeader, rowModel, rowName, sections } from '../../services/subRowCalc';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';
import type { SubDialogApi } from './dialogs';
import { useListCard, type SubData } from './hooks';
import { SubCardFrame } from './SubCardFrame';
import { SubscriptionRow } from './SubscriptionRow';

type Filter = 'all' | 'look';

function Loaded({ data, api }: { data: SubData; api: SubDialogApi }) {
  const t = useT(subscriptionsStrings);
  const lang = useUiStore((s) => s.lang);
  const show = useToastStore((s) => s.show);
  const [filter, setFilter] = useState<Filter>('all');
  const listRef = useRef<HTMLDivElement>(null);
  const { every, ctx } = data;
  const looks = filterLooks(every);
  const nameOf = (r: (typeof every)[number]) => rowName(r, ctx.merchants);
  const items = sections(every, nameOf, filter === 'all' ? every : looks);
  const pick = (f: Filter) => {
    setFilter(f);
    show(t(f === 'look' ? 'now_look' : 'now_all', { n: looks.length }));
  };

  if (!every.length) return <StateEmpty title={t('empty')} body={t('empty_b')} />;
  return (
    <div className="flex flex-col gap-3">
      {filter === 'all' && looks.length > 0 && (
        <Notice
          kind="warn" title={t(looks.length === 1 ? 'look_1' : 'look_n', { n: looks.length })} body=""
          actions={<Button variant="outlined" sx={{ minHeight: 44 }} onClick={() => { pick('look'); listRef.current?.focus(); }}>{t('show')}</Button>}
        />
      )}
      <div>
        <Segmented
          label={t('f_label')} value={filter} onChange={pick}
          items={[{ value: 'all', label: `${t('f_all')} (${every.length})` }, { value: 'look', label: `${t('f_look')} (${looks.length})` }]}
        />
      </div>
      <div ref={listRef} tabIndex={-1}>
        {items.length === 0 && <Typography color="text.secondary">{t(filter === 'all' ? 'none_all' : 'none_look')}</Typography>}
        {items.map(({ group, rows }) => {
          if (!group) return rows.map((r) => <SubscriptionRow key={r.id} model={rowModel(r, ctx)} api={api} />);
          const h = groupHeader(group, rows.length);
          const sep = lang === 'ar' ? '، ' : ', ';
          const meta = [h.shown < h.total ? t('showing', { a: h.shown, b: h.total }) : t('links_n', { n: h.total }), h.stopped > 0 && t('not_cnt', { n: h.stopped })].filter(Boolean).join(' · ');
          return (
            <GroupBlock
              key={group.domain}
              lead={<Avatar name={group.name ?? ''} linkLogo={group.logo} />}
              title={group.name ?? ''} meta={meta}
              totals={h.months.length ? h.months.map((m) => <div key={m.currency}><Money amount={m.amount} currency={m.currency} lang={lang} /></div>) : t('not_counted')}
              totalLabel={h.months.map((m) => `${money(m.amount, m.currency, lang)} ${t('a_month')}`).join(sep) || t('not_counted')}
              per={h.months.length ? t('month') : undefined}
            >
              {rows.map((r) => <SubscriptionRow key={r.id} model={rowModel(r, ctx)} api={api} grouped />)}
            </GroupBlock>
          );
        })}
      </div>
    </div>
  );
}

/** Filter, "needs a look" notice, app groups and rows. */
export function SubscriptionList({ api }: { api: SubDialogApi }) {
  return <SubCardFrame card={useListCard()} rows={4}>{(data) => <Loaded data={data} api={api} />}</SubCardFrame>;
}
