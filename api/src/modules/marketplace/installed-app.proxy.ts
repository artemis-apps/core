import type { ApiErrorBody } from '@ismou-workspace/contracts';
import { INSTALLED_APPS_PATH } from '@ismou-workspace/contracts';
import { proxy } from 'hono/proxy';
import type { MarketplaceService } from './marketplace.service';

/** `/apps/<id>` and everything under it. */
const INSTALLED_APP_PATH = new RegExp(`^${INSTALLED_APPS_PATH}/([a-z][a-z0-9-]{1,31})(?:/|$)`);

export interface InstalledAppProxyOptions {
  marketplaceService: Pick<MarketplaceService, 'isInstalled' | 'portOf'>;
}

const errorResponse = (message: string, status: number) =>
  Response.json({ error: { message } } satisfies ApiErrorBody, {
    status,
    headers: { 'Cache-Control': 'no-store', 'Retry-After': '5' },
  });

/**
 * Whether a cookie name is the app's own: the platform names cookies `ismou_<owner>_<purpose>`
 * (`createHttpOnlyCookie`), `__Host-` first over https.
 */
const ownsCookie = (appId: string, name: string) =>
  name.replace(/^__Host-/, '').startsWith(`ismou_${appId}_`);

/** The request's cookies the app owns: never the core's session, nor another app's. */
function ownCookies(appId: string, header: string | null): string | undefined {
  const kept = (header ?? '')
    .split(';')
    .map((cookie) => cookie.trim())
    .filter((cookie) => ownsCookie(appId, cookie.slice(0, cookie.indexOf('='))));
  return kept.length ? kept.join('; ') : undefined;
}

/** The app's response, setting only cookies it owns. */
function withOwnSetCookies(appId: string, response: Response): Response {
  const setCookies = response.headers.getSetCookie();
  if (!setCookies.length) return response;
  const headers = new Headers(response.headers);
  headers.delete('set-cookie');
  for (const cookie of setCookies) {
    if (ownsCookie(appId, cookie.slice(0, cookie.indexOf('=')).trim())) {
      headers.append('set-cookie', cookie);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Passes the requests for the apps the core runs (`/apps/<id>/…`) to their servers: path,
 * method, headers and body as they are, but cookies: on one origin, the browser sends every
 * cookie of the platform, and an app gets (and sets) its own only. The app's own stack answers
 * (its headers, its CSRF protection); the core's stays out.
 */
export function createInstalledAppProxy({ marketplaceService }: InstalledAppProxyOptions) {
  /** The response of the installed app, or `undefined` for a request it isn't for. */
  return async (request: Request, clientAddress?: string): Promise<Response | undefined> => {
    const url = new URL(request.url);
    const appId = INSTALLED_APP_PATH.exec(url.pathname)?.[1];
    if (!appId || !marketplaceService.isInstalled(appId)) return undefined;
    const port = marketplaceService.portOf(appId);
    if (!port) return errorResponse('This application is not running at the moment.', 503);
    const headers = new Headers(request.headers);
    headers.delete('host');
    const cookies = ownCookies(appId, headers.get('cookie'));
    if (cookies) headers.set('cookie', cookies);
    else headers.delete('cookie');
    headers.set('x-forwarded-host', url.host);
    headers.set('x-forwarded-proto', url.protocol.replace(':', ''));
    if (clientAddress) headers.set('x-forwarded-for', clientAddress);
    try {
      const response = await proxy(`http://127.0.0.1:${port}${url.pathname}${url.search}`, {
        raw: request,
        headers,
        redirect: 'manual',
      });
      return withOwnSetCookies(appId, response);
    } catch {
      return errorResponse('This application did not answer.', 502);
    }
  };
}

export type InstalledAppProxy = ReturnType<typeof createInstalledAppProxy>;
