import { pluralForm } from '../../services/merchantsCalc';
import type { MerchantsKey } from '../../i18n/merchants';

export type MerchantsT = (key: MerchantsKey, vars?: Record<string, string | number>) => string;

/** "3 transactions" in the right plural form. kind: tx, mc (merchants) or ln (subscription links). */
export const count = (t: MerchantsT, lang: 'en' | 'ar', kind: 'tx' | 'mc' | 'ln', n: number): string =>
  t(`${kind}_${pluralForm(lang, n)}`, { n });
