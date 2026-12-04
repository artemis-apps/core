import { PageHeader, Stack } from '@ismou-workspace/ui';
import { useMessages } from '../../translations';
import { PasswordForm } from '../features/security/password-form';

export function SecurityPage() {
  const t = useMessages().account.security;
  return (
    <Stack gap="xl">
      <PageHeader title={t.title} description={t.description} />
      <PasswordForm />
    </Stack>
  );
}
