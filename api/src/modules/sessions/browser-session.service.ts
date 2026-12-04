import { randomToken, sha256 } from '@ismou-workspace/server-kit';
import type { RecordActivity } from '../activity/activity-log.service';
import type { BrowserSessionRepository } from './browser-session.repository';

export const BROWSER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface BrowserSessionServiceOptions {
  sessions: BrowserSessionRepository;
  /** Writes to the activity log (never throws). */
  recordActivity: RecordActivity;
}

/**
 * Sign-in state of a browser on the core. It is the single sign-on session:
 * OIDC interactions complete silently while it is valid. Tokens are opaque and stored hashed.
 */
export function createBrowserSessionService({
  sessions,
  recordActivity,
}: BrowserSessionServiceOptions) {
  function findAccountId(token: string): string | undefined {
    return sessions.findAccountId(sha256(token), new Date());
  }

  return {
    /** Opens a session and returns its token, to hand to the browser. */
    start(accountId: string): string {
      const token = randomToken();
      const now = Date.now();
      sessions.deleteExpired(new Date(now));
      sessions.create({
        tokenHash: sha256(token),
        accountId,
        expiresAt: new Date(now + BROWSER_SESSION_TTL_MS),
      });
      return token;
    },

    findAccountId,

    /** Signs the browser out (from the core, or from an app: single sign-out). */
    revoke(token: string) {
      const accountId = findAccountId(token);
      sessions.delete(sha256(token));
      if (accountId) recordActivity({ action: 'account:signed-out', accountId });
    },

    /** Signs the account out of every other browser. */
    revokeOthers(accountId: string, keptToken: string) {
      sessions.deleteOthersOfAccount(accountId, sha256(keptToken));
    },
  };
}

export type BrowserSessionService = ReturnType<typeof createBrowserSessionService>;
