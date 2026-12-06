/** The only transaction kinds that are spending: they have cards and a rating. */
export const SPEND_KINDS = ['charge', 'refund', 'cash_expense'] as const;
export const EXPENSE = SPEND_KINDS;
