import {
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
import { useDeleteAccount } from './use-delete-account';

export interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The last step: the password, to be sure the person at the keyboard owns the account. */
export function DeleteAccountDialog({ open, onOpenChange }: DeleteAccountDialogProps) {
  const messages = useMessages();
  const t = messages.account.deletion.dialog;
  const deletion = useDeleteAccount();
  const [passwordError, setPasswordError] = useState<string>();

  function handleOpenChange(nextOpen: boolean) {
    deletion.reset();
    setPasswordError(undefined);
    onOpenChange(nextOpen);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    if (typeof password !== 'string' || password === '') {
      setPasswordError(messages.fields.errors.password);
      return;
    }
    setPasswordError(undefined);
    deletion.mutate({ password });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <Stack asChild gap="lg">
          <form noValidate onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{t.title}</DialogTitle>
              <DialogDescription>{t.description}</DialogDescription>
            </DialogHeader>
            <ErrorAlert title={t.failed} error={deletion.error} />
            <FormField
              label={messages.fields.password}
              htmlFor="deletion-password"
              error={passwordError}
            >
              <Input name="password" type="password" autoComplete="current-password" autoFocus />
            </FormField>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">{t.keep}</Button>
              </DialogClose>
              <Button type="submit" variant="danger" loading={deletion.isPending}>
                {t.confirm}
              </Button>
            </DialogFooter>
          </form>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
