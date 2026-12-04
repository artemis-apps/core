import { useMutation, useQueryClient } from '@tanstack/react-query';
import { setCurrentPreferences } from '../../../shared/session/use-current-session';
import { updatePreferences } from '../../api/account.api';

/** Saves the preferences; every screen of the core follows at once (its language). */
export function useUpdatePreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updatePreferences,
    onSuccess: (preferences) => setCurrentPreferences(queryClient, preferences),
  });
}
