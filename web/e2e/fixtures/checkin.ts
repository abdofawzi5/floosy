import { weekWindow } from '../../src/services/checkinCalc';
import { settingsRow, type Tables } from './tables';

// Made-up rows inside the last finished Saturday..Friday week. Noon UTC is the same Cairo day.
const { end } = weekWindow(new Date().toISOString().slice(0, 10));
const at = `${end}T12:00:00Z`;
const base = { occurred_at: at, kind: 'charge', currency: 'EGP', merchant_id: null, category_override: null, tag_ids: [], inherited_tag_ids: [], worth_it: null };

export const checkinTables = (): Tables => ({
  settings: [settingsRow({ checkin: true })],
  categories: [{ id: 'food', name: 'Food', name_ar: 'طعام', type: 'expense', icon: 'utensils', color: 1, color_hex: null, disabled: false }],
  v_transactions: [
    { ...base, id: 't-1', description: 'Sample Cafe', amount: 40, amount_egp: 40, category_id: 'food' },
    { ...base, id: 't-2', description: 'Sample Shop', amount: 90, amount_egp: 90, category_id: 'uncategorised' },
  ],
});
