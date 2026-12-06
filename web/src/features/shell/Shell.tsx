import { Suspense } from 'react';
import AppBar from '@mui/material/AppBar';
import Badge from '@mui/material/Badge';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Logo } from '../../components/Logo';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { Toast } from '../../components/Toast';
import { TransactionDetailHost } from '../transactions/TransactionDetail';
import { AddTransactionFab, TransactionFormHost } from '../transactions/TransactionForm';
import { PrefToggles } from '../prefs/PrefToggles';
import { PageBoundary } from './PageBoundary';
import { PAGES } from './pages';
import { useRoute } from './useRoute';
import { ADD_ID } from '../../services/txDialogIds';
import { useUiStore } from '../../stores/uiStore';
import { useShell, type NavItem } from './useShell';

const inlineBadge = { '& .MuiBadge-badge': { position: 'static', transform: 'none' } };

function Brand({ label, wordmarkClass }: { label: string; wordmarkClass?: string }) {
  return (
    <Link href="#overview" underline="none" color="inherit" aria-label={label} className="flex min-h-11 items-center gap-2">
      <Logo />
      <Typography variant="h3" component="span" className={wordmarkClass}>{label}</Typography>
    </Link>
  );
}

function SideNav({ items, label }: { items: NavItem[]; label: string }) {
  return (
    <nav aria-label={label}>
      <List disablePadding className="grid gap-1">
        {items.map((i) => (
          <ListItemButton key={i.route} component="a" href={i.href} selected={i.current} aria-label={i.name} aria-current={i.current ? 'page' : undefined}>
            <ListItemIcon><AppIcon name={i.icon} /></ListItemIcon>
            <ListItemText primary={i.label} />
            {i.badge > 0 && <Badge badgeContent={i.badge} color="primary" max={999} sx={inlineBadge} />}
          </ListItemButton>
        ))}
      </List>
    </nav>
  );
}

function TabBar({ items, label, value }: { items: NavItem[]; label: string; value: string }) {
  return (
    <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-20 border-t border-line md:hidden">
      <BottomNavigation showLabels value={value} className="h-tabbar justify-start overflow-x-auto">
        {items.map((i) => (
          <BottomNavigationAction
            key={i.route} value={i.route} component="a" href={i.href} label={i.label} aria-label={i.name} aria-current={i.current ? 'page' : undefined}
            icon={<Badge badgeContent={i.badge} color="primary" max={999}><AppIcon name={i.icon} /></Badge>}
            className="shrink-0"
          />
        ))}
      </BottomNavigation>
    </nav>
  );
}

/** Signed-in layout: sidebar on desktop, top bar and bottom tabs on mobile, the current page in <main>. */
export function Shell() {
  const { name, params } = useRoute();
  const { t, items, tabs, settings, mainRef, signOut, skipToMain } = useShell(name);
  const openDialog = useUiStore((s) => s.openDialog);
  const Page = PAGES[name];
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[var(--sidebar-w)_1fr] md:items-start">
      <Link href="#main" onClick={skipToMain} className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:bg-panel focus:p-3">
        {t('skip')}
      </Link>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-4 border-e border-line bg-panel px-4 py-6 md:flex">
        <Brand label={t('brand')} />
        <Button variant="contained" startIcon={<AppIcon name="plus" />} onClick={() => openDialog(ADD_ID)}>{t('add')}</Button>
        <SideNav items={items} label={t('main')} />
        <div className="mt-auto grid gap-2">
          <PrefToggles />
          <Button onClick={signOut} startIcon={<AppIcon name="log-out" />} className="justify-start">{t('out')}</Button>
        </div>
      </aside>
      <div className="min-w-0">
        <AppBar position="sticky" color="inherit" className="md:hidden">
          <Toolbar className="min-h-[var(--topbar-h)] gap-2">
            <Brand label={t('brand')} wordmarkClass="max-[480px]:hidden" />
            <span className="grow" />
            <PrefToggles />
            {settings && (
              <IconButton href={settings.href} aria-label={settings.label} aria-current={settings.current ? 'page' : undefined}>
                <AppIcon name={settings.icon} />
              </IconButton>
            )}
            <IconButton onClick={signOut} aria-label={t('out')}><AppIcon name="log-out" /></IconButton>
          </Toolbar>
        </AppBar>
        <main ref={mainRef} id="main" tabIndex={-1} className="mx-auto w-full max-w-content p-4 pb-[calc(var(--tabbar-h)+var(--space-16))] outline-none md:p-8">
          <PageBoundary key={name} fallback={(retry) => <StateError title={t('loadFail')} body={t('loadFailBody')} retryLabel={t('retry')} onRetry={retry} />}>
            <Suspense fallback={<StateLoading label={t('loading')} />}>
              <Page params={params} />
            </Suspense>
          </PageBoundary>
        </main>
      </div>
      <TabBar items={tabs} label={t('main')} value={name} />
      <Toast />
      <TransactionDetailHost />
      <TransactionFormHost />
      <AddTransactionFab />
    </div>
  );
}
