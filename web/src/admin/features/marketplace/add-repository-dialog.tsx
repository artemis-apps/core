import { WebUrlSchema } from '@ismou-workspace/contracts';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorAlert,
  FormField,
  Input,
  Stack,
} from '@ismou-workspace/ui';
import { type FormEvent, useState } from 'react';
import { useMessages } from '../../../translations';
import { useAddRepository } from './use-marketplace';

export interface AddRepositoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Lists a repository's app in the marketplace: Ismou will run what it publishes. */
export function AddRepositoryDialog({ open, onOpenChange }: AddRepositoryDialogProps) {
  const messages = useMessages();
  const t = messages.admin.marketplace.addRepository;
  const add = useAddRepository();
  const [url, setUrl] = useState('');
  const [invalid, setInvalid] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    add.reset();
    setUrl('');
    setInvalid(false);
    onOpenChange(nextOpen);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = WebUrlSchema.safeParse(url.trim());
    setInvalid(!parsed.success);
    if (parsed.success) {
      add.mutate({ url: parsed.data }, { onSuccess: () => handleOpenChange(false) });
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="contents">
          <DialogHeader>
            <DialogTitle>{t.title}</DialogTitle>
            <DialogDescription>{t.description}</DialogDescription>
          </DialogHeader>
          <Stack gap="md">
            <FormField
              label={t.url}
              htmlFor="repository-url"
              hint={t.urlHint}
              error={invalid ? t.invalidUrl : undefined}
            >
              <Input
                id="repository-url"
                type="url"
                inputMode="url"
                spellCheck={false}
                placeholder="https://github.com/"
                value={url}
                aria-invalid={invalid || undefined}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setInvalid(false);
                }}
              />
            </FormField>
            <Alert variant="warning">
              <AlertTitle>{t.trust.title}</AlertTitle>
              <AlertDescription>{t.trust.description}</AlertDescription>
            </Alert>
          </Stack>
          <ErrorAlert title={t.failed} error={add.error} />
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {messages.common.cancel}
              </Button>
            </DialogClose>
            <Button type="submit" loading={add.isPending} disabled={url.trim() === ''}>
              {t.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
