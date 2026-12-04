import { CORE_API_PATHS, CurrentAccountResponseSchema } from '@ismou-workspace/contracts';
import { fetchJson, fetchNoContent } from '@ismou-workspace/web-kit';

export function fetchCurrentSession(signal?: AbortSignal) {
  return fetchJson(CORE_API_PATHS.currentSession, CurrentAccountResponseSchema, { signal });
}

export function signOut() {
  return fetchNoContent(CORE_API_PATHS.currentSession, { method: 'DELETE' });
}
