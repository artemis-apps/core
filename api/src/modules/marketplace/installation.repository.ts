import type { AppPackage } from '@ismou-workspace/contracts';
import { asc, eq } from 'drizzle-orm';
import type { CoreDatabase } from '../../database/core-database';
import { installations } from './installation.entity';

/** An app the core runs, as it recorded it. */
export interface InstallationRecord {
  appId: string;
  repositoryId: string | null;
  package: AppPackage;
  installedBy: string | null;
  installedAt: Date;
}

const toRecord = (row: typeof installations.$inferSelect): InstallationRecord => ({
  appId: row.appId,
  repositoryId: row.repositoryId,
  package: row.package,
  installedBy: row.installedBy,
  installedAt: row.installedAt,
});

export function createInstallationRepository(database: CoreDatabase) {
  return {
    list(): InstallationRecord[] {
      return database
        .select()
        .from(installations)
        .orderBy(asc(installations.installedAt))
        .all()
        .map(toRecord);
    },

    find(appId: string): InstallationRecord | undefined {
      const row = database.select().from(installations).where(eq(installations.appId, appId)).get();
      return row && toRecord(row);
    },

    create(record: {
      appId: string;
      repositoryId: string;
      package: AppPackage;
      installedBy: string;
    }): InstallationRecord {
      const row = database
        .insert(installations)
        .values({ ...record, installedAt: new Date() })
        .returning()
        .get();
      return toRecord(row);
    },

    /** The package now running (an update). */
    replacePackage(appId: string, appPackage: AppPackage): InstallationRecord | undefined {
      const row = database
        .update(installations)
        .set({ package: appPackage })
        .where(eq(installations.appId, appId))
        .returning()
        .get();
      return row && toRecord(row);
    },

    delete(appId: string): boolean {
      return database.delete(installations).where(eq(installations.appId, appId)).run().changes > 0;
    },
  };
}

export type InstallationRepository = ReturnType<typeof createInstallationRepository>;
