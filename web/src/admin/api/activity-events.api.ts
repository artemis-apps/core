import {
  ActivityEventPageSchema,
  type ActivityEventQuery,
  CORE_ACTIVITY_PATHS,
  formatActivityEventQuery,
} from '@ismou-workspace/contracts';
import { fetchJson } from '@ismou-workspace/web-kit';

export function fetchActivityEvents(query: ActivityEventQuery, signal?: AbortSignal) {
  const search = formatActivityEventQuery(query);
  return fetchJson(
    search ? `${CORE_ACTIVITY_PATHS.events}?${search}` : CORE_ACTIVITY_PATHS.events,
    ActivityEventPageSchema,
    { signal },
  );
}
