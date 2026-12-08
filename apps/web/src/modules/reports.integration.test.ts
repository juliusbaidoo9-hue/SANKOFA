/**
 * Learner mistake reports, the CMS queue and the accuracy score against a real
 * PostgreSQL database. Skipped unless TEST_DATABASE_URL is set.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { resolveActorForIdentity, type AuthenticatedActor } from "@/modules/authentication";
import { createCard, transitionCard } from "@/modules/content";
import {
  getContentQuality,
  listReportsForAdmin,
  reportCard,
  resolveReportForAdmin,
} from "@/modules/reports";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("mistake reports (integration)", () => {
  let db: PrismaClient;
  let editor: AuthenticatedActor;
  let moderator: AuthenticatedActor;
  let learner: AuthenticatedActor;
  let learner2: AuthenticatedActor;
  const tag = `rtest-${Date.now()}`;
  const cardIds: string[] = [];

  async function card(title: string, publish: boolean) {
    const c = await createCard(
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
    cardIds.push(c.id);
    if (publish) {
      for (const action of ["SUBMIT_FOR_REVIEW", "APPROVE", "PUBLISH_NOW"] as const) {
        await transitionCard(editor, c.id, { action }, db);
      }
    }
    return c;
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
    moderator = await make("mod");
    learner = await make("learner");
    learner2 = await make("learner2");
    await db.user.update({ where: { id: editor.userId }, data: { role: "EDITOR" } });
    await db.user.update({ where: { id: moderator.userId }, data: { role: "MODERATOR" } });
    editor = { ...editor, role: "EDITOR" };
    moderator = { ...moderator, role: "MODERATOR" };
  });

  afterAll(async () => {
    await db.auditLog.deleteMany({ where: { entityId: { in: cardIds } } });
    await db.contentCard.deleteMany({ where: { id: { in: cardIds } } });
    await db.user.deleteMany({
      where: { id: { in: [editor, moderator, learner, learner2].map((a) => a.userId) } },
    });
    await db.$disconnect();
  });

  it("only takes reports on live cards, and OTHER needs a message", async () => {
    const draft = await card("Draft", false);
    await expect(reportCard(learner, draft.id, { reason: "TYPO" }, db)).rejects.toThrow(
      "Card not found",
    );
    const live = await card("Live", true);
    await expect(reportCard(learner, live.id, { reason: "OTHER" }, db)).rejects.toThrow(
      "Tell us what's wrong",
    );
    await expect(reportCard(null, live.id, { reason: "TYPO" }, db)).rejects.toThrow();
  });

  it("keeps one report per learner per card and lists it for the CMS", async () => {
    const live = await card("Rate", true);
    await reportCard(learner, live.id, { reason: "TYPO" }, db);
    await reportCard(
      learner,
      live.id,
      { reason: "WRONG_FACT", message: "Rate is 27%, not 29%" },
      db,
    );
    await reportCard(learner2, live.id, { reason: "OUT_OF_DATE" }, db);

    const list = await listReportsForAdmin(moderator, { cardId: live.id }, db);
    expect(list.total).toBe(2);
    const mine = list.items.find((r) => r.reason === "WRONG_FACT");
    expect(mine).toMatchObject({ message: "Rate is 27%, not 29%", status: "OPEN" });
    expect(JSON.stringify(list)).not.toContain(learner.userId);
  });

  it("lets editors (not moderators) confirm or dismiss, audit-logs it and moves the score", async () => {
    const live = await card("Score", true);
    await reportCard(learner, live.id, { reason: "WRONG_FACT" }, db);
    await reportCard(learner2, live.id, { reason: "OFFENSIVE", message: "Not really" }, db);
    const before = await getContentQuality(editor, db);
    const open = (await listReportsForAdmin(editor, { cardId: live.id }, db)).items;
    const fact = open.find((r) => r.reason === "WRONG_FACT")!;
    const other = open.find((r) => r.reason === "OFFENSIVE")!;

    await expect(
      resolveReportForAdmin(moderator, fact.id, { status: "CONFIRMED" }, db),
    ).rejects.toThrow("Insufficient role");

    const confirmed = await resolveReportForAdmin(
      editor,
      fact.id,
      { status: "CONFIRMED", note: "Fixed the rate" },
      db,
    );
    expect(confirmed).toMatchObject({ status: "CONFIRMED", resolutionNote: "Fixed the rate" });
    expect(confirmed.resolvedBy).toBe(`${tag}-editor@test.dev`);
    await resolveReportForAdmin(editor, other.id, { status: "DISMISSED" }, db);

    const after = await getContentQuality(editor, db);
    expect(after.cardsWithConfirmedErrors).toBe(before.cardsWithConfirmedErrors + 1);
    expect(after.openReports).toBe(before.openReports - 2);
    expect(after.errorsPer1000).not.toBeNull();

    const audit = await db.auditLog.findMany({
      where: { entityId: live.id, action: "report.resolve" },
    });
    expect(audit.map((a) => a.toStatus).sort()).toEqual(["CONFIRMED", "DISMISSED"]);

    // Sending the same report again reopens it.
    await reportCard(learner, live.id, { reason: "WRONG_FACT", message: "Still wrong" }, db);
    const reopened = await listReportsForAdmin(editor, { cardId: live.id, status: "OPEN" }, db);
    expect(reopened.items).toHaveLength(1);
    expect(reopened.statusCounts.DISMISSED).toBeGreaterThanOrEqual(1);
  });
});
