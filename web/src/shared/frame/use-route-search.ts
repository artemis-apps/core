import type { EntityName } from '@ismou-workspace/contracts';
import { useMatches } from 'react-router';

/** What a route of the Account or Admin interface declares in its `handle`. */
export interface CoreRouteHandle {
  /** The entity the page lists, which the topbar search filters. No search when absent. */
  searches?: EntityName;
}

function isCoreRouteHandle(handle: unknown): handle is CoreRouteHandle {
  return typeof handle === 'object' && handle !== null && 'searches' in handle;
}

/** The entity searched by the deepest matched route declaring one. */
export function useRouteSearch(): EntityName | undefined {
  const matches = useMatches();
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const handle = matches[index]?.handle;
    if (isCoreRouteHandle(handle)) return handle.searches;
  }
  return undefined;
}
