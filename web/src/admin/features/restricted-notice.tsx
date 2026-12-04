import { EmptyState } from '@ismou-workspace/ui';
import { LockIcon } from '@phosphor-icons/react';
import { useMessages } from '../../translations';

export interface RestrictedNoticeProps {
  description: string;
}

/** Shown in place of a page the signed-in account lacks the permission for. */
export function RestrictedNotice({ description }: RestrictedNoticeProps) {
  const t = useMessages().admin;
  return (
    <EmptyState
      variant="plain"
      icon={<LockIcon />}
      title={t.restricted}
      description={description}
    />
  );
}
