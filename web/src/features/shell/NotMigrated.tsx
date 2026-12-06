import Button from '@mui/material/Button';
import { PageHeader } from '../../components/PageHeader';
import { StateEmpty } from '../../components/StateEmpty';
import { shellStrings } from '../../i18n/shell';
import { useT } from '../../i18n/useT';
import { oldDashboardHref, type PageProps, type RouteName } from '../../services/routes';

/** Placeholder page for a route whose screen task has not landed yet. */
export function NotMigrated({ route, params }: PageProps & { route: RouteName }) {
  const t = useT(shellStrings);
  return (
    <>
      <PageHeader title={t(route)} />
      <StateEmpty
        title={t('notMigrated')} body={t('notMigratedBody')}
        action={<Button variant="outlined" href={oldDashboardHref(route, params)}>{t('openOld')}</Button>}
      />
    </>
  );
}
