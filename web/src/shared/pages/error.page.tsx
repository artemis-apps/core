import { RouteErrorMessage } from '@ismou-workspace/ui';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { CORE_WEB_PATHS } from '../../app.paths';
import { useMessages } from '../../translations';
import { CoreLocale } from '../session/core-locale-route';

const NOT_FOUND = 404;

function CoreRouteError() {
  const t = useMessages().frame;
  const error = useRouteError();

  return (
    <RouteErrorMessage
      notFound={isRouteErrorResponse(error) && error.status === NOT_FOUND}
      homeLink={<Link to={CORE_WEB_PATHS.home}>{t.backHome}</Link>}
    />
  );
}

/** Unknown routes and unexpected rendering errors, in any interface of the core. */
export function ErrorPage() {
  return (
    <CoreLocale>
      <CoreRouteError />
    </CoreLocale>
  );
}
