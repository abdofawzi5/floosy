import type { ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { CategoryChip } from '../../components/CategoryChip';
import { ChargesButton } from '../../components/ChargesButton';
import { IconActionButton } from '../../components/IconActionButton';
import { Chip, type ChipTone } from '../../components/Chip';
import { ListRow } from '../../components/ListRow';
import { Money } from '../../components/Money';
import { subscriptionsStrings } from '../../i18n/subscriptions';
import { useT } from '../../i18n/useT';
import { money } from '../../services/format';
import { name as categoryName } from '../../services/referenceHelpers';
import type { RowChip, RowModel } from '../../services/subRowCalc';
import { priceUpText, rowLines } from '../../services/subRowText';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';
import { useSetNotSubscription } from '../merchants/hooks';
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

/** The one Subscriptions row: tap opens the link dialog; the receipt, pencil and "Not a subscription" buttons sit beside it. */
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
  // Not offered on a linked row: links are the owner's own and the flag never hides them (433).
  const canHide = canAct && !m.linked;
  const notSub = useSetNotSubscription();
  const hide = () => {
    const toast = useToastStore.getState().show;
    // The row is gone by the time "Undo" is pressed, so this uses mutateAsync (a per-call callback would not run).
    notSub.mutateAsync({ id: m.mid, value: true }).then(
      () => toast(t('ns_done', { n: m.name }), { label: t('lk_undo'), onClick: () => { notSub.mutateAsync({ id: m.mid, value: false }).catch(() => toast(t('ns_fail'))); } }),
      () => toast(t('ns_fail')),
    );
  };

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
          <IconActionButton icon="pencil" label={t('ren_x', { n: m.name })} onClick={() => api.open({ kind: 'merchant', merchantId: m.mid })} />
          {canHide && <IconActionButton icon="eye-off" label={t('ns_x', { n: m.name })} onClick={hide} />}
        </>
      ) : undefined}
    />
  );
}
