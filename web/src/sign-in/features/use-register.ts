import { useMutation } from '@tanstack/react-query';
import { register } from '../api/sign-in.api';
import { useCompleteSignIn } from './use-complete-sign-in';

/** Creates an account, which also signs it in. */
export function useRegister() {
  const completeSignIn = useCompleteSignIn();
  return useMutation({ mutationFn: register, onSuccess: completeSignIn });
}
