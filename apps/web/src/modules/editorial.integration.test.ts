/**
 * Admin CMS editorial flow against a real PostgreSQL database.
 * Skipped unless TEST_DATABASE_URL points at a disposable, migrated database.
 * Never point this at staging or production.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import type { AdminCardInput } from "@sankofa/contracts";
import { resolveActorForIdentity, type AuthenticatedActor } from "@/modules/authentication";
import {
  createCard,
  getAdminMe,
  getCard,
  getCardAudit,
  ingestAiDraft,
  listCards,
  listQuizQuestions,
  setClaimVerdict,
  transitionCard,
  updateCard,
} from "@/modules/content";
import { getFeedPage } from "@/modules/feed";
import { updateMyProfile } from "@/modules/users";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("editorial workflow (integration)", () => {
  let db: PrismaClient;
  let editor: AuthenticatedActor;
  let learner: AuthenticatedActor;
  const tag = `itest-${Date.now()}`;
  const createdCardIds: string[] = [];

  const quizCard: AdminCardInput = {
    type: "QUIZ",
    title: `${tag} Margin check`,
    body: { intro: "Quick check on pricing." },
    worlds: ["BUSINESS"],
    questions: [
      {
        prompt: "You sell at 10 cedis and it costs 8. What is your margin?",
        options: ["20%", "25%", "80%"],
        correctIndex: 0,
        explanation: "Profit 2 divided by price 10 is 20%.",
      },
    ],
  };

  beforeAll(async () => {
    db = new PrismaClient({ datasources: { db: { url } } });
    editor = await resolveActorForIdentity(
      {
        firebaseUid: `${tag}-editor`,
        email: `${tag}@editor.test`,
        phoneNumber: null,
        provider: "dev",
      },
      db,
    );
    await db.user.update({ where: { id: editor.userId }, data: { role: "EDITOR" } });
    editor = { ...editor, role: "EDITOR" };
    learner = await resolveActorForIdentity(
      { firebaseUid: `${tag}-learner`, email: null, phoneNumber: null, provider: "dev" },
      db,
    );
    await updateMyProfile(
      learner,
      {
        firstName: "Esi",
        worlds: ["BUSINESS"],
        dailyGoalMinutes: 5,
        completeOnboarding: true,
      },
      db,
    );
  });

  afterAll(async () => {
    await db.contentCard.deleteMany({ where: { id: { in: createdCardIds } } });
    await db.auditLog.deleteMany({ where: { entityId: { in: createdCardIds } } });
    await db.user.deleteMany({ where: { id: { in: [editor.userId, learner.userId] } } });
    await db.$disconnect();
  });

  it("keeps learners out of the CMS", async () => {
    await expect(getAdminMe(learner, db)).rejects.toThrow("Insufficient role");
    await expect(createCard(learner, quizCard, db)).rejects.toThrow("Insufficient role");
    expect(await getAdminMe(editor, db)).toMatchObject({ role: "EDITOR", canEdit: true });
  });

  it("takes a human card from draft to the learner feed", async () => {
    const draft = await createCard(editor, quizCard, db);
    createdCardIds.push(draft.id);
    expect(draft).toMatchObject({ status: "DRAFT", origin: "HUMAN", editable: true });
    expect(draft.readiness.ready).toBe(true);

    await transitionCard(editor, draft.id, { action: "SUBMIT_FOR_REVIEW" }, db);
    await transitionCard(editor, draft.id, { action: "APPROVE" }, db);
    await expect(updateCard(editor, draft.id, quizCard, db)).rejects.toThrow("back to draft");
    const live = await transitionCard(editor, draft.id, { action: "PUBLISH_NOW" }, db);
    expect(live).toMatchObject({ status: "PUBLISHED", isLive: true });

    const feed = await getFeedPage(learner, undefined, db);
    expect(feed.cards.map((c) => c.id)).toContain(draft.id);

    const history = await getCardAudit(editor, draft.id, db);
    expect(history.map((h) => h.action)).toEqual([
      "card.transition.PUBLISH_NOW",
      "card.transition.APPROVE",
      "card.transition.SUBMIT_FOR_REVIEW",
      "card.create",
    ]);
    expect(history[0]?.actor).toBe(`${tag}@editor.test`);

    const bank = await listQuizQuestions(editor, { q: tag }, db);
    expect(bank.items[0]).toMatchObject({ correctIndex: 0, attempts: 0, correctRate: null });
  });

  it("keeps a scheduled card out of the feed until its time", async () => {
    const card = await createCard(editor, { ...quizCard, title: `${tag} Later` }, db);
    createdCardIds.push(card.id);
    await transitionCard(editor, card.id, { action: "SUBMIT_FOR_REVIEW" }, db);
    await transitionCard(editor, card.id, { action: "APPROVE" }, db);
    const scheduled = await transitionCard(
      editor,
      card.id,
      { action: "SCHEDULE", publishAt: new Date(Date.now() + 3_600_000).toISOString() },
      db,
    );
    expect(scheduled).toMatchObject({ status: "SCHEDULED", isLive: false });
    const before = await getFeedPage(learner, undefined, db);
    expect(before.cards.map((c) => c.id)).not.toContain(card.id);

    const later = new Date(Date.now() + 2 * 3_600_000);
    const after = await getFeedPage(learner, undefined, db, later);
    expect(after.cards.map((c) => c.id)).toContain(card.id);
  });

  it("returns the existing card when an AI draft with the same externalId is sent again", async () => {
    const draft = {
      type: "STORY_TRAILER",
      title: "Integration legend story",
      body: { hook: "A hook.", text: "A short story.", mediaUrl: "https://example.com/v.mp4" },
      worlds: ["BUSINESS"],
      ai: { model: "n8n-video-pipeline", promptVersion: "legend-story-v1" },
      externalId: `notion:${tag}`,
    };
    const first = await ingestAiDraft(draft, db);
    createdCardIds.push(first.id);
    expect(first).toMatchObject({ status: "DRAFT", duplicate: false });
    const again = await ingestAiDraft({ ...draft, title: "Changed title" }, db);
    expect(again).toEqual({ id: first.id, status: "DRAFT", duplicate: true });
    expect(await db.contentCard.count({ where: { externalId: `notion:${tag}` } })).toBe(1);
  });

  it("holds an AI draft in the inbox until its facts are checked and an editor approves", async () => {
    const { id } = await ingestAiDraft(
      {
        type: "DAILY_PULSE",
        title: `${tag} Policy rate`,
        body: {
          headline: "Policy rate held",
          text: "The central bank kept its policy rate unchanged this month.",
          whyItMatters: "Loan costs for your business stay where they are for now.",
        },
        worlds: ["BUSINESS"],
        sourceName: "Bank of Ghana",
        sourceUrl: "https://www.bog.gov.gh/",
        claims: [
          {
            text: "The policy rate was unchanged.",
            kind: "STATISTIC",
            sources: ["https://www.bog.gov.gh/mpc"],
          },
        ],
        ai: { model: "claude-sonnet-5-5", promptVersion: "daily-pulse@1" },
      },
      db,
    );
    createdCardIds.push(id);

    const inbox = await listCards(editor, { origin: "AI", q: tag }, db);
    expect(inbox.items.map((i) => i.id)).toEqual([id]);
    expect(inbox.items[0]).toMatchObject({ status: "DRAFT", openClaims: 1 });

    await transitionCard(editor, id, { action: "SUBMIT_FOR_REVIEW" }, db);
    await expect(transitionCard(editor, id, { action: "APPROVE" }, db)).rejects.toThrow(
      "not ready",
    );

    const card = await getCard(editor, id, db);
    const claimId = card.claims[0]!.id;
    const oneSource = await setClaimVerdict(editor, id, claimId, { status: "VERIFIED" }, db);
    expect(oneSource.readiness.problems).toEqual(["Fact 1 (number) needs 2 independent sources."]);

    const checked = await setClaimVerdict(
      editor,
      id,
      claimId,
      {
        status: "VERIFIED",
        sources: ["https://www.bog.gov.gh/mpc", "https://www.myjoyonline.com/business"],
        note: "Matches the MPC statement.",
      },
      db,
    );
    expect(checked.claims[0]).toMatchObject({
      status: "VERIFIED",
      checkedBy: `${tag}@editor.test`,
    });
    expect(checked.ai).toEqual({ model: "claude-sonnet-5-5", promptVersion: "daily-pulse@1" });

    // Editing the fact's wording sends it back to Unchecked.
    const edited = await updateCard(
      editor,
      id,
      {
        type: "DAILY_PULSE",
        title: checked.title,
        body: checked.body,
        worlds: checked.worlds,
        sourceName: checked.sourceName,
        sourceUrl: checked.sourceUrl,
        claims: [
          {
            id: claimId,
            text: "The policy rate stayed the same.",
            kind: "STATISTIC",
            sources: checked.claims[0]!.sources,
          },
        ],
      },
      db,
    );
    expect(edited.claims[0]?.status).toBe("UNCHECKED");
    await setClaimVerdict(editor, id, claimId, { status: "VERIFIED" }, db);

    const approved = await transitionCard(editor, id, { action: "APPROVE" }, db);
    expect(approved.status).toBe("APPROVED");
  });

  it("requires a note to reject and records it", async () => {
    const { id } = await ingestAiDraft(
      {
        type: "FRAMEWORK",
        title: `${tag} Off-topic`,
        body: {
          name: "Celebrity gossip",
          steps: [
            { label: "A", text: "Not useful." },
            { label: "B", text: "Still not useful." },
          ],
        },
        worlds: ["BUSINESS"],
        ai: { model: "claude-sonnet-5-5", promptVersion: "framework@1" },
      },
      db,
    );
    createdCardIds.push(id);
    await expect(transitionCard(editor, id, { action: "REJECT" }, db)).rejects.toThrow(
      "Add a note",
    );
    const rejected = await transitionCard(
      editor,
      id,
      { action: "REJECT", note: "Gossip, not business." },
      db,
    );
    expect(rejected).toMatchObject({ status: "ARCHIVED", reviewNote: "Gossip, not business." });
  });
});
