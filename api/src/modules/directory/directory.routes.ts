import {
  CORE_API_PATHS,
  type DirectoryAccountList,
  DirectoryQuerySchema,
} from '@ismou-workspace/contracts';
import { validate } from '@ismou-workspace/server-kit';
import { Hono } from 'hono';
import type { AccountService } from '../accounts/account.service';
import type { RequireAccount } from '../sessions/require-account.middleware';

export interface DirectoryRoutesOptions {
  accountService: AccountService;
  requireAccount: RequireAccount;
}

/** Other accounts, identity only: apps' servers read it to share resources between accounts. */
export function createDirectoryRoutes({ accountService, requireAccount }: DirectoryRoutesOptions) {
  return new Hono().get(
    CORE_API_PATHS.directory,
    requireAccount('directory:read'),
    validate('query', DirectoryQuerySchema),
    (context) => {
      context.header('Cache-Control', 'no-store');
      const query = context.req.valid('query');
      const accounts =
        'search' in query
          ? accountService.searchDirectory(query.search)
          : accountService.findInDirectory(query.ids);
      return context.json({ accounts } satisfies DirectoryAccountList);
    },
  );
}
