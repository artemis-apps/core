import type { ConsentRequest } from '@ismou-workspace/contracts';
import {
  AppLogo,
  Badge,
  Button,
  Checklist,
  ChecklistItem,
  EntityAvatar,
  ErrorAlert,
  Identity,
  Inline,
  Spinner,
  Stack,
  Text,
} from '@ismou-workspace/ui';
import { useParams } from 'react-router';
import { appAddress } from '../../shared/apps/app-address';
import { accountAvatarProps } from '../../shared/avatar/account-avatar';
import { usePermissionGroups } from '../../shared/permissions/use-permission-groups';
import { useMessages } from '../../translations';
import { AuthLayout } from '../features/auth-layout';
import { useConsentRequest, useDecideConsent } from '../features/use-consent';

interface ConsentFormProps {
  uid: string;
  request: ConsentRequest;
}

/** The app, the account, what the app receives: allowed all at once, or denied. */
function ConsentForm({ uid, request }: ConsentFormProps) {
  const t = useMessages().signIn.consent;
  const decide = useDecideConsent(uid);
  const { app, account, permissions, newPermissions, types, provides } = request;
  const groups = usePermissionGroups(permissions, types);
  const isNew = (permission: string) =>
    newPermissions.length < permissions.length &&
    (newPermissions as readonly string[]).includes(permission);

  return (
    <Stack gap="lg">
      <Identity
        media={<AppLogo src={app.kind === 'app' ? app.iconUrl : undefined} name={app.name} />}
        title={app.name}
        description={app.kind === 'app' ? appAddress(app.url) : t.native}
      />
      <Text muted>{t.asks(app.name)}</Text>
      {groups.map((group) => (
        <Stack asChild key={group.id} gap="sm">
          <section aria-labelledby={`consent-${group.id}`}>
            <Text strong asChild>
              <h2 id={`consent-${group.id}`}>{group.heading}</h2>
            </Text>
            {group.typeId !== null && provides.includes(group.typeId) && (
              <Text muted>{t.stores(app.name, group.heading)}</Text>
            )}
            <Checklist>
              {group.permissions.map(({ permission, label, description }) => (
                <ChecklistItem
                  key={permission}
                  title={
                    <Inline gap="sm">
                      {label}
                      {isNew(permission) && <Badge variant="info">{t.new}</Badge>}
                    </Inline>
                  }
                  description={description}
                />
              ))}
            </Checklist>
          </section>
        </Stack>
      ))}
      <Identity
        size="sm"
        media={<EntityAvatar {...accountAvatarProps(account)} size={24} />}
        title={account.name}
        description={t.signedInAs}
      />
      <ErrorAlert title={t.failed} error={decide.error} />
      <Inline justify="end" wrap>
        <Button variant="outline" disabled={decide.isPending} onClick={() => decide.mutate(false)}>
          {t.deny}
        </Button>
        <Button loading={decide.isPending} onClick={() => decide.mutate(true)}>
          {t.allow}
        </Button>
      </Inline>
    </Stack>
  );
}

/**
 * The consent screen: an app asks the signed-in account for permissions, the first time or when
 * it asks for new ones. Reached through the authorization server's interaction.
 */
export function ConsentPage() {
  const t = useMessages().signIn.consent;
  const uid = useParams().uid ?? '';
  const request = useConsentRequest(uid);

  return (
    <AuthLayout heading={t.heading} slogan={t.slogan} thinking={request.isPending}>
      {request.isPending ? (
        <Spinner aria-label={t.loading} />
      ) : request.isError ? (
        <ErrorAlert title={t.expired} error={request.error} />
      ) : (
        <ConsentForm uid={uid} request={request.data} />
      )}
    </AuthLayout>
  );
}
