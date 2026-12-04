import {
  CORE_STORAGE_PATHS,
  FileUploadFieldsSchema,
  type StoredFile,
} from '@ismou-workspace/contracts';
import { validate } from '@ismou-workspace/server-kit';
import { type Context, Hono } from 'hono';
import type { RequireApp } from '../apps/require-app.middleware';
import type { StorageService } from './storage.service';
import type { StoredFileContent } from './stored-file.repository';
import { limitStorageUploadSize, UploadedFileSchema } from './upload.middleware';

/** A public file never changes (a new upload is a new file): caches may keep it for good. */
const PUBLIC_CACHE_CONTROL = 'public, max-age=31536000, immutable';
/** A private file is relayed by its app after its own checks: never kept along the way. */
const PRIVATE_CACHE_CONTROL = 'private, no-store';
/**
 * Whatever a file holds, it never runs as the core: no scripts, no plugins, no requests, an
 * opaque origin. Pictures still show where they are embedded (the policy is not theirs).
 */
const INERT_CONTENT_POLICY =
  "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'";

const FileUploadFormSchema = FileUploadFieldsSchema.extend({ file: UploadedFileSchema });

function sendFile(context: Context, { file, content }: StoredFileContent, cacheControl: string) {
  // SQLite hands back Buffers over plain ArrayBuffers: sent as they are, without a copy.
  return context.body(content as Uint8Array<ArrayBuffer>, 200, {
    'Content-Type': file.contentType,
    'Cache-Control': cacheControl,
    'Content-Security-Policy': INERT_CONTENT_POLICY,
    'X-Content-Type-Options': 'nosniff',
  });
}

export interface StorageRoutesOptions {
  storageService: StorageService;
  requireApp: RequireApp;
}

/** Apps manage their files server to server; public files are served to any origin. */
export function createStorageRoutes({ storageService, requireApp }: StorageRoutesOptions) {
  return new Hono()
    .post(
      CORE_STORAGE_PATHS.files,
      requireApp,
      limitStorageUploadSize,
      validate('form', FileUploadFormSchema),
      async (context) => {
        const { file, visibility } = context.req.valid('form');
        const stored = await storageService.upload(context.get('app').id, visibility, file);
        return context.json(stored satisfies StoredFile, 201);
      },
    )

    .get(CORE_STORAGE_PATHS.file, requireApp, (context) => {
      const found = storageService.readOwned(context.get('app').id, context.req.param('fileId'));
      return sendFile(context, found, PRIVATE_CACHE_CONTROL);
    })

    .delete(CORE_STORAGE_PATHS.file, requireApp, (context) => {
      storageService.delete(context.get('app').id, context.req.param('fileId'));
      return context.body(null, 204);
    })

    .get(CORE_STORAGE_PATHS.publicFile, (context) =>
      sendFile(
        context,
        storageService.readPublic(context.req.param('fileId')),
        PUBLIC_CACHE_CONTROL,
      ),
    );
}

/** Path prefix of the public files, embeddable by every origin. */
export const PUBLIC_FILES_PREFIX = CORE_STORAGE_PATHS.publicFile.slice(
  0,
  CORE_STORAGE_PATHS.publicFile.indexOf(':'),
);
