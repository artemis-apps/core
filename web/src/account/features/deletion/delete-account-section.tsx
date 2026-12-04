import { BulletList, Button, SettingsSection } from '@ismou-workspace/ui';
import { useState } from 'react';
import { useMessages } from '../../../translations';
import { DeleteAccountDialog } from './delete-account-dialog';

/** What deleting the account does, and the way to do it. */
export function DeleteAccountSection() {
  const t = useMessages().account.deletion.section;
  const [confirming, setConfirming] = useState(false);
  const consequences = [
    t.consequences.signedOut,
    t.consequences.erased,
    t.consequences.appData,
    t.consequences.emailFreed,
  ];

  return (
    <SettingsSection title={t.title} tone="danger" description={t.description}>
      <BulletList>
        {consequences.map((consequence) => (
          <li key={consequence}>{consequence}</li>
        ))}
      </BulletList>
      <div>
        <Button variant="danger" onClick={() => setConfirming(true)}>
          {t.delete}
        </Button>
      </div>
      <DeleteAccountDialog open={confirming} onOpenChange={setConfirming} />
    </SettingsSection>
  );
}
