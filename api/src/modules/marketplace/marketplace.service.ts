import {
  APP_RUNTIME,
  type AppPackage,
  type AppRepository,
  type AppRepositoryInput,
  type Installation,
  type InstallationState,
  InvalidRepositoryUrlError,
  installedAppUrl,
  repositoryFilesUrl,
  repositoryFileUrl,
} from '@ismou-workspace/contracts';
import type { InternalRoute, Logger } from '@ismou-workspace/server-kit';
import { HTTPException } from 'hono/http-exception';
import type { RecordActivity } from '../activity/activity-log.service';
import type { AppService } from '../apps/app.service';
import { type AppBundleStore, InvalidBundleError } from './app-bundle.store';
import { type AppPackageGateway, AppPackageUnavailableError } from './app-package.gateway';
import type { AppSupervisor } from './app-process.supervisor';
import type { AppRepositoryRecord, AppRepositoryRepository } from './app-repository.repository';
import type { InstallationRecord, InstallationRepository } from './installation.repository';

/**
 * Ids no app the core runs may take: on the core's origin, cookies are named after their owner
 * (`ismou_<owner>_…`), and these are the core's own.
 */
const RESERVED_APP_IDS = new Set(['core', 'oidc']);
/** Repositories change rarely: what they offer is read again after this long. */
const LISTING_TTL_MS = 5 * 60 * 1000;

type Listing = AppRepository['listing'];

/**
 * What the marketplace does for an app beyond running it: downloading, starting it until it is
 * enrolled, or why that failed.
 */
interface Job {
  state: Extract<InstallationState, 'installing' | 'starting' | 'failed'>;
  error: string | null;
}

export interface MarketplaceServiceOptions {
  /** The core's public URL: installed apps live under it (`installedAppUrl`). */
  coreUrl: string;
  /** Where the apps the core runs reach it, on the loopback interface (`http://127.0.0.1:4000`). */
  coreInternalUrl: string;
  repositories: AppRepositoryRepository;
  installations: InstallationRepository;
  packages: Pick<AppPackageGateway, 'fetchPackage' | 'downloadBundle'>;
  /**
   * Where the apps' files are, and what runs their servers. Without them (tests of other
   * modules), nothing is installed.
   */
  runtime:
    | { bundles: AppBundleStore; supervisor: Pick<AppSupervisor, 'start' | 'stop' | 'status'> }
    | undefined;
  appService: Pick<AppService, 'find' | 'enroll' | 'revoke'>;
  /**
   * The repositories every core lists (`built-in-repositories.json`): added when missing, never
   * removed.
   */
  builtInRepositories: readonly string[];
  recordActivity: RecordActivity;
  logger: Logger;
  now?: () => number;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * The marketplace (docs/architecture/marketplace.md): the repositories administrators trust, and
 * the apps the core runs from them: downloaded, unpacked, started, enrolled.
 */
export function createMarketplaceService({
  coreUrl,
  coreInternalUrl,
  repositories,
  installations,
  packages,
  runtime,
  appService,
  builtInRepositories,
  recordActivity,
  logger,
  now = Date.now,
}: MarketplaceServiceOptions) {
  const listings = new Map<string, { listing: Listing; readAt: number }>();
  const jobs = new Map<string, Job>();
  const supervisor = runtime?.supervisor;

  /** Where the core reads a repository's files: two addresses of the same files are one repository. */
  const filesUrlOf = (url: string) => {
    try {
      return repositoryFilesUrl(url);
    } catch {
      return url;
    }
  };
  const builtInFiles = new Set(builtInRepositories.map(filesUrlOf));
  const isBuiltIn = (repository: AppRepositoryRecord) =>
    builtInFiles.has(filesUrlOf(repository.url));

  /**
   * Lists the built-in repositories an administrator didn't add already (by any address of the
   * same files): the ones they did add stay as they are, with the apps installed from them.
   */
  function addBuiltInRepositories() {
    const listed = new Set(repositories.list().map(({ url }) => filesUrlOf(url)));
    for (const url of builtInRepositories) {
      if (listed.has(filesUrlOf(url))) continue;
      repositories.create({ url, addedBy: null });
      listed.add(filesUrlOf(url));
    }
  }
  addBuiltInRepositories();

  function requireRuntime() {
    if (!runtime) {
      throw new HTTPException(409, { message: 'This core does not run applications.' });
    }
    return runtime;
  }

  function getRepository(id: string): AppRepositoryRecord {
    const repository = repositories.find(id);
    if (!repository) throw new HTTPException(404, { message: 'Repository not found.' });
    return repository;
  }

  function getInstallation(appId: string): InstallationRecord {
    const installation = installations.find(appId);
    if (!installation) throw new HTTPException(404, { message: 'Installation not found.' });
    return installation;
  }

  /** Refused while the app is being installed: one change at a time. */
  function checkIdle(appId: string) {
    const state = jobs.get(appId)?.state;
    if (state === 'installing' || state === 'starting') {
      throw new HTTPException(409, { message: 'It is being installed: wait until it is done.' });
    }
  }

  async function readListing(repository: AppRepositoryRecord, fresh = false): Promise<Listing> {
    const cached = listings.get(repository.id);
    if (!fresh && cached && now() - cached.readAt < LISTING_TTL_MS) return cached.listing;
    let listing: Listing;
    try {
      const appPackage = await packages.fetchPackage(repository.url);
      listing =
        appPackage.runtime === APP_RUNTIME
          ? {
              status: 'available',
              package: appPackage,
              iconUrl: appPackage.icon ? repositoryFileUrl(repository.url, appPackage.icon) : null,
            }
          : {
              status: 'unavailable',
              reason: `${appPackage.name} ${appPackage.version} needs runtime ${appPackage.runtime}: this Ismou runs runtime ${APP_RUNTIME}.`,
            };
    } catch (error) {
      if (!(error instanceof AppPackageUnavailableError)) throw error;
      listing = { status: 'unavailable', reason: error.message };
    }
    listings.set(repository.id, { listing, readAt: now() });
    return listing;
  }

  async function availablePackage(repository: AppRepositoryRecord): Promise<AppPackage> {
    const listing = await readListing(repository, true);
    if (listing.status !== 'available') throw new HTTPException(502, { message: listing.reason });
    return listing.package;
  }

  const toRepository = async (
    repository: AppRepositoryRecord,
    fresh = false,
  ): Promise<AppRepository> => ({
    id: repository.id,
    url: repository.url,
    addedAt: repository.addedAt.toISOString(),
    builtIn: isBuiltIn(repository),
    listing: await readListing(repository, fresh),
  });

  function toInstallation(record: InstallationRecord): Installation {
    const url = installedAppUrl(coreUrl, record.appId);
    const job = jobs.get(record.appId);
    const running = supervisor?.status(record.appId);
    return {
      appId: record.appId,
      repositoryId: record.repositoryId,
      name: record.package.name,
      version: record.package.version,
      url,
      state: job?.state ?? running?.state ?? 'stopped',
      error: job?.error ?? running?.error ?? null,
      enrolled: appService.find(record.appId)?.app.url === url,
      installedAt: record.installedAt.toISOString(),
    };
  }

  /** Starts the version of the app that is unpacked. */
  async function startApp(appId: string, appPackage: AppPackage) {
    const { bundles, supervisor } = requireRuntime();
    const layout = await bundles.layout(appId, appPackage.bundle.sha256);
    await supervisor.start({
      appId,
      ...layout,
      publicUrl: installedAppUrl(coreUrl, appId),
      env: {
        NODE_ENV: 'production',
        PUBLIC_URL: installedAppUrl(coreUrl, appId),
        CORE_URL: coreUrl,
        CORE_INTERNAL_URL: coreInternalUrl,
      },
    });
  }

  /**
   * Runs a package in the background: its bundle downloaded and unpacked (unless it is already),
   * the running version stopped, the new one started, and the app enrolled by `enrollAs` unless
   * it is. A failure is the installation's state, shown to administrators.
   */
  async function deploy(
    record: InstallationRecord,
    appPackage: AppPackage,
    repositoryUrl: string | undefined,
    enrollAs: string | undefined,
  ) {
    const { appId } = record;
    const { sha256 } = appPackage.bundle;
    const { bundles } = requireRuntime();
    jobs.set(appId, { state: 'installing', error: null });
    try {
      if (!bundles.has(appId, sha256)) {
        if (!repositoryUrl) {
          throw new InvalidBundleError(
            'Its files are missing and its repository was removed: add it again.',
          );
        }
        const file = await bundles.downloadFile(appId);
        await packages.downloadBundle(repositoryUrl, appPackage, file);
        await bundles.unpack(appId, sha256, file);
      }
      if (appPackage !== record.package) installations.replacePackage(appId, appPackage);
    } catch (error) {
      if (!(error instanceof AppPackageUnavailableError || error instanceof InvalidBundleError)) {
        logger.error({ err: error, app: appId }, 'Unable to install an app');
      }
      jobs.set(appId, { state: 'failed', error: messageOf(error) });
      return;
    }
    jobs.set(appId, { state: 'starting', error: null });
    try {
      await startApp(appId, appPackage);
    } catch (error) {
      jobs.delete(appId);
      // A server that failed to start is `failed` already, saying why.
      if (supervisor?.status(appId)?.state !== 'failed') {
        jobs.set(appId, { state: 'failed', error: messageOf(error) });
      }
      return;
    }
    await bundles
      .prune(appId, sha256)
      .catch((error) => logger.warn({ err: error, app: appId }, 'Unable to remove old files'));
    if (enrollAs && !appService.find(appId)) {
      // Not enrolled (its types conflict...): it runs, and administrators enroll it by hand.
      await appService
        .enroll({ url: installedAppUrl(coreUrl, appId) }, enrollAs)
        .catch((error) =>
          logger.warn({ err: error, app: appId }, 'Unable to enroll an installed app'),
        );
    }
    jobs.delete(appId);
  }

  return {
    async listRepositories(): Promise<AppRepository[]> {
      return Promise.all(repositories.list().map((repository) => toRepository(repository)));
    },

    /** Adds a repository: the core will run what it publishes, so administrators trust it. */
    async addRepository(input: AppRepositoryInput, addedBy: string): Promise<AppRepository> {
      try {
        repositoryFilesUrl(input.url);
      } catch (error) {
        if (error instanceof InvalidRepositoryUrlError) {
          throw new HTTPException(400, { message: error.message });
        }
        throw error;
      }
      if (repositories.list().some(({ url }) => filesUrlOf(url) === filesUrlOf(input.url))) {
        throw new HTTPException(409, { message: 'This repository is listed already.' });
      }
      const repository = repositories.create({ url: input.url, addedBy });
      recordActivity({
        action: 'admin:repository-added',
        accountId: addedBy,
        details: { url: repository.url },
      });
      return toRepository(repository, true);
    },

    /** Removes a repository from the marketplace; the apps installed from it keep running. */
    removeRepository(id: string, removedBy: string) {
      const repository = getRepository(id);
      if (isBuiltIn(repository)) {
        throw new HTTPException(409, { message: 'Ismou lists this repository: it stays.' });
      }
      repositories.delete(id);
      listings.delete(id);
      recordActivity({
        action: 'admin:repository-removed',
        accountId: removedBy,
        details: { url: repository.url },
      });
    },

    listInstallations(): Installation[] {
      return installations.list().map(toInstallation);
    },

    /** Installs a repository's app: downloaded, started and enrolled in the background. */
    async install(repositoryId: string, installedBy: string): Promise<Installation> {
      requireRuntime();
      const repository = getRepository(repositoryId);
      const appPackage = await availablePackage(repository);
      if (RESERVED_APP_IDS.has(appPackage.id)) {
        throw new HTTPException(409, {
          message: `The id \`${appPackage.id}\` is the core's: ${appPackage.name} can't run here.`,
        });
      }
      if (installations.find(appPackage.id)) {
        throw new HTTPException(409, { message: `${appPackage.name} is installed already.` });
      }
      if (appService.find(appPackage.id)) {
        throw new HTTPException(409, {
          message: `An app with the id \`${appPackage.id}\` is enrolled already: revoke it first.`,
        });
      }
      const record = installations.create({
        appId: appPackage.id,
        repositoryId,
        package: appPackage,
        installedBy,
      });
      recordActivity({
        action: 'app:installed',
        accountId: installedBy,
        appId: record.appId,
        details: {
          name: appPackage.name,
          version: appPackage.version,
          url: installedAppUrl(coreUrl, record.appId),
        },
      });
      void deploy(record, appPackage, repository.url, installedBy);
      return toInstallation(record);
    },

    /**
     * Runs the repository's current version of an installed app (its data stays), or starts
     * the installed one again (after a failure, or once its repository was removed).
     */
    async update(appId: string, updatedBy: string): Promise<Installation> {
      requireRuntime();
      const record = getInstallation(appId);
      checkIdle(appId);
      const repository = record.repositoryId ? repositories.find(record.repositoryId) : undefined;
      let appPackage = record.package;
      if (repository) {
        appPackage = await availablePackage(repository);
        if (appPackage.id !== appId) {
          throw new HTTPException(409, { message: 'The repository now describes another app.' });
        }
      }
      if (appPackage.bundle.sha256 !== record.package.bundle.sha256) {
        recordActivity({
          action: 'app:installed',
          accountId: updatedBy,
          appId,
          details: {
            name: appPackage.name,
            version: appPackage.version,
            url: installedAppUrl(coreUrl, appId),
          },
        });
      }
      jobs.set(appId, { state: 'installing', error: null });
      void deploy(record, appPackage, repository?.url, updatedBy);
      return toInstallation(record);
    },

    /**
     * Uninstalls an app: it is revoked if enrolled, its server stops, its files go, and with
     * `deleteData` its data and its files on the core too.
     */
    async uninstall(appId: string, deleteData: boolean, uninstalledBy: string) {
      const record = getInstallation(appId);
      checkIdle(appId);
      if (appService.find(appId)?.app.url === installedAppUrl(coreUrl, appId)) {
        appService.revoke(appId, uninstalledBy, deleteData);
      }
      if (runtime) {
        await runtime.supervisor.stop(appId);
        await runtime.bundles.remove(appId, deleteData);
      }
      installations.delete(appId);
      jobs.delete(appId);
      recordActivity({
        action: 'app:uninstalled',
        accountId: uninstalledBy,
        appId,
        details: { name: record.package.name, dataDeleted: deleteData },
      });
    },

    /** Starts every installed app (the core starts): in the background, each on its own. */
    startInstalled() {
      if (!runtime) return;
      for (const record of installations.list()) {
        const repository = record.repositoryId ? repositories.find(record.repositoryId) : undefined;
        void deploy(record, record.package, repository?.url, undefined);
      }
    },

    /** Where an installed app's server answers now, on the loopback interface. */
    portOf(appId: string): number | undefined {
      const status = supervisor?.status(appId);
      return status?.state === 'running' ? status.port : undefined;
    },

    /** Whether the core runs that app (it may be starting, or failed). */
    isInstalled(appId: string): boolean {
      return installations.find(appId) !== undefined;
    },

    /** Where the core reaches installed apps directly (`createRoutedFetch`). */
    internalRoutes(): InternalRoute[] {
      return installations.list().flatMap(({ appId }) => {
        const port = supervisor?.status(appId)?.port;
        return port
          ? [
              {
                publicUrl: installedAppUrl(coreUrl, appId),
                internalOrigin: `http://127.0.0.1:${port}`,
              },
            ]
          : [];
      });
    },
  };
}

export type MarketplaceService = ReturnType<typeof createMarketplaceService>;
