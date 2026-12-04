import { resolve } from 'node:path';
import {
  originVariable,
  parseEnvironment,
  portVariable,
  webRootVariable,
} from '@ismou-workspace/server-kit';
import { z } from 'zod';

// Defaults are relative to this module, which resolves identically from `src/` and bundled `dist/`.
const CoreEnvironmentSchema = z.object({
  PORT: portVariable(4000),
  /** Public origin of the core. The OIDC issuer derives from it, so it must never change. */
  PUBLIC_URL: originVariable().default('http://localhost:4000'),
  DATABASE_PATH: z.string().min(1).default('./data/core.db'),
  /** Where the apps installed from the marketplace live: their files and their data. */
  APPS_FOLDER: z.string().min(1).default('./data/apps'),
  /**
   * The `node_modules` folder holding the native modules installed apps use (`better-sqlite3`,
   * `sharp`): the core's own.
   */
  APP_RUNTIME_MODULES: z
    .string()
    .min(1)
    .default(resolve(import.meta.dirname, '../node_modules')),
  /**
   * Runs installed apps under Node's permission model (their folders only, no processes).
   * `false` when a system refuses it.
   */
  APP_SANDBOX: z.stringbool().default(true),
  WEB_ROOT: webRootVariable(resolve(import.meta.dirname, '../../web/dist')),
  MIGRATIONS_FOLDER: z
    .string()
    .min(1)
    .default(resolve(import.meta.dirname, '../drizzle')),
});

export interface CoreConfig {
  port: number;
  publicUrl: string;
  databasePath: string;
  migrationsFolder: string;
  /** Built web client to serve. Absent in tests, which only exercise the API. */
  webRoot?: string;
  /** How the core runs the apps of the marketplace. Absent in tests of other modules. */
  apps?: {
    folder: string;
    runtimeModules: string;
    sandbox: boolean;
  };
}

export function loadCoreConfig(
  environment: Record<string, string | undefined> = process.env,
): CoreConfig {
  const variables = parseEnvironment(CoreEnvironmentSchema, environment);
  return {
    port: variables.PORT,
    publicUrl: variables.PUBLIC_URL,
    databasePath: variables.DATABASE_PATH,
    migrationsFolder: variables.MIGRATIONS_FOLDER,
    webRoot: variables.WEB_ROOT,
    apps: {
      folder: resolve(variables.APPS_FOLDER),
      runtimeModules: resolve(variables.APP_RUNTIME_MODULES),
      sandbox: variables.APP_SANDBOX,
    },
  };
}
