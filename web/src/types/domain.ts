import type { Database } from './database';

type Tables = Database['public']['Tables'];
type Views = Database['public']['Views'];

export type Transaction = Views['v_transactions']['Row'];
export type Category = Tables['categories']['Row'];
export type Merchant = Views['v_merchants']['Row'];
export type Tag = Tables['tags']['Row'];
export type Account = Views['v_accounts']['Row'];
export type Settings = Tables['settings']['Row'];
export type Rate = Views['v_month_rates']['Row'];
export type SubscriptionLink = Tables['subscription_links']['Row'];
export type TagRange = Pick<Tables['tag_ranges']['Row'], 'tag_id' | 'since' | 'until'>;
export type Subscription = Tables['subscriptions']['Row'];
export type ReviewItem = Views['v_review']['Row'];
export type MonthlySummary = Views['v_monthly_summary']['Row'];
export type MonthlyTotals = Views['v_monthly_totals']['Row'];
export type MonthlyLetter = Tables['monthly_letters']['Row'];
// Feature flags are stored as JSON in settings.features.
export type Flags = Settings['features'];
// What every screen needs of a merchant: never logo_data, which is too heavy to load everywhere.
export type MerchantRef = Pick<Database['public']['Tables']['merchants']['Row'], 'id' | 'display_name' | 'category_id'>;
