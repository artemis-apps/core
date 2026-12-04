import { createLogger, startHttpServer } from '@ismou-workspace/server-kit';
import { createCoreApp } from './core.app';
import { loadCoreConfig } from './core.config';
import { openCoreDatabase } from './database/core-database';
import { createAppSupervisor } from './modules/marketplace/app-process.supervisor';

const logger = createLogger({ name: 'core' });
const config = loadCoreConfig();
const { database, close } = openCoreDatabase(config);
const supervisor = createAppSupervisor({ logger, sandbox: config.apps?.sandbox });
const app = createCoreApp({ database, config, logger, runBackgroundJobs: true, supervisor });
startHttpServer({
  app,
  port: config.port,
  name: 'core',
  logger,
  onShutdown: () => {
    // The installed apps stop with the core: they finish their requests and exit.
    supervisor.stopAll();
    close();
  },
});
