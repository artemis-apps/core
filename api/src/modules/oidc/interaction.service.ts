import {
  type ConsentRequest,
  type DelegablePermission,
  intersectPermissions,
  isDelegablePermission,
  isTypePermission,
  OPENID_SCOPE,
  parseScope,
  parseTypePermission,
} from '@ismou-workspace/contracts';
import { HTTPException } from 'hono/http-exception';
import type Provider from 'oidc-provider';
import type { Interaction, InteractionResults } from 'oidc-provider';
import { type AccountService, holdsPermission } from '../accounts/account.service';
import type { RecordActivity } from '../activity/activity-log.service';
import type { RegisteredApp } from '../apps/app.repository';
import type { AppService } from '../apps/app.service';
import type { AppConsentRepository } from '../consents/app-consent.repository';
import type { EntityTypeService } from '../entity-types/entity-type.service';

export interface InteractionServiceOptions {
  provider: Provider;
  /** The resource server every permission is a scope of (`coreApiResource`). */
  apiResource: string;
  accountService: Pick<AccountService, 'getWithPermissions'>;
  appService: Pick<AppService, 'find'>;
  entityTypes: Pick<EntityTypeService, 'list'>;
  consents: AppConsentRepository;
  /** Writes to the activity log (never throws). */
  recordActivity: RecordActivity;
}

/** How an interaction goes on: it is over, or the account must consent first. */
export type InteractionOutcome =
  | { kind: 'finished'; result: InteractionResults }
  | { kind: 'consent-required' };

const NOT_ENROLLED: InteractionResults = {
  error: 'access_denied',
  error_description: 'This app is not enrolled.',
};

/**
 * Resolves the authorization interactions of a signed-in account (see "Consent" in
 * docs/architecture/authentication.md). The app receives `requested ∩ its manifest's
 * permissions ∩ the account's`, once the account consented to all of it; consent is asked only
 * for what it never allowed this app.
 */
export function createInteractionService({
  provider,
  apiResource,
  accountService,
  appService,
  entityTypes,
  consents,
  recordActivity,
}: InteractionServiceOptions) {
  function appOf(interaction: Interaction): RegisteredApp | undefined {
    return appService.find(String(interaction.params.client_id));
  }

  /** What the app receives if the account allows it. */
  function effectivePermissions(
    interaction: Interaction,
    { manifest }: RegisteredApp,
    accountId: string,
  ): DelegablePermission[] {
    const { scope } = interaction.params;
    const requested = parseScope(typeof scope === 'string' ? scope : undefined);
    const current = accountService.getWithPermissions(accountId);
    return intersectPermissions(
      requested.filter(isDelegablePermission),
      manifest.permissions,
    ).filter((permission) => holdsPermission(current, permission));
  }

  function newPermissionsOf(
    accountId: string,
    appId: string,
    permissions: readonly DelegablePermission[],
  ) {
    const consented = consents.findPermissions(accountId, appId);
    return permissions.filter((permission) => !consented.includes(permission));
  }

  /** Signs the account in and grants the app its effective permissions, refusing the rest. */
  async function grant(
    interaction: Interaction,
    accountId: string,
    permissions: readonly DelegablePermission[],
  ): Promise<InteractionResults> {
    const clientId = String(interaction.params.client_id);
    const existing = interaction.grantId
      ? await provider.Grant.find(interaction.grantId)
      : undefined;
    const grant =
      existing?.accountId === accountId && existing.clientId === clientId
        ? existing
        : new provider.Grant({ accountId, clientId });
    grant.addOIDCScope(OPENID_SCOPE);
    if (permissions.length) grant.addResourceScope(apiResource, [...permissions]);
    const { scope } = interaction.params;
    const rejected = parseScope(typeof scope === 'string' ? scope : undefined).filter(
      (permission) => !(permissions as readonly string[]).includes(permission),
    );
    // Recording refusals too, so oidc-provider does not prompt again for them.
    if (rejected.length) grant.rejectResourceScope(apiResource, rejected);
    return { login: { accountId }, consent: { grantId: await grant.save() } };
  }

  /** The merged definitions of the types `permissions` name: the consent screen's labels. */
  function typesOf(permissions: readonly DelegablePermission[]) {
    const named = new Set(
      permissions
        .filter(isTypePermission)
        .map((permission) => parseTypePermission(permission).type),
    );
    return entityTypes.list().filter((type) => named.has(type.id));
  }

  function getConsentable(interaction: Interaction, accountId: string) {
    const registered = appOf(interaction);
    if (!registered) throw new HTTPException(404, { message: 'This app is not enrolled.' });
    const permissions = effectivePermissions(interaction, registered, accountId);
    return { registered, permissions };
  }

  return {
    /** Ends the interaction at once when the account already allowed everything. */
    async resolve(interaction: Interaction, accountId: string): Promise<InteractionOutcome> {
      const registered = appOf(interaction);
      if (!registered) return { kind: 'finished', result: NOT_ENROLLED };
      const permissions = effectivePermissions(interaction, registered, accountId);
      if (newPermissionsOf(accountId, registered.app.id, permissions).length > 0) {
        return { kind: 'consent-required' };
      }
      return { kind: 'finished', result: await grant(interaction, accountId, permissions) };
    },

    /** What the consent screen shows. */
    consentRequest(interaction: Interaction, accountId: string): ConsentRequest {
      const { registered, permissions } = getConsentable(interaction, accountId);
      const { app } = registered;
      return {
        app: {
          id: app.id,
          name: app.name,
          description: app.description,
          url: app.url,
          iconUrl: app.iconUrl,
        },
        account: accountService.getWithPermissions(accountId).account,
        permissions,
        newPermissions: newPermissionsOf(accountId, app.id, permissions),
        types: typesOf(permissions),
        provides: Object.keys(registered.manifest.provides),
      };
    },

    /** The account allows every permission asked: it is not asked again for them. */
    async allow(interaction: Interaction, accountId: string): Promise<InteractionResults> {
      const { registered, permissions } = getConsentable(interaction, accountId);
      consents.add(accountId, registered.app.id, permissions);
      recordActivity({
        action: 'app:consented',
        accountId,
        appId: registered.app.id,
        details: { permissions },
      });
      return grant(interaction, accountId, permissions);
    },

    /** The account refuses: the app gets `access_denied`. */
    deny(interaction: Interaction, accountId: string): InteractionResults {
      const registered = appOf(interaction);
      if (registered) {
        recordActivity({ action: 'app:consent-denied', accountId, appId: registered.app.id });
      }
      return {
        error: 'access_denied',
        error_description: 'The account did not allow this app.',
      };
    },
  };
}

export type InteractionService = ReturnType<typeof createInteractionService>;
