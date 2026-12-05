import type { EnrolledNativeClient, NativeClientManifest } from '@ismou-workspace/contracts';
import { HTTPException } from 'hono/http-exception';
import type { RecordActivity } from '../activity/activity-log.service';
import type { AppRepository } from '../apps/app.repository';
import type { AppConsentRepository } from '../consents/app-consent.repository';
import type { NativeClientRepository, RegisteredNativeClient } from './native-client.repository';

export interface NativeClientServiceOptions {
  clients: NativeClientRepository;
  /** Apps and native clients share one namespace of client ids. */
  apps: Pick<AppRepository, 'find'>;
  /** Drops every grant and token issued to a client (its client id): its devices sign in again. */
  revokeClient: (clientId: string) => void;
  consents: Pick<AppConsentRepository, 'deleteByApp'>;
  /** Writes to the activity log (never throws). */
  recordActivity: RecordActivity;
}

const activityDetails = (manifest: NativeClientManifest) => ({
  kind: manifest.kind,
  name: manifest.name,
  permissions: manifest.permissions,
});

/**
 * The registry of native clients (see "Native clients" in docs/architecture/authentication.md):
 * enrollment of a manifest an administrator pasted, and revocation. A native client has no
 * address the core could read a manifest from or push events to: what the administrator pasted
 * is in force until it is enrolled again.
 */
export function createNativeClientService({
  clients,
  apps,
  revokeClient,
  consents,
  recordActivity,
}: NativeClientServiceOptions) {
  return {
    list(): EnrolledNativeClient[] {
      return clients.list().map(({ client }) => client);
    },

    find(clientId: string): RegisteredNativeClient | undefined {
      return clients.find(clientId);
    },

    /**
     * Enrolls a native client. Enrolling its id again replaces it: its grants and consents go,
     * devices sign in again and accounts allow it again.
     */
    enroll(manifest: NativeClientManifest, enrolledBy: string): EnrolledNativeClient {
      if (apps.find(manifest.id)) {
        throw new HTTPException(409, { message: `An app is enrolled as ${manifest.id}.` });
      }
      const replaced = clients.find(manifest.id);
      const { client } = clients.enroll(manifest, enrolledBy);
      if (replaced) {
        revokeClient(client.id);
        consents.deleteByApp(client.id);
      }
      recordActivity({
        action: 'app:enrolled',
        accountId: enrolledBy,
        appId: client.id,
        details: activityDetails(manifest),
      });
      return client;
    },

    /** Revokes a native client: its consents, grants and tokens go with it. */
    revoke(clientId: string, revokedBy: string) {
      const registered = clients.find(clientId);
      if (!registered) throw new HTTPException(404, { message: 'Native client not found.' });
      clients.delete(clientId);
      revokeClient(clientId);
      consents.deleteByApp(clientId);
      recordActivity({
        action: 'app:revoked',
        accountId: revokedBy,
        appId: clientId,
        details: activityDetails(registered.manifest),
      });
    },
  };
}

export type NativeClientService = ReturnType<typeof createNativeClientService>;
