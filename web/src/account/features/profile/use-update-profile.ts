import { useMutation, useQueryClient } from '@tanstack/react-query';
import { setCurrentAccount } from '../../../shared/session/use-current-session';
import { updateAccount } from '../../api/account.api';

/** Saves the profile; the frame (account menu) shows the new name and email at once. */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAccount,
    onSuccess: (current) => setCurrentAccount(queryClient, current),
  });
}
