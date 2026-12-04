import { PageHeader, Stack } from '@ismou-workspace/ui';
import { useMessages } from '../../translations';
import { LanguageSettings } from '../features/appearance/language-settings';

export function AppearancePage() {
  const t = useMessages().account.appearance;
  return (
    <Stack gap="xl">
      <PageHeader title={t.title} description={t.description} />
      <LanguageSettings />
    </Stack>
  );
}
