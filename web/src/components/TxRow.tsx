import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import type { Lang } from '../services/format';
import { ListRow } from './ListRow';
import { Money } from './Money';

export type TxRowProps = {
  /** The avatar / category tile. */
  lead?: ReactNode;
  title: string;
  /** Already joined text: date, category or kind, account. */
  meta?: string;
  /** At most the status chips (declined, pending, hidden, not an expense, manual). */
  chips?: ReactNode;
  amount: number;
  currency?: string;
  lang: Lang;
  /** Show + for money in. */
  sign?: boolean;
  /** Amount is not counted as spending: shown muted (the chip says why in text). */
  muted?: boolean;
  /** Declined: amount struck through. */
  struck?: boolean;
  /** The one accessible name (title, amount, meta, chip text). */
  label?: string;
  /** Extra control after the amount (receipt / charges button), built by the screen. */
  action?: ReactNode;
  onClick?: () => void;
};

/** The one transaction row. No fetching: the caller passes what a click does. */
export function TxRow({ lead, title, meta, chips, amount, currency, lang, sign, muted, struck, label, action, onClick }: TxRowProps) {
  return (
    <ListRow
      lead={lead}
      title={<Box component="span" dir="auto">{title}</Box>}
      meta={meta}
      chip={chips}
      label={label}
      action={action}
      onClick={onClick}
      end={
        <Box component="span" sx={{ color: muted ? 'text.secondary' : 'text.primary', textDecoration: struck ? 'line-through' : 'none' }}>
          <Money amount={amount} currency={currency} lang={lang} sign={sign} />
        </Box>
      }
    />
  );
}
