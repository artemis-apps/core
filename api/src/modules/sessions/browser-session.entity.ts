import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { accounts } from '../accounts/account.entity';

/** Sign-in sessions of browsers on the core (single sign-on). Tokens are stored hashed. */
export const browserSessions = sqliteTable('browser_sessions', {
  tokenHash: text().primaryKey(),
  accountId: text()
    .notNull()
    .references(() => accounts.id, { onDelete: 'cascade' }),
  expiresAt: integer({ mode: 'timestamp_ms' }).notNull(),
});
