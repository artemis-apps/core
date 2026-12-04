import type { ProviderCall, Providers, TypeProvider } from '@ismou-workspace/app-server';
import type { EntityPointer, ProviderEntity } from '@ismou-workspace/contracts';
import { HTTPException } from 'hono/http-exception';
import { FOLDER_TYPE, NOTE_TYPE } from './test-types';

/** One entity a test provider stores. */
export interface StoredEntity {
  type: string;
  id: string;
  ownerId: string;
  parentId: string | null;
  data: Record<string, unknown>;
}

/** One call the core made to a test provider. */
export interface RecordedCall extends ProviderCall {
  type: string;
  operation: string;
  entityId?: string;
  params?: Record<string, string>;
}

const PARENT_TYPES: Record<string, string | null> = {
  [FOLDER_TYPE.id]: FOLDER_TYPE.parent,
  [NOTE_TYPE.id]: NOTE_TYPE.parent,
};

/**
 * Folders and notes kept in memory, as a provider app stores them: for the call's owner only,
 * within the call's shared entity. Records every call, and fails on demand.
 */
export function createMemoryProviders() {
  const entities: StoredEntity[] = [];
  const calls: RecordedCall[] = [];
  let nextId = 1;
  /** A status the next calls answer with, instead of serving them. */
  let failure: number | undefined;

  const find = (ownerId: string, type: string, id: string) =>
    entities.find(
      (entity) => entity.ownerId === ownerId && entity.type === type && entity.id === id,
    );

  /** Whether the owner's entity lies within `ancestor` (itself, or a descendant of it). */
  function isWithin(ownerId: string, type: string, id: string, ancestor: EntityPointer): boolean {
    let current = find(ownerId, type, id);
    while (current) {
      if (current.type === ancestor.type && current.id === ancestor.id) return true;
      const parentType = PARENT_TYPES[current.type];
      current =
        parentType && current.parentId ? find(ownerId, parentType, current.parentId) : undefined;
    }
    return false;
  }

  const toProviderEntity = ({ id, parentId, data }: StoredEntity): ProviderEntity => ({
    id,
    parentId,
    url: null,
    createdAt: null,
    updatedAt: null,
    data,
  });

  function record(call: ProviderCall, type: string, operation: string, extra = {}) {
    calls.push({ ...call, type, operation, ...extra });
    if (failure) throw new HTTPException(failure as 500, { message: `Failing with ${failure}.` });
  }

  function provider(type: string): TypeProvider {
    const get = (call: ProviderCall, entityId: string) => {
      const entity = find(call.ownerId, type, entityId);
      if (!entity) throw new HTTPException(404, { message: 'Not found.' });
      return entity;
    };
    return {
      async list(call, params) {
        record(call, type, 'list', { params });
        return entities
          .filter(
            (entity) =>
              entity.type === type &&
              entity.ownerId === call.ownerId &&
              (!call.within || isWithin(call.ownerId, type, entity.id, call.within)),
          )
          .map(toProviderEntity);
      },
      async read(call, entityId) {
        record(call, type, 'read', { entityId });
        return toProviderEntity(get(call, entityId));
      },
      async create(call, parentId, input) {
        record(call, type, 'create');
        const data = (await input.json()) as Record<string, unknown>;
        if (typeof data.invalid === 'string') {
          throw new HTTPException(422, { message: data.invalid });
        }
        const entity = { type, id: `${type}-${nextId++}`, ownerId: call.ownerId, parentId, data };
        entities.push(entity);
        return toProviderEntity(entity);
      },
      async update(call, entityId, { parentId, input }) {
        record(call, type, 'update', { entityId });
        const entity = get(call, entityId);
        const parentType = PARENT_TYPES[type];
        if (parentId !== undefined && parentType && !find(call.ownerId, parentType, parentId)) {
          throw new HTTPException(404, { message: 'No such parent.' });
        }
        if (parentId !== undefined) entity.parentId = parentId;
        if (input) entity.data = { ...entity.data, ...((await input.json()) as object) };
        return toProviderEntity(entity);
      },
      async delete(call, entityId) {
        record(call, type, 'delete', { entityId });
        const entity = get(call, entityId);
        entities.splice(entities.indexOf(entity), 1);
      },
      async contains(call, ancestor, entityId) {
        return isWithin(call.ownerId, type, entityId, ancestor);
      },
    };
  }

  const providers: Providers = {
    [FOLDER_TYPE.id]: provider(FOLDER_TYPE.id),
    [NOTE_TYPE.id]: {
      ...provider(NOTE_TYPE.id),
      operations: {
        // A file whose content could run, were it not served inert.
        async attachment(call, entityId) {
          record(call, NOTE_TYPE.id, 'attachment', { entityId });
          return new Response('<script>alert(1)</script>', {
            status: 200,
            headers: {
              'content-type': 'text/html',
              'content-disposition': 'attachment; filename="note.html"',
              'cache-control': 'private, max-age=60',
              'x-provider-secret': 'never passed on',
            },
          });
        },
        async summary(call, entityId, request) {
          record(call, NOTE_TYPE.id, 'summary', { entityId });
          const url = new URL(request.url);
          return Response.json({
            entityId,
            method: request.method,
            words: url.searchParams.get('words'),
            via: url.searchParams.get('via'),
          });
        },
      },
    },
  };

  return {
    providers,
    entities,
    calls,
    /** Stores an entity directly, as the app's own users would. */
    seed(entity: Omit<StoredEntity, 'id'> & { id?: string }): StoredEntity {
      const stored = { ...entity, id: entity.id ?? `${entity.type}-${nextId++}` };
      entities.push(stored);
      return stored;
    },
    /** Makes every next call answer `status` (`undefined`: serve them again). */
    failWith(status: number | undefined) {
      failure = status;
    },
  };
}

export type MemoryProviders = ReturnType<typeof createMemoryProviders>;
