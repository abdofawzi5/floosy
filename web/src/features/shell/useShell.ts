import { useEffect, useRef, type MouseEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useFlags } from '../reference/hooks';
import { isOn } from '../../services/flags';
import { queryKeys } from '../../services/queryKeys';
import { fetchReviewBadge } from '../../services/reviewBadge';
import { navRoutes, TABS, type RouteName } from '../../services/routes';
import { signOut } from '../../services/authService';
import { useToastStore } from '../../stores/toastStore';
import { shellStrings } from '../../i18n/shell';
import { useDocumentTitle } from '../../i18n/useDocumentTitle';
import { useT } from '../../i18n/useT';

const ICONS: Record<RouteName, string> = {
  overview: 'layout-dashboard', transactions: 'list', review: 'inbox', subscriptions: 'repeat', merchants: 'store',
  accounts: 'credit-card', report: 'chart-column', checkin: 'sparkles', settings: 'sliders-horizontal',
};

export interface NavItem {
  route: RouteName;
  href: string;
  label: string;
  /** Accessible name: the label, plus the count when a badge shows (this overrides the link's text, so the badge is not read twice). */
  name: string;
  icon: string;
  current: boolean;
  /** Review only: open gaps. 0 shows no badge. */
  badge: number;
}

/** Nav items, Review badge, Check-in flag, sign-out, title and focus for the current route. */
export function useShell(name: RouteName) {
  const t = useT(shellStrings);
  const badge = useQuery({ queryKey: queryKeys.review.badge(), queryFn: fetchReviewBadge }).data ?? 0;
  const checkin = isOn(useFlags().data ?? {}, 'checkin');
  // On success the auth event clears the cache and shows the login page.
  const out = useMutation({ mutationFn: signOut, onSuccess: (r) => { if (r === 'failed') useToastStore.getState().show(t('outFail')); } });
  const mainRef = useRef<HTMLElement>(null);
  useDocumentTitle(t(name));
  useEffect(() => { mainRef.current?.focus({ preventScroll: true }); }, [name]);

  const items: NavItem[] = navRoutes(checkin).map((route) => ({
    route, href: `#${route}`, label: t(route), name: route === 'review' && badge > 0 ? t('reviewCount', { n: badge }) : t(route), icon: ICONS[route], current: route === name, badge: route === 'review' ? badge : 0,
  }));
  return {
    t,
    items,
    tabs: items.filter((i) => TABS.includes(i.route)),
    settings: items.find((i) => i.route === 'settings'),
    mainRef,
    signOut: () => out.mutate(),
    // A real #main link would be read as a route; move focus instead.
    skipToMain: (e: MouseEvent) => { e.preventDefault(); mainRef.current?.focus(); },
  };
}
