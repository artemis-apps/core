import { PageHeader, Stack } from '@ismou-workspace/ui';
import { useMessages } from '../../translations';
import { DeleteAccountSection } from '../features/deletion/delete-account-section';

export function DeleteAccountPage() {
  const t = useMessages().account.deletion;
  return (
    <Stack gap="xl">
      <PageHeader title={t.title} description={t.description} />
      <DeleteAccountSection />
    </Stack>
  );
}
