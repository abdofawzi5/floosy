import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { Lang } from '../services/format';
import { ListRow } from './ListRow';
import { Money } from './Money';

export type TxRowProps = {
  /** The avatar / category tile. */
  lead?: ReactNode;
  title: string;
  /** Renders the title as this heading element (same look). Default: plain text. */
  heading?: 'h2' | 'h3' | 'h4';
  /** Already joined text: date, category or kind, account. */
  meta?: string;
  /** At most the status chips (declined, pending, hidden, not an expense, manual). */
  chips?: ReactNode;
  /** null: no amount to show (rendered as a dash). */
  amount: number | null;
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
export function TxRow({ lead, title, heading, meta, chips, amount, currency, lang, sign, muted, struck, label, action, onClick }: TxRowProps) {
  return (
    <ListRow
      lead={lead}
      title={heading
        ? <Typography component={heading} variant="inherit" dir="auto">{title}</Typography>
        : <Box component="span" dir="auto">{title}</Box>}
      meta={meta}
      chip={chips}
      label={label}
      action={action}
      onClick={onClick}
      end={
        <Box component="span" sx={{ color: muted ? 'text.secondary' : 'text.primary', textDecoration: struck ? 'line-through' : 'none' }}>
          {amount === null ? '—' : <Money amount={amount} currency={currency} lang={lang} sign={sign} />}
        </Box>
      }
    />
  );
}
