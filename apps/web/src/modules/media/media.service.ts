import { randomUUID } from "node:crypto";
import {
  ADMIN_PAGE_SIZE,
  MAX_IMAGE_UPLOAD_BYTES,
  MediaListQuerySchema,
  MediaUploadFieldsSchema,
  type MediaAsset,
} from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import type { MediaStoragePort } from "@/infrastructure/storage/storage.port";
import { recordAudit } from "@/modules/audit";
import { CMS_READ_ROLES, EDITORIAL_ROLES } from "@/modules/content/editorial.domain";
import { assertHasRole, type AuthActor } from "@/shared/authorization/rbac";
import { ConflictError, NotFoundError, ValidationError } from "@/shared/errors/app-error";
import { parseSchema } from "@/shared/validation/parse-schema";
import {
  createMediaRow,
  deleteMediaRow,
  findMedia,
  listMediaRows,
  type MediaRow,
} from "./media.repository";

type Db = typeof prisma;

export interface MediaDeps {
  storage: MediaStoragePort;
  process: (input: Uint8Array) => Promise<{
    body: Uint8Array;
    width: number;
    height: number;
    mimeType: string;
  }>;
}

export function toMediaAsset(row: MediaRow): MediaAsset {
  return {
    id: row.id,
    url: row.url,
    width: row.width,
    height: row.height,
    bytes: row.bytes,
    credit: row.credit,
    alt: row.alt,
    uploadedBy: row.uploadedBy?.authIdentities[0]?.email ?? null,
    createdAt: row.createdAt.toISOString(),
    usedBy: row._count.cards,
  };
}

/**
 * Stores a photo for cards. The file is checked by content, resized and saved
 * as WebP; the credit, alt text and licence confirmation are required.
 * If the database write fails, the stored file is removed again.
 */
export async function uploadMedia(
  actor: AuthActor | null,
  file: { bytes: Uint8Array },
  rawFields: unknown,
  deps: MediaDeps,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<MediaAsset> {
  const a = assertHasRole(actor, EDITORIAL_ROLES);
  const fields = parseSchema(MediaUploadFieldsSchema, rawFields);
  if (file.bytes.byteLength === 0) throw new ValidationError("Choose a photo to upload.");
  if (file.bytes.byteLength > MAX_IMAGE_UPLOAD_BYTES) {
    throw new ValidationError("That photo is over 8 MB. Use a smaller one.");
  }

  const image = await deps.process(file.bytes);
  const month = now.toISOString().slice(0, 7);
  const key = `cards/${month}/${randomUUID()}.webp`;
  const { url } = await deps.storage.putObject({
    key,
    contentType: image.mimeType,
    body: image.body,
  });

  try {
    const row = await db.$transaction(async (tx) => {
      const created = await createMediaRow(tx, {
        storageKey: key,
        url,
        mimeType: image.mimeType,
        width: image.width,
        height: image.height,
        bytes: image.body.byteLength,
        credit: fields.credit,
        alt: fields.alt,
        uploadedById: a.userId,
      });
      await recordAudit(tx, {
        actorId: a.userId,
        action: "media.upload",
        entityType: "media_asset",
        entityId: created.id,
        note: fields.credit,
      });
      return created;
    });
    return toMediaAsset(row);
  } catch (error) {
    await deps.storage.deleteObject(key).catch(() => undefined);
    throw error;
  }
}

export async function listMedia(
  actor: AuthActor | null,
  rawQuery: unknown,
  db: Db = prisma,
): Promise<{ items: MediaAsset[]; total: number; page: number; pageSize: number }> {
  assertHasRole(actor, CMS_READ_ROLES);
  const query = parseSchema(MediaListQuerySchema, rawQuery);
  const { items, total } = await listMediaRows(db, {
    q: query.q || undefined,
    skip: (query.page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });
  return { items: items.map(toMediaAsset), total, page: query.page, pageSize: ADMIN_PAGE_SIZE };
}

/** Removes an unused photo from storage and the library. */
export async function deleteMedia(
  actor: AuthActor | null,
  id: string,
  storage: MediaStoragePort,
  db: Db = prisma,
): Promise<void> {
  const a = assertHasRole(actor, EDITORIAL_ROLES);
  const row = await findMedia(db, id);
  if (!row) throw new NotFoundError("Photo not found.");
  if (row._count.cards > 0) {
    throw new ConflictError("This photo is used by a card. Remove it from the card first.");
  }
  await db.$transaction(async (tx) => {
    await deleteMediaRow(tx, id);
    await recordAudit(tx, {
      actorId: a.userId,
      action: "media.delete",
      entityType: "media_asset",
      entityId: id,
    });
  });
  await storage.deleteObject(row.storageKey);
}
