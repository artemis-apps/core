import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { accounts } from '../accounts/account.entity';

/** The marketplace's settings, one row each (`appAddressing`...); a missing one is its default. */
export const marketplaceSettings = sqliteTable('marketplace_settings', {
  key: text().primaryKey(),
  value: text({ mode: 'json' }).notNull(),
  updatedBy: text().references(() => accounts.id, { onDelete: 'set null' }),
  updatedAt: integer({ mode: 'timestamp_ms' }).notNull(),
});
