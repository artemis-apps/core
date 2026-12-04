import { eq } from 'drizzle-orm';
import type { CoreDatabase } from '../../database/core-database';
import { oidcSecrets } from './oidc-secret.entity';

/** Keys of the authorization server, generated on first start and reused afterwards. */
export function createOidcSecretRepository(database: CoreDatabase) {
  return {
    /** The stored secret, generated and stored on first use. */
    findOrCreate<Value>(name: string, generate: () => Value): Value {
      const stored = database
        .select({ value: oidcSecrets.value })
        .from(oidcSecrets)
        .where(eq(oidcSecrets.name, name))
        .get();
      // Only this function writes secrets, so a stored value has the generated shape.
      if (stored) return stored.value as Value;
      const value = generate();
      database.insert(oidcSecrets).values({ name, value }).run();
      return value;
    },
  };
}

export type OidcSecretRepository = ReturnType<typeof createOidcSecretRepository>;
