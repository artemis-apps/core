import { PageHeader, Stack } from '@ismou-workspace/ui';
import { Navigate } from 'react-router';
import { useMessages } from '../../translations';
import { useAdminNavigation } from '../features/layout/use-admin-navigation';
import { RestrictedNotice } from '../features/restricted-notice';

/** `/admin` opens the first page the account may see, or says there is none. */
export function AdminHomePage() {
  const t = useMessages().admin.home;
  const [first] = useAdminNavigation();
  if (first) return <Navigate replace to={first.to} />;

  return (
    <Stack gap="xl">
      <PageHeader title={t.title} />
      <RestrictedNotice description={t.restricted} />
    </Stack>
  );
}
