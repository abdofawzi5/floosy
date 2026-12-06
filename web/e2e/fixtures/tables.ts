// Made-up REST rows, keyed by table or view name. Anything not listed answers [] (empty table).
export type Tables = Record<string, unknown[]>;

// Two review gaps (case A) so the nav badge reads 2. Names and numbers are invented.
export const reviewRows = [
  { merchant_id: 'm-1', example_sms: 'Sample text one', last_seen: '2026-01-05T10:00:00Z', total_egp: 10, tx_count: 1 },
  { merchant_id: 'm-2', example_sms: 'Sample text two', last_seen: '2026-01-06T10:00:00Z', total_egp: 20, tx_count: 2 },
];

export const settingsRow = (features: Record<string, boolean> = {}) => ({
  id: true, default_currency: 'EGP', features, updated_at: '2026-01-01T00:00:00Z',
});

export const defaultTables: Tables = {};
