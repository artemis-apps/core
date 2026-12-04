import {
  type AccountList,
  type AccountWithPermissions,
  CORE_API_PATHS,
  PermissionsUpdateSchema,
} from '@ismou-workspace/contracts';
import { validate } from '@ismou-workspace/server-kit';
import { Hono } from 'hono';
import type { RequirePermissions } from '../sessions/require-permissions.middleware';
import type { AccountService } from './account.service';

export interface AccountRoutesOptions {
  accountService: AccountService;
  requirePermissions: RequirePermissions;
}

export function createAccountRoutes({ accountService, requirePermissions }: AccountRoutesOptions) {
  return new Hono()
    .get(CORE_API_PATHS.accounts, requirePermissions('admin:accounts:read'), (context) =>
      context.json({ accounts: accountService.list() } satisfies AccountList),
    )
    .put(
      CORE_API_PATHS.accountPermissions,
      requirePermissions('admin:accounts:write'),
      validate('json', PermissionsUpdateSchema),
      (context) => {
        const { permissions } = context.req.valid('json');
        const updated = accountService.updatePermissions(
          context.req.param('accountId'),
          permissions,
          context.get('current').account.id,
        );
        return context.json(updated satisfies AccountWithPermissions);
      },
    );
}
