import type { AdminPermission } from '@ismou-workspace/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CURRENT_SESSION_QUERY_KEY } from '../../../shared/session/use-current-session';
import { fetchAccounts, updateAccountPermissions } from '../../api/accounts.api';

export const ACCOUNTS_QUERY_KEY = ['accounts'] as const;

/** `enabled: false` when the account may not list accounts (`admin:accounts:read`). */
export function useAccounts({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ACCOUNTS_QUERY_KEY,
    queryFn: ({ signal }) => fetchAccounts(signal),
    enabled,
  });
}

interface PermissionsChange {
  accountId: string;
  permissions: AdminPermission[];
}

export function useUpdatePermissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ accountId, permissions }: PermissionsChange) =>
      updateAccountPermissions(accountId, { permissions }),
    // The signed-in account may have edited its own permissions.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: CURRENT_SESSION_QUERY_KEY }),
      ]),
  });
}
