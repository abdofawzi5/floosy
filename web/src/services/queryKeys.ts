// The only place query keys are built: one key per data card, grouped by feature.
// Invalidate with a group prefix (e.g. queryKeys.ref.all) to refresh every card of that group.
export type Month = string; // 'YYYY-MM'
export type Filters = Readonly<Record<string, string | number | boolean | readonly string[] | null>>;

export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    session: () => ['auth', 'session'] as const,
  },
  ref: {
    all: ['ref'] as const,
    categories: () => ['ref', 'categories'] as const,
    merchants: () => ['ref', 'merchants'] as const,
    tags: () => ['ref', 'tags'] as const,
    accounts: () => ['ref', 'accounts'] as const,
    settings: () => ['ref', 'settings'] as const,
    rates: () => ['ref', 'rates'] as const,
    latestBankSms: () => ['ref', 'latestBankSms'] as const,
    linkedCharges: () => ['ref', 'linkedCharges'] as const,
  },
  overview: {
    all: ['overview'] as const,
    totals: () => ['overview', 'totals'] as const,
    kpis: (month: Month) => ['overview', 'kpis', month] as const,
    spending: (month: Month) => ['overview', 'spending', month] as const,
    history: (month: Month) => ['overview', 'history', month] as const,
    trend: () => ['overview', 'trend'] as const,
    categoryChart: (month: Month) => ['overview', 'categoryChart', month] as const,
    tagChart: (month: Month) => ['overview', 'tagChart', month] as const,
    insights: (month: Month) => ['overview', 'insights', month] as const,
    reviewCount: () => ['overview', 'reviewCount'] as const,
    heatmap: (month: Month) => ['overview', 'heatmap', month] as const,
    leftToday: (month: Month) => ['overview', 'leftToday', month] as const,
    unusual: (month: Month) => ['overview', 'unusual', month] as const,
    letter: (month: Month) => ['overview', 'letter', month] as const,
    regret: () => ['overview', 'regret'] as const,
    /** Under regret(): a worth-it rating invalidates the prefix and refreshes this card too. */
    regretMonth: (month: Month) => ['overview', 'regret', month] as const,
  },
  transactions: {
    all: ['transactions'] as const,
    list: (filters: Filters) => ['transactions', 'list', filters] as const,
    sum: (filters: Filters) => ['transactions', 'sum', filters] as const,
    hidden: () => ['transactions', 'hidden'] as const,
    detail: (id: string) => ['transactions', 'detail', id] as const,
    tags: (id: string) => ['transactions', 'tags', id] as const,
    form: (id: string) => ['transactions', 'form', id] as const,
    merchantCount: (merchantId: string) => ['transactions', 'merchantCount', merchantId] as const,
  },
  review: {
    all: ['review'] as const,
    items: () => ['review', 'items'] as const,
    unreviewed: () => ['review', 'unreviewed'] as const,
    badge: () => ['review', 'badge'] as const, // nav badge count; under review.all so a Review change refreshes it
    missing: () => ['review', 'missing'] as const,
    suggestions: () => ['review', 'suggestions'] as const,
    rules: () => ['review', 'rules'] as const,
    fxRates: () => ['review', 'fxRates'] as const,
  },
  subscriptions: {
    all: ['subscriptions'] as const,
    list: () => ['subscriptions', 'list'] as const,
    links: () => ['subscriptions', 'links'] as const,
    merchants: (ids: readonly string[]) => ['subscriptions', 'merchants', ids] as const,
    charges: (linkId: string) => ['subscriptions', 'charges', linkId] as const,
    watch: () => ['subscriptions', 'watch'] as const,
    amountSuggest: (linkId: string) => ['subscriptions', 'amountSuggest', linkId] as const,
  },
  accounts: {
    all: ['accounts'] as const,
    list: () => ['accounts', 'list'] as const,
    tags: (id: string) => ['accounts', 'tags', id] as const,
    cashCheck: (month: Month) => ['accounts', 'cashCheck', month] as const,
  },
  merchants: {
    all: ['merchants'] as const,
    list: () => ['merchants', 'list'] as const,
    links: () => ['merchants', 'links'] as const,
  },
  checkin: {
    all: ['checkin'] as const,
    week: (weekStart: string) => ['checkin', 'week', weekStart] as const,
    done: () => ['checkin', 'done'] as const,
    prompt: (weekStart: string) => ['checkin', 'prompt', weekStart] as const,
    regret: (month: Month) => ['checkin', 'regret', month] as const,
  },
  report: {
    all: ['report'] as const,
    rows: (from: Month, to: Month) => ['report', 'rows', from, to] as const,
    dayRows: (month: Month) => ['report', 'dayRows', month] as const,
    accounts: () => ['report', 'accounts'] as const,
  },
  fees: {
    all: ['fees'] as const,
    totals: () => ['fees', 'totals'] as const,
  },
  usd: {
    all: ['usd'] as const,
    totals: () => ['usd', 'totals'] as const,
  },
  settings: {
    all: ['settings'] as const,
    categoryTags: (categoryId?: string) => ['settings', 'categoryTags', categoryId ?? null] as const,
    categoryUsage: (categoryId: string) => ['settings', 'categoryUsage', categoryId] as const,
    tagLinks: () => ['settings', 'tagLinks'] as const,
    tagRanges: () => ['settings', 'tagRanges'] as const,
    fxRates: () => ['settings', 'fxRates'] as const,
  },
} as const;

/** Everything an effective-tag change can move: a tag can flip is_spend, so totals, report, review, account, merchant and USD views follow. */
export const TAG_SPEND_KEYS: readonly (readonly string[])[] = [
  queryKeys.transactions.all, queryKeys.overview.all, queryKeys.report.all, queryKeys.review.all,
  queryKeys.accounts.all, queryKeys.merchants.all, queryKeys.usd.all,
];
