import { FullPageMessage, RetryMessage } from '@ismou-workspace/ui';
import { Navigate, Outlet, useLocation } from 'react-router';
import { CORE_WEB_PATHS } from '../../app.paths';
import { useMessages } from '../../translations';
import { withReturnTo } from './return-to';
import { CurrentAccountContext } from './use-current-account';
import { useCurrentSession } from './use-current-session';

/** Renders nested routes for a signed-in account; sends anyone else to sign in. */
export function SessionGate() {
  const t = useMessages();
  const session = useCurrentSession();
  const { pathname, search } = useLocation();

  if (session.isPending) return <FullPageMessage loading title={t.common.loading} />;

  if (session.isError) {
    return (
      <RetryMessage serviceName="Ismou" error={session.error} onRetry={() => session.refetch()} />
    );
  }

  if (!session.data.current) {
    return <Navigate replace to={withReturnTo(CORE_WEB_PATHS.signIn, `${pathname}${search}`)} />;
  }

  return (
    <CurrentAccountContext.Provider value={session.data.current}>
      <Outlet />
    </CurrentAccountContext.Provider>
  );
}
