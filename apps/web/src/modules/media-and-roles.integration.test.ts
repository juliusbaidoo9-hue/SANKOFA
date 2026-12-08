/**
 * Photo library and team roles against a real PostgreSQL database.
 * Skipped unless TEST_DATABASE_URL points at a disposable, migrated database.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { processImage } from "@/infrastructure/images/image-processor";
import type { MediaStoragePort } from "@/infrastructure/storage/storage.port";
import { resolveActorForIdentity, type AuthenticatedActor } from "@/modules/authentication";
import { createCard, getCard, transitionCard } from "@/modules/content";
import { getFeedPage } from "@/modules/feed";
import { deleteMedia, listMedia, uploadMedia } from "@/modules/media";
import { changeUserRole, listUsersForAdmin, updateMyProfile } from "@/modules/users";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("photos and team roles (integration)", () => {
  let db: PrismaClient;
  let admin: AuthenticatedActor;
  let other: AuthenticatedActor;
  const tag = `mtest-${Date.now()}`;
  const stored = new Map<string, Uint8Array>();
  const storage: MediaStoragePort = {
    async putObject({ key, body }) {
      stored.set(key, body);
      return { url: `https://media.test/${key}` };
    },
    async deleteObject(key) {
      stored.delete(key);
    },
  };
  const deps = { storage, process: processImage };
  const cardIds: string[] = [];

  async function photo() {
    return new Uint8Array(
      await sharp({ create: { width: 1600, height: 1000, channels: 3, background: "#3EB489" } })
        .jpeg()
        .toBuffer(),
    );
  }

  beforeAll(async () => {
    db = new PrismaClient({ datasources: { db: { url } } });
    const make = async (who: string) =>
      resolveActorForIdentity(
        {
          firebaseUid: `${tag}-${who}`,
          email: `${tag}-${who}@test.dev`,
          phoneNumber: null,
          provider: "dev",
        },
        db,
      );
    admin = await make("admin");
    other = await make("other");
    await db.user.update({ where: { id: admin.userId }, data: { role: "ADMIN" } });
    admin = { ...admin, role: "ADMIN" };
    await updateMyProfile(
      other,
      { firstName: "Kwame", worlds: ["BUSINESS"], dailyGoalMinutes: 5, completeOnboarding: true },
      db,
    );
  });

  afterAll(async () => {
    await db.contentCard.deleteMany({ where: { id: { in: cardIds } } });
    await db.mediaAsset.deleteMany({ where: { credit: { startsWith: tag } } });
    await db.user.deleteMany({ where: { id: { in: [admin.userId, other.userId] } } });
    await db.$disconnect();
  });

  it("uploads a photo only with a credit, alt text and licence confirmation", async () => {
    await expect(
      uploadMedia(
        admin,
        { bytes: await photo() },
        { credit: `${tag} x`, alt: "A market" },
        deps,
        db,
      ),
    ).rejects.toThrow("Request validation failed");
    await expect(uploadMedia(other, { bytes: await photo() }, {}, deps, db)).rejects.toThrow(
      "Insufficient role",
    );

    const asset = await uploadMedia(
      admin,
      { bytes: await photo() },
      {
        credit: `${tag} Photo: A. Mensah`,
        alt: "Tomatoes on a market stall",
        confirmLicensed: "true",
      },
      deps,
      db,
    );
    expect(asset).toMatchObject({ width: 1280, height: 800, usedBy: 0 });
    expect(asset.url).toMatch(/^https:\/\/media\.test\/cards\/\d{4}-\d{2}\/.+\.webp$/);
    expect(stored.size).toBe(1);
  });

  it("shows the photo on the card in the learner feed and protects it while used", async () => {
    const { items } = await listMedia(admin, { q: tag }, db);
    const asset = items[0]!;
    const card = await createCard(
      admin,
      {
        type: "QUIZ",
        title: `${tag} With a photo`,
        body: {},
        worlds: ["BUSINESS"],
        imageId: asset.id,
        questions: [{ prompt: "Q?", options: ["A", "B"], correctIndex: 0, explanation: "A." }],
      },
      db,
    );
    cardIds.push(card.id);
    expect(card.image).toMatchObject({ id: asset.id, alt: "Tomatoes on a market stall" });
    for (const action of ["SUBMIT_FOR_REVIEW", "APPROVE", "PUBLISH_NOW"] as const) {
      await transitionCard(admin, card.id, { action }, db);
    }
    const feed = await getFeedPage(other, undefined, db);
    expect(feed.cards.find((c) => c.id === card.id)?.image).toEqual({
      url: asset.url,
      alt: asset.alt,
      credit: asset.credit,
    });
    await expect(deleteMedia(admin, asset.id, storage, db)).rejects.toThrow("used by a card");
    expect((await getCard(admin, card.id, db)).image?.id).toBe(asset.id);
  });

  it("refuses a card image that is not in the library", async () => {
    await expect(
      createCard(
        admin,
        {
          type: "QUIZ",
          title: `${tag} Ghost photo`,
          body: {},
          worlds: ["BUSINESS"],
          imageId: "00000000-0000-4000-8000-000000000000",
        },
        db,
      ),
    ).rejects.toThrow("no longer in the library");
  });

  it("deletes an unused photo from the library and storage", async () => {
    const asset = await uploadMedia(
      admin,
      { bytes: await photo() },
      { credit: `${tag} spare`, alt: "A spare photo", confirmLicensed: "true" },
      deps,
      db,
    );
    const before = stored.size;
    await deleteMedia(admin, asset.id, storage, db);
    expect(stored.size).toBe(before - 1);
  });

  it("lets an admin change roles, logs searches, and protects admins", async () => {
    await expect(listUsersForAdmin(other, {}, db)).rejects.toThrow("Insufficient role");

    const found = await listUsersForAdmin(admin, { q: `${tag}-other` }, db);
    expect(found.items.map((u) => u.id)).toEqual([other.userId]);
    const searches = await db.auditLog.count({
      where: { actorId: admin.userId, action: "user.search", note: `${tag}-other` },
    });
    expect(searches).toBe(1);

    const promoted = await changeUserRole(admin, other.userId, { role: "EDITOR" }, db);
    expect(promoted.role).toBe("EDITOR");
    await expect(changeUserRole(admin, admin.userId, { role: "LEARNER" }, db)).rejects.toThrow(
      "your own role",
    );
    const editor = { ...other, role: "EDITOR" as const };
    await expect(changeUserRole(editor, admin.userId, { role: "LEARNER" }, db)).rejects.toThrow(
      "Insufficient role",
    );
    const staff = await listUsersForAdmin(admin, { role: "STAFF", q: tag }, db);
    expect(staff.items.map((u) => u.role).sort()).toEqual(["ADMIN", "EDITOR"]);
  });
});
