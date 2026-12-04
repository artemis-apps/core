import { isAdminPermission, type Permission } from '@ismou-workspace/contracts';
import { Badge, BadgeList } from '@ismou-workspace/ui';
import { useTranslator } from '@ismou-workspace/web-kit';
import { ShieldIcon } from '@phosphor-icons/react';
import { useMessages } from '../../../translations';

export interface AccountRightsBadgesProps {
  permissions: readonly Permission[];
}

/**
 * What an account may do, as quiet chips: one "Standard permissions" chip for what every account
 * holds (its profile, the applications), then each administration right, outlined with a shield.
 */
export function AccountRightsBadges({ permissions }: AccountRightsBadgesProps) {
  const t = useMessages().admin.permissions;
  const translator = useTranslator();
  const adminPermissions = permissions.filter(isAdminPermission);

  return (
    <BadgeList>
      <Badge key="standard" variant="tag" title={t.standardDescription}>
        {t.standard}
      </Badge>
      {adminPermissions.map((permission) => (
        <Badge
          key={permission}
          variant="tag-outline"
          title={translator.permissionDescription(permission)}
        >
          <ShieldIcon aria-hidden className="text-muted-foreground" />
          {translator.permissionLabel(permission)}
        </Badge>
      ))}
    </BadgeList>
  );
}
