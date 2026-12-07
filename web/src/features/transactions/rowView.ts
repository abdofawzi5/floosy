import type { TransactionKey } from '../../i18n/transactions';
import type { AccountRef } from '../../services/transactionsData';
import type { Category, MerchantRef } from '../../types/domain';
import type { Lang } from '../../services/format';
import { accountName, name, palVar, rowLabel as titleOf } from '../../services/referenceHelpers';
import { amountOf, chipOf, isSpend, kindIcon, rowLabel, type RowAmount, type RowChip, type TxItem } from '../../services/transactionRow';

export type RowContext = {
  lang: Lang;
  categories: readonly Category[];
  merchants: readonly MerchantRef[];
  accounts: readonly AccountRef[];
  text: (key: TransactionKey) => string;
};
export type RowView = {
  item: TxItem; title: string; meta: string; label: string; amount: RowAmount; chip: RowChip | null; reviewed: boolean;
  /** A category tile (icon on colour) for spending rows, a plain kind icon otherwise. */
  icon: string; color?: string;
};

const KIND_KEY: Record<string, TransactionKey> = {
  charge: 'k_charge', refund: 'k_refund', declined: 'k_declined', atm: 'k_atm', xfer_out: 'k_xfer_out', xfer_in: 'k_xfer_in',
  salary: 'k_salary', card_payment: 'k_card_payment', cash_expense: 'k_cash_expense',
};
/** Text key of a chip; the row shows its label through the same table. */
export const CHIP_KEY: Record<RowChip, TransactionKey> = {
  declined: 'c_declined', rate_pending: 'c_rate_pending', hidden: 'c_hidden', not_exp: 'c_not_exp', manual: 'c_manual',
};

export function rowView(x: TxItem, c: RowContext): RowView {
  const spend = isSpend(x);
  const cat = spend ? c.categories.find((k) => k.id === x.category_id) : undefined;
  const kindName = c.text(KIND_KEY[x.kind ?? ''] ?? 'k_other');
  const title = titleOf(x, c.merchants) || kindName;
  const first = x.kind === 'declined' ? '' : spend ? (cat ? name(cat, c.lang) : c.text('uncat')) : kindName;
  const meta = [first, accountName(x.account_id, c.accounts, c.lang)].filter(Boolean).join(' · ');
  const amount = amountOf(x, spend);
  const chip = chipOf(x, spend);
  const reviewed = x.reviewed === true;
  return {
    item: x, title, meta, amount, chip, reviewed,
    label: rowLabel(title, amount, meta, [chip && c.text(CHIP_KEY[chip]), reviewed && c.text('c_reviewed')].filter(Boolean).join(', ') || undefined, c.lang),
    icon: spend ? (cat?.icon ?? 'tag') : kindIcon(x.kind),
    color: spend ? palVar(cat?.color, cat?.color_hex) : undefined,
  };
}
