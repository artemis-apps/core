import type { DelegablePermission } from '@ismou-workspace/contracts';
import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { accounts } from '../accounts/account.entity';
import { apps } from '../apps/app.entity';

/**
 * What an account allowed an app, once and for all: it is asked again only for permissions it
 * never allowed. Gone with the account, and with the app when it is revoked.
 */
export const appConsents = sqliteTable(
  'app_consents',
  {
    accountId: text()
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    appId: text()
      .notNull()
      .references(() => apps.id, { onDelete: 'cascade' }),
    permissions: text({ mode: 'json' }).$type<DelegablePermission[]>().notNull(),
    consentedAt: integer({ mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.accountId, table.appId] })],
);
