import { useMutation } from '@tanstack/react-query';
import { signIn } from '../api/sign-in.api';
import { useCompleteSignIn } from './use-complete-sign-in';

export function useSignIn() {
  const completeSignIn = useCompleteSignIn();
  return useMutation({ mutationFn: signIn, onSuccess: completeSignIn });
}
