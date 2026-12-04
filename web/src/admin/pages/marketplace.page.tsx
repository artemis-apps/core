import { Fab, PageHeader, Stack } from '@ismou-workspace/ui';
import { PlusIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { useHasPermission } from '../../shared/session/use-current-account';
import { useMessages } from '../../translations';
import { EnrollmentSheet } from '../features/enrollment/enrollment-sheet';
import { AddRepositoryDialog } from '../features/marketplace/add-repository-dialog';
import { MarketplaceList } from '../features/marketplace/marketplace-list';
import { RestrictedNotice } from '../features/restricted-notice';

/**
 * The marketplace: the apps of the repositories administrators trust, which Ismou downloads,
 * runs and enrolls in a click.
 */
export function MarketplacePage() {
  const t = useMessages().admin.marketplace;
  const canRead = useHasPermission('admin:apps:read');
  const canWrite = useHasPermission('admin:apps:write');
  const [adding, setAdding] = useState(false);
  /** The URL of the installed app being enrolled again (it was revoked). */
  const [enrolling, setEnrolling] = useState<string>();

  return (
    <Stack gap="xl">
      <PageHeader title={t.title} description={t.description} />
      {canRead ? (
        <MarketplaceList
          canWrite={canWrite}
          onEnroll={(installation) => setEnrolling(installation.url)}
        />
      ) : (
        <RestrictedNotice description={t.restricted} />
      )}
      {canWrite && (
        <>
          <Fab
            label={t.addRepository.title}
            icon={<PlusIcon />}
            extended
            onClick={() => setAdding(true)}
          />
          <AddRepositoryDialog open={adding} onOpenChange={setAdding} />
          <EnrollmentSheet
            open={enrolling !== undefined}
            onOpenChange={(open) => {
              if (!open) setEnrolling(undefined);
            }}
            appUrl={enrolling}
          />
        </>
      )}
    </Stack>
  );
}
