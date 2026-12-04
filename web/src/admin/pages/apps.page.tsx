import { ENROLL_PARAM } from '@ismou-workspace/contracts';
import { Fab, PageHeader, Stack } from '@ismou-workspace/ui';
import { useTranslator } from '@ismou-workspace/web-kit';
import { PlugsConnectedIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useHasPermission } from '../../shared/session/use-current-account';
import { useMessages } from '../../translations';
import { AppList } from '../features/apps/app-list';
import { EnrollmentSheet } from '../features/enrollment/enrollment-sheet';
import { RestrictedNotice } from '../features/restricted-notice';

/**
 * The enrolled apps. An administrator enrolls one from its address (the floating button), or
 * comes from the app itself: an unenrolled app links here with its URL (`ENROLL_PARAM`), and its
 * review opens at once.
 */
export function AppsPage() {
  const translator = useTranslator();
  const t = useMessages().admin;
  const canRead = useHasPermission('admin:apps:read');
  const canEnroll = useHasPermission('admin:apps:write');
  const [searchParams, setSearchParams] = useSearchParams();
  const appUrl = searchParams.get(ENROLL_PARAM) ?? undefined;
  const [enrolling, setEnrolling] = useState(false);

  function changeEnrolling(open: boolean) {
    setEnrolling(open);
    if (!open && appUrl) {
      setSearchParams(
        (params) => {
          params.delete(ENROLL_PARAM);
          return params;
        },
        { replace: true },
      );
    }
  }

  return (
    <Stack gap="xl">
      <PageHeader title={translator.entity('app', 2)} description={t.apps.description} />
      {canRead ? <AppList /> : <RestrictedNotice description={t.apps.restricted} />}
      {canEnroll && (
        <>
          <Fab
            label={t.enrollment.title}
            icon={<PlugsConnectedIcon />}
            extended
            onClick={() => setEnrolling(true)}
          />
          <EnrollmentSheet
            open={enrolling || appUrl !== undefined}
            onOpenChange={changeEnrolling}
            appUrl={appUrl}
          />
        </>
      )}
    </Stack>
  );
}
