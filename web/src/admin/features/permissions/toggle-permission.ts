import { ADMIN_PERMISSIONS, type AdminPermission } from '@ismou-workspace/contracts';

/** Adds or removes one administration permission, keeping the canonical order. */
export function togglePermission(
  permissions: readonly AdminPermission[],
  permission: AdminPermission,
  granted: boolean,
): AdminPermission[] {
  return ADMIN_PERMISSIONS.filter((candidate) =>
    candidate === permission ? granted : permissions.includes(candidate),
  );
}
