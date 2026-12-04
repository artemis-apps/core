import { useMutation } from '@tanstack/react-query';
import { changePassword } from '../../api/account.api';

export function useChangePassword() {
  return useMutation({ mutationFn: changePassword });
}
