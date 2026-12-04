import { navigateToUrl } from '@ismou-workspace/web-kit';
import { useMutation, useQuery } from '@tanstack/react-query';
import { decideConsent, fetchConsentRequest } from '../api/consent.api';

/** What an app asks the signed-in account for, in the interaction `uid`. */
export function useConsentRequest(uid: string) {
  return useQuery({
    queryKey: ['consent', uid],
    queryFn: ({ signal }) => fetchConsentRequest(uid, signal),
    // The interaction is single-use: read once, never again by itself. Once decided, a refetch
    // (the tab refocused while leaving for the app) would only find it over.
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** Allows or denies the app, then lets the authorization go on, back to the app. */
export function useDecideConsent(uid: string) {
  return useMutation({
    mutationFn: (allow: boolean) => decideConsent(uid, allow),
    onSuccess: ({ redirectTo }) => navigateToUrl(redirectTo),
  });
}
