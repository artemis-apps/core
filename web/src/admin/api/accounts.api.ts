import {
  AccountListSchema,
  AccountWithPermissionsSchema,
  CORE_API_PATHS,
  fillPath,
  type PermissionsUpdate,
} from '@ismou-workspace/contracts';
import { fetchJson } from '@ismou-workspace/web-kit';

export function fetchAccounts(signal?: AbortSignal) {
  return fetchJson(CORE_API_PATHS.accounts, AccountListSchema, { signal });
}

export function updateAccountPermissions(accountId: string, update: PermissionsUpdate) {
  return fetchJson(
    fillPath(CORE_API_PATHS.accountPermissions, { accountId }),
    AccountWithPermissionsSchema,
    { method: 'PUT', body: update },
  );
}
