import {
  type AppOrder,
  type AppRevocationQuery,
  CORE_API_PATHS,
  EnrolledAppListSchema,
  EnrolledAppSchema,
  type EnrollmentRequest,
  EnrollmentReviewSchema,
  fillPath,
} from '@ismou-workspace/contracts';
import { fetchJson, fetchNoContent } from '@ismou-workspace/web-kit';

export function fetchEnrolledApps(signal?: AbortSignal) {
  return fetchJson(CORE_API_PATHS.apps, EnrolledAppListSchema, { signal });
}

/**
 * What enrolling an app would do: its manifest, read by the core at the app's URL, or pasted and
 * checked against the live app.
 */
export function reviewEnrollment(request: EnrollmentRequest) {
  return fetchJson(CORE_API_PATHS.enrollmentReviews, EnrollmentReviewSchema, {
    method: 'POST',
    body: request,
  });
}

export function enrollApp(request: EnrollmentRequest) {
  return fetchJson(CORE_API_PATHS.apps, EnrolledAppSchema, { method: 'POST', body: request });
}

export function reorderApps(order: AppOrder) {
  return fetchNoContent(CORE_API_PATHS.appOrder, { method: 'PUT', body: order });
}

export function approveAppUpdate(appId: string) {
  return fetchJson(fillPath(CORE_API_PATHS.appPendingUpdate, { appId }), EnrolledAppSchema, {
    method: 'POST',
  });
}

export function declineAppUpdate(appId: string) {
  return fetchNoContent(fillPath(CORE_API_PATHS.appPendingUpdate, { appId }), {
    method: 'DELETE',
  });
}

export function revokeApp(appId: string, { deleteFiles }: Required<AppRevocationQuery>) {
  const query = new URLSearchParams({ deleteFiles });
  return fetchNoContent(`${fillPath(CORE_API_PATHS.app, { appId })}?${query}`, {
    method: 'DELETE',
  });
}
