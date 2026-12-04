import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import {
  APP_PACKAGE_FILE,
  type AppPackage,
  AppPackageSchema,
  InvalidRepositoryUrlError,
  repositoryFileUrl,
} from '@ismou-workspace/contracts';

const PACKAGE_TIMEOUT_MS = 10_000;
/** A package file is small: anything larger is not one. */
const MAX_PACKAGE_BYTES = 64 * 1024;
const BUNDLE_TIMEOUT_MS = 5 * 60 * 1000;
/** A bundle holds a server and a web client: anything larger is refused. */
export const MAX_BUNDLE_BYTES = 200 * 1024 * 1024;

/** Why a repository's app could not be read: shown to administrators as it is. */
export class AppPackageUnavailableError extends Error {
  override readonly name = 'AppPackageUnavailableError';
}

export interface AppPackageGatewayOptions {
  /** Outbound HTTP to repositories (the public Internet, never the private network). */
  fetch: typeof globalThis.fetch;
}

function fileUrl(repositoryUrl: string, path: string): string {
  try {
    return repositoryFileUrl(repositoryUrl, path);
  } catch (error) {
    if (error instanceof InvalidRepositoryUrlError) {
      throw new AppPackageUnavailableError(error.message);
    }
    throw error;
  }
}

/** Counts the bytes passing, and stops past `limit`. */
function limitBytes(limit: number) {
  let total = 0;
  return new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      total += chunk.length;
      if (total > limit) {
        callback(new AppPackageUnavailableError('The bundle is too large.'));
        return;
      }
      callback(null, chunk);
    },
  });
}

/** Reads the app a repository describes (`APP_PACKAGE_FILE`), and downloads its bundle. */
export function createAppPackageGateway({ fetch }: AppPackageGatewayOptions) {
  return {
    async fetchPackage(repositoryUrl: string): Promise<AppPackage> {
      const url = fileUrl(repositoryUrl, APP_PACKAGE_FILE);
      let response: Response;
      try {
        response = await fetch(url, {
          headers: { accept: 'application/json, text/plain' },
          redirect: 'error',
          signal: AbortSignal.timeout(PACKAGE_TIMEOUT_MS),
        });
      } catch {
        throw new AppPackageUnavailableError(`The repository did not answer at ${url}.`);
      }
      if (!response.ok) {
        await response.body?.cancel();
        throw new AppPackageUnavailableError(
          `No ${APP_PACKAGE_FILE} at ${url} (${response.status}).`,
        );
      }
      const text = await response.text();
      if (text.length > MAX_PACKAGE_BYTES) {
        throw new AppPackageUnavailableError(`${APP_PACKAGE_FILE} is too large.`);
      }
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        throw new AppPackageUnavailableError(`${APP_PACKAGE_FILE} is not JSON.`);
      }
      const parsed = AppPackageSchema.safeParse(json);
      if (!parsed.success) {
        const [issue] = parsed.error.issues;
        throw new AppPackageUnavailableError(
          `${APP_PACKAGE_FILE} is invalid: ${issue ? `${issue.path.join('.') || '(root)'}: ${issue.message}` : ''}`,
        );
      }
      return parsed.data;
    },

    /**
     * Downloads the package's bundle to `file`, refused unless it has the SHA-256 the package
     * names. Release hosts redirect (GitHub to its storage): redirects are followed.
     */
    async downloadBundle(repositoryUrl: string, appPackage: AppPackage, file: string) {
      const url = fileUrl(repositoryUrl, appPackage.bundle.url);
      let response: Response;
      try {
        response = await fetch(url, { signal: AbortSignal.timeout(BUNDLE_TIMEOUT_MS) });
      } catch {
        throw new AppPackageUnavailableError(`The bundle could not be downloaded from ${url}.`);
      }
      if (!response.ok || !response.body) {
        await response.body?.cancel();
        throw new AppPackageUnavailableError(`No bundle at ${url} (${response.status}).`);
      }
      const hash = createHash('sha256');
      const hashing = new Transform({
        transform(chunk: Buffer, _encoding, callback) {
          hash.update(chunk);
          callback(null, chunk);
        },
      });
      try {
        await pipeline(
          Readable.fromWeb(response.body),
          limitBytes(MAX_BUNDLE_BYTES),
          hashing,
          createWriteStream(file),
        );
      } catch (error) {
        if (error instanceof AppPackageUnavailableError) throw error;
        throw new AppPackageUnavailableError(`The bundle could not be downloaded from ${url}.`);
      }
      if (hash.digest('hex') !== appPackage.bundle.sha256) {
        throw new AppPackageUnavailableError(
          `The bundle at ${url} is not the one ${APP_PACKAGE_FILE} names (another SHA-256).`,
        );
      }
    },
  };
}

export type AppPackageGateway = ReturnType<typeof createAppPackageGateway>;
