import { PageHeader, Stack } from '@ismou-workspace/ui';
import { useHasPermission } from '../../shared/session/use-current-account';
import { useMessages } from '../../translations';
import { ActivityLog } from '../features/activity/activity-log';
import { RestrictedNotice } from '../features/restricted-notice';

/** The activity log: who did what, from which application. */
export function LogsPage() {
  const t = useMessages().admin.logs;
  const canRead = useHasPermission('admin:logs:read');

  return (
    <Stack gap="xl">
      <PageHeader title={t.title} description={t.description} />
      {canRead ? <ActivityLog /> : <RestrictedNotice description={t.restricted} />}
    </Stack>
  );
}
