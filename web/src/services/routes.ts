// Hash routes: the same names and ?params as the old dashboard (web/app.js).
export const ROUTES = ['overview', 'transactions', 'review', 'subscriptions', 'merchants', 'accounts', 'report', 'checkin', 'settings'] as const;
export type RouteName = (typeof ROUTES)[number];
export type RouteParams = Readonly<Record<string, string>>;

/** Props every page receives from the router. */
export interface PageProps {
  params: RouteParams;
}

/** Mobile bottom tabs; the sidebar adds Check-in (flag) and Settings. */
export const TABS: readonly RouteName[] = ['overview', 'transactions', 'review', 'subscriptions', 'merchants', 'accounts', 'report'];
export const DEFAULT_ROUTE: RouteName = 'overview';

const isRoute = (name: string): name is RouteName => (ROUTES as readonly string[]).includes(name);

/** '#transactions?cat=x' -> { name: 'transactions', params: { cat: 'x' }, known: true }. Unknown names fall back to overview. */
export function parseHash(hash: string): { name: RouteName; params: RouteParams; known: boolean } {
  const [name = '', query = ''] = hash.replace(/^#/, '').split('?');
  const known = isRoute(name);
  return { name: known ? name : DEFAULT_ROUTE, params: Object.fromEntries(new URLSearchParams(query)), known };
}

/** Side nav order: tabs, then Check-in when its flag is on, then Settings. */
export const navRoutes = (checkin: boolean): RouteName[] => [...TABS, ...(checkin ? ['checkin' as const] : []), 'settings'];

/** Same screen in the old dashboard (web/index.html), kept until cutover (task 418). */
export function oldDashboardHref(name: RouteName, params: RouteParams): string {
  const query = new URLSearchParams(params).toString();
  return `index.html#${name}${query ? `?${query}` : ''}`;
}
