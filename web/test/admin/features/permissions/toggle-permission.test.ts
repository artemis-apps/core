import { describe, expect, it } from 'vitest';
import { togglePermission } from '../../../../src/admin/features/permissions/toggle-permission';

describe('togglePermission', () => {
  it('grants a permission in canonical order', () => {
    expect(togglePermission(['admin:apps:read'], 'admin:accounts:read', true)).toEqual([
      'admin:accounts:read',
      'admin:apps:read',
    ]);
  });

  it('revokes a permission', () => {
    expect(
      togglePermission(['admin:accounts:read', 'admin:apps:read'], 'admin:accounts:read', false),
    ).toEqual(['admin:apps:read']);
  });
});
