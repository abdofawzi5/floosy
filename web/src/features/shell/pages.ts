import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { PageProps, RouteName } from '../../services/routes';

// Every route, registered once (task 374). Screen tasks replace only src/pages/<route>/index.tsx.
export const PAGES: Record<RouteName, LazyExoticComponent<ComponentType<PageProps>>> = {
  overview: lazy(() => import('../../pages/overview/index')),
  transactions: lazy(() => import('../../pages/transactions/index')),
  review: lazy(() => import('../../pages/review/index')),
  subscriptions: lazy(() => import('../../pages/subscriptions/index')),
  merchants: lazy(() => import('../../pages/merchants/index')),
  accounts: lazy(() => import('../../pages/accounts/index')),
  report: lazy(() => import('../../pages/report/index')),
  checkin: lazy(() => import('../../pages/checkin/index')),
  settings: lazy(() => import('../../pages/settings/index')),
};
