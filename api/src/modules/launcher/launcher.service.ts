import {
  type AccountWithPermissions,
  APP_PROTOCOL_PATHS,
  appEndpoint,
  CORE_ACCOUNT_PAGE_PATH,
  CORE_ADMIN_PAGE_PATH,
  CORE_BRAND_ICON_PATHS,
  isAdminPermission,
  type Launcher,
  type LauncherEntry,
} from '@ismou-workspace/contracts';
import type { AppService } from '../apps/app.service';

export interface LauncherServiceOptions {
  coreUrl: string;
  appService: AppService;
}

/**
 * What an account can open from the app switcher: its Account, every listed app (an editor other
 * apps send people to has no page of its own to open), then Admin.
 */
export function createLauncherService({ coreUrl, appService }: LauncherServiceOptions) {
  const coreEndpoint = (path: string) => new URL(path, coreUrl).toString();

  const accountEntry: LauncherEntry = {
    id: 'account',
    kind: 'account',
    name: 'Account',
    url: coreEndpoint(CORE_ACCOUNT_PAGE_PATH),
    iconUrl: coreEndpoint(CORE_BRAND_ICON_PATHS.account),
  };
  const adminEntry: LauncherEntry = {
    id: 'admin',
    kind: 'admin',
    name: 'Admin',
    url: coreEndpoint(CORE_ADMIN_PAGE_PATH),
    iconUrl: coreEndpoint(CORE_BRAND_ICON_PATHS.admin),
  };

  return {
    build({ permissions }: AccountWithPermissions): Launcher {
      const appEntries = appService
        .list()
        .filter((app) => app.listed)
        .map(
          (app): LauncherEntry => ({
            id: app.id,
            kind: 'app',
            name: app.name,
            url: app.url,
            iconUrl: appEndpoint(app.url, APP_PROTOCOL_PATHS.icon),
          }),
        );
      return {
        entries: [
          accountEntry,
          ...appEntries,
          // Administration comes last: it is where few people go, and rarely.
          ...(permissions.some(isAdminPermission) ? [adminEntry] : []),
        ],
      };
    },
  };
}

export type LauncherService = ReturnType<typeof createLauncherService>;
