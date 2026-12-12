import { randomUUID } from "node:crypto";
import { MAX_AVATAR_UPLOAD_BYTES, type Me } from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import type { DbClient } from "@/infrastructure/database/types";
import type { MediaStoragePort } from "@/infrastructure/storage/storage.port";
import { assertAuthenticated, type AuthActor } from "@/shared/authorization/rbac";
import { ValidationError } from "@/shared/errors/app-error";
import { findUserWithProfile, upsertProfile } from "./users.repository";
import { getMe } from "./users.service";

export interface AvatarDeps {
  storage: MediaStoragePort;
  process: (input: Uint8Array) => Promise<{ body: Uint8Array; mimeType: string }>;
}

/** Every learner's photos live under their own folder, so we never touch anyone else's. */
export function avatarFolder(userId: string): string {
  return `avatars/${userId}/`;
}

/**
 * Finds the storage key inside a stored avatar URL, only when it is one of this
 * learner's own uploads. Returns null for anything else, so nothing else is deleted.
 */
export function ownAvatarKey(userId: string, url: string | null | undefined): string | null {
  if (!url) return null;
  const folder = avatarFolder(userId);
  const at = url.indexOf(folder);
  if (at === -1) return null;
  const key = url.slice(at);
  return /^avatars\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/.test(key) ? key : null;
}

/**
 * Learner sets their profile photo. The file is checked by content, cropped to a
 * square WebP without metadata and stored under the learner's folder; the old
 * photo is then removed. If saving the profile fails, the new file is removed.
 */
export async function uploadMyAvatar(
  actor: AuthActor | null,
  file: { bytes: Uint8Array },
  deps: AvatarDeps,
  db: DbClient = prisma,
): Promise<Me> {
  const { userId } = assertAuthenticated(actor);
  if (file.bytes.byteLength === 0) throw new ValidationError("Choose a photo to upload.");
  if (file.bytes.byteLength > MAX_AVATAR_UPLOAD_BYTES) {
    throw new ValidationError("That photo is over 5 MB. Use a smaller one.");
  }

  const image = await deps.process(file.bytes);
  const before = await findUserWithProfile(db, userId);
  const key = `${avatarFolder(userId)}${randomUUID()}.webp`;
  const { url } = await deps.storage.putObject({
    key,
    contentType: image.mimeType,
    body: image.body,
  });

  try {
    await upsertProfile(db, userId, { avatarUrl: url });
  } catch (error) {
    await deps.storage.deleteObject(key).catch(() => undefined);
    throw error;
  }

  const oldKey = ownAvatarKey(userId, before?.profile?.avatarUrl);
  if (oldKey && oldKey !== key) await deps.storage.deleteObject(oldKey).catch(() => undefined);
  return getMe(actor, db);
}

/** Learner removes their profile photo; the app shows their initial again. */
export async function removeMyAvatar(
  actor: AuthActor | null,
  storage: MediaStoragePort,
  db: DbClient = prisma,
): Promise<Me> {
  const { userId } = assertAuthenticated(actor);
  const before = await findUserWithProfile(db, userId);
  if (before?.profile?.avatarUrl) {
    await upsertProfile(db, userId, { avatarUrl: null });
    const oldKey = ownAvatarKey(userId, before.profile.avatarUrl);
    if (oldKey) await storage.deleteObject(oldKey).catch(() => undefined);
  }
  return getMe(actor, db);
}
