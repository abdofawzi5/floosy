import IconButton from '@mui/material/IconButton';
import { AppIcon } from '../../components/AppIcon';
import { Avatar } from '../../components/Avatar';
import { Combobox, type ComboOption } from '../../components/Combobox';
import { ListRow } from '../../components/ListRow';
import { Money } from '../../components/Money';
import { date, money } from '../../services/format';
import { nameOf } from '../../services/merchantsCalc';
import type { Merchant } from '../../types/domain';
import { NONE } from './useMerchantsPage';
import { count, type MerchantsT } from './count';

type Props = {
  m: Merchant;
  t: MerchantsT;
  lang: 'en' | 'ar';
  options: ComboOption[];
  onCategory: (categoryId: string | null) => void;
  onEdit: () => void;
  onMerge: () => void;
  onOpen: () => void;
};

/** One merchant: the body opens its transactions; category, rename and merge sit beside it, never inside the body button. */
export function MerchantRow({ m, t, lang, options, onCategory, onEdit, onMerge, onOpen }: Props) {
  const nm = nameOf(m);
  const none = !((m.tx_count ?? 0) > 0);
  const current = options.some((o) => o.value === m.category_id) ? m.category_id : NONE;
  const shown = options.find((o) => o.value === current)?.label ?? t('no_cat');
  const renamed = m.display_name?.trim() && m.display_name.trim() !== m.id;
  const txs = count(t, lang, 'tx', m.tx_count ?? 0);
  return (
    <div className={`flex flex-col border-b border-solid sm:flex-row sm:items-center sm:gap-2 ${none ? 'opacity-70' : ''}`} style={{ borderColor: 'var(--mui-palette-divider)' }}>
      <div className="min-w-0 flex-1">
        <ListRow
          lead={<Avatar name={nm} merchantLogo={m.logo_data} />}
          title={<bdi className="[overflow-wrap:anywhere]">{nm}</bdi>}
          meta={<>
            {renamed && <div>{t('bank')} <bdi dir="ltr" className="font-mono">{m.id}</bdi></div>}
            <div>{none ? t('no_tx') : `${txs} · ${t('last', { d: date(m.last_seen ?? '', lang, { day: 'numeric', month: 'short', year: 'numeric' }) })}`}</div>
          </>}
          end={none ? <span aria-hidden>—</span> : <Money amount={Number(m.spent_egp)} lang={lang} />}
          label={t('show_x', { n: nm, c: txs, m: none ? t('no_tx') : money(Number(m.spent_egp), 'EGP', lang) })}
          onClick={onOpen}
        />
      </div>
      <div className="flex items-center gap-1 pb-2 ps-14 sm:pb-0 sm:ps-0">
        <div className="w-48">
          <Combobox
            label={t('cat_aria', { n: nm, c: shown })} chip options={options} value={current} onChange={onCategory}
            noOptionsText={t('noMatch')} clearText={t('clearList')} openText={t('open')} closeText={t('closeList')}
          />
        </div>
        <IconButton aria-label={t('ren_x', { n: nm })} title={t('ren_x', { n: nm })} onClick={onEdit}><AppIcon name="pencil" /></IconButton>
        <IconButton aria-label={t('mrg_x', { n: nm })} title={t('mrg_x', { n: nm })} onClick={onMerge}><AppIcon name="merge" /></IconButton>
      </div>
    </div>
  );
}
