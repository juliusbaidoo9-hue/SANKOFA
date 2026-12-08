/**
 * CMS schedule calendar against a real PostgreSQL database.
 * Skipped unless TEST_DATABASE_URL is set. Uses a far-future week so other
 * suites' cards never land in it.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { resolveActorForIdentity, type AuthenticatedActor } from "@/modules/authentication";
import { createCard, getSchedule, transitionCard } from "@/modules/content";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("schedule calendar (integration)", () => {
  let db: PrismaClient;
  let editor: AuthenticatedActor;
  let learner: AuthenticatedActor;
  const tag = `stest-${Date.now()}`;
  const cardIds: string[] = [];

  async function approved(title: string) {
    const card = await createCard(
      editor,
      {
        type: "QUIZ",
        title: `${tag} ${title}`,
        body: {},
        worlds: ["BUSINESS"],
        questions: [{ prompt: "Q?", options: ["A", "B"], correctIndex: 0, explanation: "A." }],
      },
      db,
    );
    cardIds.push(card.id);
    await transitionCard(editor, card.id, { action: "SUBMIT_FOR_REVIEW" }, db);
    await transitionCard(editor, card.id, { action: "APPROVE" }, db);
    return card;
  }

  beforeAll(async () => {
    db = new PrismaClient({ datasources: { db: { url } } });
    const make = (who: string) =>
      resolveActorForIdentity(
        {
          firebaseUid: `${tag}-${who}`,
          email: `${tag}-${who}@test.dev`,
          phoneNumber: null,
          provider: "dev",
        },
        db,
      );
    editor = await make("editor");
    learner = await make("learner");
    await db.user.update({ where: { id: editor.userId }, data: { role: "EDITOR" } });
    editor = { ...editor, role: "EDITOR" };
  });

  afterAll(async () => {
    await db.auditLog.deleteMany({ where: { entityId: { in: cardIds } } });
    await db.contentCard.deleteMany({ where: { id: { in: cardIds } } });
    await db.user.deleteMany({ where: { id: { in: [editor.userId, learner.userId] } } });
    await db.$disconnect();
  });

  it("shows scheduled cards on their day and approved cards waiting for a date", async () => {
    const late = await approved("Afternoon");
    const early = await approved("Morning");
    const waiting = await approved("Waiting");
    await transitionCard(
      editor,
      late.id,
      { action: "SCHEDULE", publishAt: "2031-03-04T15:00:00.000Z" },
      db,
    );
    await transitionCard(
      editor,
      early.id,
      { action: "SCHEDULE", publishAt: "2031-03-04T06:30:00.000Z" },
      db,
    );

    const week = await getSchedule(editor, { from: "2031-03-02", days: "7" }, db);
    expect(week.from).toBe("2031-03-02");
    expect(week.to).toBe("2031-03-08");
    expect(week.days).toHaveLength(7);
    const wed = week.days.find((d) => d.date === "2031-03-04")!;
    expect(wed.items.map((i) => i.id)).toEqual([early.id, late.id]);
    expect(wed.items[0]).toMatchObject({ status: "SCHEDULED", isLive: false });
    expect(wed.missingDailyPulse).toBe(true);
    expect(week.days.filter((d) => d.items.length > 0)).toHaveLength(1);
    expect(week.unscheduled.map((u) => u.id)).toContain(waiting.id);
    expect(week.unscheduled.map((u) => u.id)).not.toContain(early.id);
  });

  it("is for CMS staff only and rejects bad ranges", async () => {
    await expect(getSchedule(learner, {}, db)).rejects.toThrow("Insufficient role");
    await expect(getSchedule(editor, { from: "2031-02-30", days: "7" }, db)).rejects.toThrow(
      "Request validation failed",
    );
    await expect(getSchedule(editor, { days: "60" }, db)).rejects.toThrow(
      "Request validation failed",
    );
  });
});
