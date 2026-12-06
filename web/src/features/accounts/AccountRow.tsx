import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Avatar } from '../../components/Avatar';
import { ListRow } from '../../components/ListRow';
import { Money } from '../../components/Money';
import { TagChip } from '../../components/TagChip';
import { accountsStrings } from '../../i18n/accounts';
import { useT } from '../../i18n/useT';
import { accountKind, mask } from '../../services/accountsCalc';
import { date, money } from '../../services/format';
import { accountName, name as tagName, palVar } from '../../services/referenceHelpers';
import { useUiStore } from '../../stores/uiStore';
import type { AccountItem } from '../../services/accountsData';
import type { Tag } from '../../types/domain';

const MAX_TAGS = 3;

type Props = { account: AccountItem; tags: readonly Tag[]; onEdit: (a: AccountItem) => void };

/** One account: a row that opens its transactions, and a pencil that opens the edit dialog (outside the row button). */
export function AccountRow({ account: a, tags, onEdit }: Props) {
  const t = useT(accountsStrings);
  const lang = useUiStore((s) => s.lang);
  const nm = accountName(a, [], lang);
  const kind = accountKind(a);
  const count = a.tx_count ?? 0;
  const none = count === 0;
  const m = mask(a.id);
  const own = (a.tag_ids ?? []).map((id) => tags.find((g) => g.id === id)).filter((g): g is Tag => g != null);
  const kindText = kind === 'cash' ? t('cash') : [a.bank, t(kind)].filter(Boolean).join(' · ');
  const txs = count === 1 ? t('ntx1') : t('ntx', { n: count });
  const last = a.last_seen ? t('last', { d: date(a.last_seen, lang, { day: 'numeric', month: 'short', year: 'numeric' }) }) : '';
  const spent = Number(a.spent_egp ?? 0);
  const label = [
    t('open', { a: nm }), kindText, m, none ? t('notx') : `${txs}. ${money(spent, 'EGP', lang)}`,
    own.length ? t('tagsof', { t: own.map((g) => tagName(g, lang)).join(', ') }) : t('notags'),
  ].filter(Boolean).join('. ');
  return (
    <div className={none ? 'opacity-70' : undefined}>
      <ListRow
        lead={<Avatar name="" icon={kind === 'cash' ? 'banknote' : 'card'} />}
        title={<bdi>{nm}</bdi>}
        meta={(
          <>
            <div>{kindText}{m && <> · <bdi dir="ltr" style={{ fontFamily: 'var(--font-mono)' }}>{m}</bdi></>}</div>
            <div>{none ? t('notx') : `${txs}${last && ` · ${last}`}`}</div>
          </>
        )}
        chip={own.length ? (
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {own.slice(0, MAX_TAGS).map((g) => <TagChip key={g.id} name={tagName(g, lang)} color={palVar(g.color, g.color_hex)} />)}
            {own.length > MAX_TAGS && <Typography variant="body2" color="text.secondary" title={t('more', { n: own.length - MAX_TAGS })}>{`+${own.length - MAX_TAGS}`}</Typography>}
          </div>
        ) : undefined}
        end={none ? <Typography color="text.secondary">—</Typography> : <Money amount={spent} lang={lang} />}
        label={label}
        onClick={() => { location.hash = `#transactions?account=${encodeURIComponent(a.id)}`; }}
        action={(
          <IconButton aria-label={t('edit', { a: nm })} title={t('edit', { a: nm })} onClick={() => onEdit(a)} sx={{ width: 44, height: 44 }}>
            <AppIcon name="pencil" />
          </IconButton>
        )}
      />
    </div>
  );
}
