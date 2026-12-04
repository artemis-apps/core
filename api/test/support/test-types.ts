import { defineEntityType, type EntityTypeDefinition } from '@ismou-workspace/contracts';
import { z } from 'zod';

/*
 * Small entity types of the core's tests: folders of notes. The core never imports a real type
 * package; these stand for any.
 */

const messages = (
  name: string,
  plural: string,
  permissions: string[],
  {
    kinds = {},
    actions = {},
  }: { kinds?: Record<string, string>; actions?: Record<string, string> } = {},
) => ({
  en: {
    name,
    plural,
    permissions: Object.fromEntries(
      permissions.map((permission) => [
        permission,
        { label: `${permission} ${plural.toLowerCase()}`, description: '' },
      ]),
    ),
    operations: {},
    kinds,
    actions,
  },
});

export const FOLDER_TYPE: EntityTypeDefinition = defineEntityType({
  id: 'notes.folder',
  version: 1,
  parent: null,
  titleFields: ['name'],
  data: z.object({ name: z.string() }),
  permissions: { read: null, write: 'read', share: 'read' },
  operations: { list: 'read', read: 'read', create: 'write', update: 'write', delete: 'write' },
  messages: messages('Folder', 'Folders', ['read', 'write', 'share']),
});

/**
 * Notes live in folders; `attachment` and `summary` are their own operations. A note is `plain`
 * or `rich`: other apps `open` it (a page) or `preview` it (their server answers a picture).
 */
export const NOTE_TYPE: EntityTypeDefinition = defineEntityType({
  id: 'notes.note',
  version: 1,
  parent: 'notes.folder',
  titleFields: ['title'],
  data: z.object({ title: z.string() }),
  permissions: { read: null, write: 'read', share: 'read' },
  operations: {
    list: 'read',
    read: 'read',
    create: 'write',
    update: 'write',
    delete: 'write',
    attachment: 'read',
    summary: 'read',
    archive: 'write',
  },
  kinds: ['plain', 'rich'],
  actions: {
    open: { permission: 'read', target: 'page' },
    preview: { permission: 'read', target: 'server' },
  },
  messages: messages('Note', 'Notes', ['read', 'write', 'share'], {
    kinds: { plain: 'Plain note', rich: 'Rich note' },
    actions: { open: 'Open with {app}', preview: 'Preview with {app}' },
  }),
});

export const NOTE_TYPES = [FOLDER_TYPE, NOTE_TYPE];

/** Every permission of both types: what an app providing and using them asks for. */
export const NOTE_PERMISSIONS = [
  'notes.folder:read',
  'notes.folder:write',
  'notes.folder:share',
  'notes.note:read',
  'notes.note:write',
  'notes.note:share',
] as const;
