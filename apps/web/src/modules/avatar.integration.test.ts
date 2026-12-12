/**
 * Profile photo upload against a real PostgreSQL database.
 * Skipped unless TEST_DATABASE_URL points at a disposable, migrated database.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { processAvatar } from "@/infrastructure/images/image-processor";
import type { MediaStoragePort } from "@/infrastructure/storage/storage.port";
import { resolveActorForIdentity, type AuthenticatedActor } from "@/modules/authentication";
import {
  purgeDeletedAccounts,
  removeMyAvatar,
  requestAccountDeletion,
  uploadMyAvatar,
} from "@/modules/users";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("profile photo (integration)", () => {
  let db: PrismaClient;
  let learner: AuthenticatedActor;
  const tag = `avtest-${Date.now()}`;
  const stored = new Map<string, Uint8Array>();
  const storage: MediaStoragePort = {
    async putObject({ key, body }) {
      stored.set(key, body);
      return { url: `https://media.test/media/${key}` };
    },
    async deleteObject(key) {
      stored.delete(key);
    },
  };
  const deps = { storage, process: processAvatar };
  const revoker = { revokeSessions: async () => undefined, deleteIdentity: async () => undefined };

  async function photo(colour: string) {
    return new Uint8Array(
      await sharp({ create: { width: 900, height: 600, channels: 3, background: colour } })
        .jpeg()
        .toBuffer(),
    );
  }

  beforeAll(async () => {
    db = new PrismaClient({ datasources: { db: { url } } });
    learner = await resolveActorForIdentity(
      { firebaseUid: `${tag}-a`, email: null, phoneNumber: null, provider: "dev" },
      db,
    );
  });

  afterAll(async () => {
    await db.user.deleteMany({ where: { id: learner.userId } });
    await db.$disconnect();
  });

  it("stores a square photo in the learner's folder and replaces the old one", async () => {
    const first = await uploadMyAvatar(learner, { bytes: await photo("#FF6F61") }, deps, db);
    expect(first.profile.avatarUrl).toMatch(
      new RegExp(`^https://media.test/media/avatars/${learner.userId}/[0-9a-f-]+\\.webp$`),
    );
    expect(stored.size).toBe(1);

    const second = await uploadMyAvatar(learner, { bytes: await photo("#3EB489") }, deps, db);
    expect(second.profile.avatarUrl).not.toBe(first.profile.avatarUrl);
    expect(stored.size).toBe(1);
    const [only] = [...stored.values()];
    expect(await sharp(only).metadata()).toMatchObject({ width: 512, height: 512 });
  });

  it("refuses files that are not photos and keeps the current one", async () => {
    await expect(
      uploadMyAvatar(learner, { bytes: new TextEncoder().encode("nope") }, deps, db),
    ).rejects.toThrow("isn't an image");
    expect(stored.size).toBe(1);
  });

  it("removes the photo", async () => {
    const me = await removeMyAvatar(learner, storage, db);
    expect(me.profile.avatarUrl).toBeNull();
    expect(stored.size).toBe(0);
  });

  it("deletes the photo when the account is purged", async () => {
    await uploadMyAvatar(learner, { bytes: await photo("#0B1F3A") }, deps, db);
    expect(stored.size).toBe(1);
    const now = new Date();
    await requestAccountDeletion(learner, revoker, db, now);
    await purgeDeletedAccounts(revoker, db, new Date(now.getTime() + 8 * 86_400_000), storage);
    expect(stored.size).toBe(0);
  });
});
