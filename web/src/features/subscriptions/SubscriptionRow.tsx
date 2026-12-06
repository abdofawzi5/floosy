import type { ReactNode } from 'react';
import IconButton from '@mui/material/IconButton';
import { AppIcon } from '../../components/AppIcon';
import { Avatar } from '../../components/Avatar';
import { CategoryChip } from '../../components/CategoryChip';
import { ChargesButton } from '../../components/ChargesButton';
import { Chip, type ChipTone } from '../../components/Chip';
import { ListRow } from '../../components/ListRow';
import { Money } from '../../components/Money';
import { subscriptionsStrings } from '../../i18n/subscriptions';
import { useT } from '../../i18n/useT';
import { money } from '../../services/format';
import { name as categoryName } from '../../services/referenceHelpers';
import type { RowChip, RowModel } from '../../services/subRowCalc';
import { priceUpText, rowLines } from '../../services/subRowText';
import { useUiStore } from '../../stores/uiStore';
import { useCategories } from '../reference/hooks';
import type { SubDialogApi } from './dialogs';

const TONE: Record<RowChip['kind'], ChipTone> = { failing: 'error', stopped: 'warning', priceUp: 'warning', diff: 'warning', none: 'info', unlinked: 'info' };

type Props = {
  model: RowModel;
  api: SubDialogApi;
  /** Inside a group: no avatar (the group header carries it). */
  grouped?: boolean;
  /** A chip from the watch cards. It replaces the row's own chip, except that no-charge and price-differs chips win unless the row is stopped or failing. */
  extraChip?: ReactNode;
};

/** The one Subscriptions row: tap opens the link dialog; the receipt and pencil buttons sit beside it. */
export function SubscriptionRow({ model: m, api, grouped = false, extraChip }: Props) {
  const t = useT(subscriptionsStrings);
  const lang = useUiStore((s) => s.lang);
  const category = useCategories().data?.find((c) => c.id === m.categoryId);
  const lines = rowLines(m, lang, t);
  const chip = m.chip;
  const hard = chip?.kind === 'failing' || chip?.kind === 'stopped';
  const own = chip?.kind === 'none' || chip?.kind === 'diff'; // Failing > Probably stopped > Price differs > No charge > Not linked
  const chipLabel = !chip ? '' : chip.kind === 'priceUp' ? priceUpText(chip, lang)
    : t(({ failing: 'failing', stopped: 'stopped', diff: 'c_diff', none: 'c_none', unlinked: 'c_unl' } as const)[chip.kind]);
  const shownChip = extraChip && (hard || !own) ? extraChip : chip && <Chip tone={TONE[chip.kind]} label={chipLabel} />;
  const label = `${t(m.linked ? 'edit_x' : 'link_x', { n: m.name })}, ${money(m.price, m.currency, lang)}`;
  const canAct = !m.orphan && m.mid;

  return (
    <ListRow
      lead={grouped ? undefined : <Avatar name={m.name} linkLogo={m.linkLogo} merchantLogo={m.merchantLogo} />}
      title={<bdi>{m.name}</bdi>}
      meta={
        <>
          {lines.plan && <div>{lines.plan}</div>}
          {category && <CategoryChip name={categoryName(category, lang)} disabledLabel={category.disabled ? t('disabled') : undefined} />}
          {lines.when && <div>{lines.when}</div>}
        </>
      }
      chip={shownChip}
      end={<Money amount={m.price} currency={m.currency} lang={lang} />}
      label={label}
      onClick={() => api.open({ kind: 'link', rowId: m.id })}
      action={canAct ? (
        <>
          <ChargesButton label={t('chg_x', { n: m.name })} onClick={() => api.open({ kind: 'charges', rowId: m.id })} />
          <IconButton aria-label={t('ren_x', { n: m.name })} onClick={() => api.open({ kind: 'merchant', merchantId: m.mid })} sx={{ width: 44, height: 44 }}>
            <AppIcon name="pencil" />
          </IconButton>
        </>
      ) : undefined}
    />
  );
}
