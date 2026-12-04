import type { AvatarChoice } from '@ismou-workspace/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { setCurrentAccount } from '../../../shared/session/use-current-session';
import { regenerateAvatar, uploadAvatar } from '../../api/account.api';

/** Saves the picture picked in the dialog; the frame (account menu) shows it at once. */
export function useChangeAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (choice: AvatarChoice) =>
      choice.kind === 'photo' ? uploadAvatar(choice.file) : regenerateAvatar({ seed: choice.seed }),
    onSuccess: (current) => setCurrentAccount(queryClient, current),
  });
}
