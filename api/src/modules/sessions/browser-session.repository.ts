import { and, eq, gt, lte, ne } from 'drizzle-orm';
import type { CoreDatabase } from '../../database/core-database';
import { browserSessions } from './browser-session.entity';

export interface NewBrowserSession {
  tokenHash: string;
  accountId: string;
  expiresAt: Date;
}

export function createBrowserSessionRepository(database: CoreDatabase) {
  return {
    create(session: NewBrowserSession) {
      database.insert(browserSessions).values(session).run();
    },

    findAccountId(tokenHash: string, now: Date): string | undefined {
      return database
        .select({ accountId: browserSessions.accountId })
        .from(browserSessions)
        .where(and(eq(browserSessions.tokenHash, tokenHash), gt(browserSessions.expiresAt, now)))
        .get()?.accountId;
    },

    delete(tokenHash: string) {
      database.delete(browserSessions).where(eq(browserSessions.tokenHash, tokenHash)).run();
    },

    /** Every session of the account but the one kept (the browser asking). */
    deleteOthersOfAccount(accountId: string, keptTokenHash: string) {
      database
        .delete(browserSessions)
        .where(
          and(
            eq(browserSessions.accountId, accountId),
            ne(browserSessions.tokenHash, keptTokenHash),
          ),
        )
        .run();
    },

    deleteExpired(now: Date) {
      database.delete(browserSessions).where(lte(browserSessions.expiresAt, now)).run();
    },
  };
}

export type BrowserSessionRepository = ReturnType<typeof createBrowserSessionRepository>;
