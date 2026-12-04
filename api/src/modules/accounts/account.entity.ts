import { randomUUID } from 'node:crypto';
import type { AvatarReference, Locale } from '@ismou-workspace/contracts';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const accounts = sqliteTable('accounts', {
  id: text()
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  email: text().notNull().unique(),
  name: text().notNull(),
  passwordHash: text().notNull(),
  /**
   * Always set on insert (see `register`). The empty SQL default only exists because SQLite adds a
   * NOT NULL column with a constant default; the backfill migration gave every existing account
   * its own seed.
   */
  avatar: text()
    .$type<AvatarReference>()
    .notNull()
    .default('' as AvatarReference),
  /** The account's language, in every app (`AccountPreferences`). */
  locale: text().$type<Locale>().notNull().default('en'),
  createdAt: integer({ mode: 'timestamp_ms' }).notNull(),
});
