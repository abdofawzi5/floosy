import Box from '@mui/material/Box';
import type { Lang } from '../services/format';
import { moneyParts } from '../services/moneyParts';

type Props = {
  amount: number;
  lang: Lang;
  currency?: string;
  /** Show + for positive amounts (the minus sign is always shown). */
  sign?: boolean;
};

/** An amount: left-to-right, number in mono with tabular figures. The sign is text, never colour alone. */
export function Money({ amount, lang, currency = 'EGP', sign = false }: Props) {
  const { before, amt, after } = moneyParts(amount, currency, lang, sign);
  return (
    <Box component="span" dir="ltr" sx={{ unicodeBidi: 'isolate', whiteSpace: 'nowrap' }}>
      {before}
      <Box component="span" sx={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
        {amt}
      </Box>
      {after}
    </Box>
  );
}
