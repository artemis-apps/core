import { PageHeader, Stack } from '@ismou-workspace/ui';
import { useMessages } from '../../translations';
import { ProfileDetails } from '../features/profile/profile-details';

export function ProfilePage() {
  const t = useMessages().account.profile;
  return (
    <Stack gap="xl">
      <PageHeader title={t.title} description={t.description} />
      <ProfileDetails />
    </Stack>
  );
}
