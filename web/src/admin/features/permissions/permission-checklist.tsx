import {
  ADMIN_NAMESPACE,
  ADMIN_PERMISSIONS,
  type AdminPermission,
} from '@ismou-workspace/contracts';
import { CheckboxField, SectionLabel, Stack } from '@ismou-workspace/ui';
import { useTranslator } from '@ismou-workspace/web-kit';
import { togglePermission } from './toggle-permission';

export interface PermissionChecklistProps {
  value: readonly AdminPermission[];
  onChange: (permissions: AdminPermission[]) => void;
  disabled?: boolean;
}

/** The administration permissions as checkboxes (the only ones granted account by account). */
export function PermissionChecklist({ value, onChange, disabled }: PermissionChecklistProps) {
  const translator = useTranslator();

  return (
    <Stack asChild gap="md">
      <fieldset>
        <SectionLabel asChild>
          <legend>{translator.permissionNamespace(ADMIN_NAMESPACE)}</legend>
        </SectionLabel>
        {ADMIN_PERMISSIONS.map((permission) => (
          <CheckboxField
            key={permission}
            id={`permission-${permission}`}
            label={translator.permissionLabel(permission)}
            description={translator.permissionDescription(permission)}
            checked={value.includes(permission)}
            disabled={disabled}
            onCheckedChange={(checked) =>
              onChange(togglePermission(value, permission, checked === true))
            }
          />
        ))}
      </fieldset>
    </Stack>
  );
}
