import { navigateToUrl } from '@ismou-workspace/web-kit';
import { useMutation } from '@tanstack/react-query';
import { CORE_WEB_PATHS } from '../../../app.paths';
import { deleteAccount } from '../../api/account.api';

/** Deletes the account, then reloads on the sign-in page so nothing of it stays in memory. */
export function useDeleteAccount() {
  return useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => navigateToUrl(CORE_WEB_PATHS.signIn),
  });
}
