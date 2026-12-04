import {
  CORE_API_PATHS,
  CurrentAccountResponseSchema,
  type RegistrationInput,
  type SignInInput,
} from '@ismou-workspace/contracts';
import { fetchJson } from '@ismou-workspace/web-kit';

export function signIn(input: SignInInput) {
  return fetchJson(CORE_API_PATHS.sessions, CurrentAccountResponseSchema, {
    method: 'POST',
    body: input,
  });
}

export function register(input: RegistrationInput) {
  return fetchJson(CORE_API_PATHS.registrations, CurrentAccountResponseSchema, {
    method: 'POST',
    body: input,
  });
}
