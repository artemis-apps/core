import {
  ACCOUNT_CLAIM_NAMES,
  type AccountClaims,
  APP_ADMINISTRATOR_CLAIM,
  APP_KEY_ALGORITHM,
  APP_PROTOCOL_PATHS,
  appEndpoint,
  appRedirectUri,
  CORE_INTERACTION_PATHS,
  CORE_SIGN_IN_PAGE_PATH,
  ENTITY_GRANT,
  fillPath,
  formatScope,
  OPENID_SCOPE,
} from '@ismou-workspace/contracts';
import { randomToken } from '@ismou-workspace/server-kit';
import { html, raw } from 'hono/html';
import type { HtmlEscapedString } from 'hono/utils/html';
import Provider, { type AdapterPayload, errors, type KoaContextWithOIDC } from 'oidc-provider';
import type { AccountService } from '../accounts/account.service';
import type { RegisteredApp } from '../apps/app.repository';
import type { AppService } from '../apps/app.service';
import type { BrowserSessionService } from '../sessions/browser-session.service';
import type { CoreCookies } from '../sessions/core.cookies';
import { createOidcAdapterFactory } from './oidc.adapter';
import type { OidcRecordRepository } from './oidc-record.repository';
import type { OidcSecretRepository } from './oidc-secret.repository';
import type { TokenSigner } from './token-signer.service';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const ACCESS_TOKEN_TTL_MS = 10 * MINUTE_MS;
const CLIENT_CREDENTIALS_TTL_MS = 10 * MINUTE_MS;
const AUTHORIZATION_CODE_TTL_MS = MINUTE_MS;
const PUSHED_AUTHORIZATION_REQUEST_TTL_MS = MINUTE_MS;
const ID_TOKEN_TTL_MS = 10 * MINUTE_MS;
const INTERACTION_TTL_MS = 10 * MINUTE_MS;
const REFRESH_TOKEN_TTL_MS = 30 * DAY_MS;
const OIDC_SESSION_TTL_MS = 7 * DAY_MS;
const GRANT_TTL_MS = 30 * DAY_MS;

export interface OidcProviderOptions {
  issuer: string;
  /** The core's origin: where browsers sign in again after signing out. */
  coreUrl: string;
  records: OidcRecordRepository;
  secrets: OidcSecretRepository;
  signer: Pick<TokenSigner, 'jwks'>;
  accountService: AccountService;
  appService: Pick<AppService, 'find'>;
  browserSessions: BrowserSessionService;
  cookies: CoreCookies;
  /** Outbound HTTP to apps (back-channel logout). */
  fetch: typeof globalThis.fetch;
}

/** An enrolled app, described as OAuth client metadata: the manifest in force decides it all. */
export function clientMetadataOf({ app, manifest }: RegisteredApp): AdapterPayload {
  return {
    client_id: app.id,
    client_name: app.name,
    redirect_uris: [appRedirectUri(app.url)],
    post_logout_redirect_uris: [app.url],
    grant_types: [
      'authorization_code',
      'refresh_token',
      'client_credentials',
      // Entity grants (RFC 8693): see `createEntityGrantService`, registered by the composition root.
      ENTITY_GRANT.grantType,
    ],
    response_types: ['code'],
    token_endpoint_auth_method: 'private_key_jwt',
    token_endpoint_auth_signing_alg: APP_KEY_ALGORITHM,
    jwks: manifest.jwks,
    require_pushed_authorization_requests: true,
    backchannel_logout_uri: appEndpoint(app.url, APP_PROTOCOL_PATHS.backChannelLogout),
    backchannel_logout_session_required: true,
    // Permissions are scopes of the core's API (a resource server): see `coreApiResource`.
    scope: OPENID_SCOPE,
  };
}

/**
 * The core's API as an OAuth resource server (RFC 8707). Permissions are its scopes rather than
 * static OpenID scopes: type permissions come and go with the apps' manifests, and the resource
 * server's scopes are read from the registry at each request. Apps never send `resource`: it is
 * the default, and every access token is for it.
 */
export function coreApiResource(coreUrl: string): string {
  return new URL('/api', coreUrl).href;
}

/** Plain pages for the few screens `oidc-provider` renders itself. `html` escapes values. */
function page(title: string, body: HtmlEscapedString) {
  return html`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="font-family:system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem">${body}</body></html>`.toString();
}

/**
 * The authorization server of the platform (OAuth 2.1 + OpenID Connect), library-provided:
 * `private_key_jwt` clients, pushed authorization requests, authorization code + PKCE, refresh
 * token rotation, client credentials, discovery, JWKS, revocation, RP-initiated and back-channel
 * logout. The core resolves interactions itself (sign-in, consent: see `oidc.routes.ts`).
 */
export function createOidcProvider({
  issuer,
  coreUrl,
  records,
  secrets,
  signer,
  accountService,
  appService,
  browserSessions,
  cookies,
  fetch,
}: OidcProviderOptions) {
  const apiResource = coreApiResource(coreUrl);
  const provider = new Provider(issuer, {
    adapter: createOidcAdapterFactory({
      records,
      findClient: (clientId) => {
        const registered = appService.find(clientId);
        return registered && clientMetadataOf(registered);
      },
    }),
    jwks: signer.jwks,
    cookies: {
      keys: secrets.findOrCreate('cookie-keys', () => [randomToken(), randomToken()]),
      names: {
        session: 'ismou_oidc_session',
        interaction: 'ismou_oidc_interaction',
        resume: 'ismou_oidc_resume',
      },
    },
    async findAccount(_context, accountId) {
      const found = accountService.findWithPermissions(accountId);
      if (!found) return undefined;
      const { account, permissions } = found;
      return {
        accountId,
        claims: () =>
          ({
            sub: account.id,
            email: account.email,
            name: account.name,
            ...(account.avatar.kind === 'file'
              ? { picture: account.avatar.url }
              : { avatar_seed: account.avatar.seed }),
            locale: accountService.findPreferences(accountId)?.locale,
            // Apps let administrators of the platform's apps configure them (their settings).
            [APP_ADMINISTRATOR_CLAIM]: permissions.includes('admin:apps:write'),
          }) satisfies AccountClaims,
      };
    },
    scopes: [OPENID_SCOPE],
    claims: { [OPENID_SCOPE]: ['sub', ...ACCOUNT_CLAIM_NAMES] },
    conformIdTokenClaims: false,
    responseTypes: ['code'],
    clientAuthMethods: ['private_key_jwt'],
    enabledJWA: { clientAuthSigningAlgValues: [APP_KEY_ALGORITHM] },
    pkce: { required: () => true },
    issueRefreshToken: async (_context, client) => client.grantTypeAllowed('refresh_token'),
    // What an entity grant stores beside its access token (its entity) stays as it was set.
    extraTokenClaims: (_context, token) => token.extra,
    rotateRefreshToken: true,
    interactions: {
      url: (_context, interaction) =>
        fillPath(CORE_INTERACTION_PATHS.interaction, { uid: interaction.uid }),
    },
    // Apps are vetted by an administrator, and may run on a loopback address in development:
    // the library's protection against requests to special-use addresses would refuse those.
    fetch: (url, init) => {
      const { dispatcher: _dispatcher, ...request } = (init ?? {}) as RequestInit & {
        dispatcher?: unknown;
      };
      return fetch(url, request);
    },
    features: {
      devInteractions: { enabled: false },
      resourceIndicators: {
        enabled: true,
        defaultResource: () => apiResource,
        // The ID token's `openid` aside, every token is for the core's API.
        useGrantedResource: () => true,
        // What an app may ever be granted: its manifest's permissions (in force).
        getResourceServerInfo(_context, indicator, client) {
          if (indicator !== apiResource) throw new errors.InvalidTarget();
          const registered = appService.find(client.clientId);
          return {
            scope: formatScope(registered?.manifest.permissions ?? []),
            accessTokenFormat: 'opaque',
            accessTokenTTL: ACCESS_TOKEN_TTL_MS / 1000,
          };
        },
      },
      clientCredentials: { enabled: true },
      pushedAuthorizationRequests: { enabled: true, requirePushedAuthorizationRequests: true },
      revocation: { enabled: true },
      backchannelLogout: { enabled: true },
      rpInitiatedLogout: {
        enabled: true,
        // Signing out anywhere signs out of the core too, without a prompt, and of every app the
        // browser signed in to (back-channel logout).
        logoutSource(context: KoaContextWithOIDC, form: string) {
          const token = context.cookies.get(cookies.session.name);
          if (token) browserSessions.revoke(token);
          context.body = page(
            'Signing out',
            raw(`${form}<script>const form = document.forms[0];
const confirm = document.createElement('input');
Object.assign(confirm, { type: 'hidden', name: 'logout', value: 'yes' });
form.append(confirm); form.submit();</script>`),
          );
        },
        // Signing out from the core itself (no app to go back to): its sign-in page.
        postLogoutSuccessSource(context: KoaContextWithOIDC) {
          context.redirect(new URL(CORE_SIGN_IN_PAGE_PATH, coreUrl).href);
        },
      },
    },
    renderError(context, out) {
      context.type = 'html';
      const message = out.error_description ?? out.error;
      context.body = page(
        'Sign-in error',
        html`<h1>Something went wrong</h1><p>${message}</p>` as HtmlEscapedString,
      );
    },
    // oidc-provider expects lifetimes in seconds.
    ttl: {
      AccessToken: ACCESS_TOKEN_TTL_MS / 1000,
      AuthorizationCode: AUTHORIZATION_CODE_TTL_MS / 1000,
      ClientCredentials: CLIENT_CREDENTIALS_TTL_MS / 1000,
      IdToken: ID_TOKEN_TTL_MS / 1000,
      Interaction: INTERACTION_TTL_MS / 1000,
      PushedAuthorizationRequest: PUSHED_AUTHORIZATION_REQUEST_TTL_MS / 1000,
      RefreshToken: REFRESH_TOKEN_TTL_MS / 1000,
      Session: OIDC_SESSION_TTL_MS / 1000,
      Grant: GRANT_TTL_MS / 1000,
    },
  });
  // Its addresses (discovery, redirects) follow the request's protocol and host, which
  // `oidc-routes` sets to the core's public ones: whoever asks (a browser behind a TLS proxy, an
  // installed app on the loopback interface), they are the issuer's.
  provider.proxy = true;
  return provider;
}
