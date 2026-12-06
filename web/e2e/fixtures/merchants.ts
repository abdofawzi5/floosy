import type { Tables } from './tables';

// Made-up merchants (v_merchants rows) and categories.
const merchant = (id: string, display_name: string | null, tx_count: number, spent_egp: number) => ({
  id, display_name, tx_count, spent_egp, last_seen: '2026-11-20T10:00:00Z', app_domain: null, category_id: 'food', category_source: 'manual', logo_data: null,
});
const category = (id: string, name: string) => ({
  id, name, name_ar: null, type: 'expense', icon: 'utensils', color: 0, color_hex: null, disabled: false,
});

export const merchantTables: Tables = {
  v_merchants: [merchant('SAMPLE SHOP 1', 'Sample Shop', 5, 500), merchant('DEMO CAFE 2', 'Demo Cafe', 2, 120), merchant('EMPTY 3', null, 0, 0)],
  categories: [category('food', 'Food'), category('bills', 'Bills')],
  subscription_links: [],
};
