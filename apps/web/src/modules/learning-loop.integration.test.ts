/**
 * End-to-end learning loop against a real PostgreSQL database.
 * Skipped unless TEST_DATABASE_URL points at a disposable, migrated + seeded database.
 * Never point this at staging or production.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { resolveActorForIdentity, type AuthenticatedActor } from "@/modules/authentication";
import { getFeedPage, getFirstWinCard, getGuestPreview } from "@/modules/feed";
import { completeCard, listSavedCards, updateCardInteraction } from "@/modules/progress";
import { submitQuizAnswer } from "@/modules/quizzes";
import { listMyBadges } from "@/modules/gamification";
import {
  getMe,
  purgeDeletedAccounts,
  requestAccountDeletion,
  updateMyProfile,
} from "@/modules/users";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("learning loop (integration)", () => {
  let db: PrismaClient;
  let actor: AuthenticatedActor;
  const uid = `test-${Date.now()}`;

  beforeAll(async () => {
    db = new PrismaClient({ datasources: { db: { url } } });
    actor = await resolveActorForIdentity(
      { firebaseUid: uid, email: null, phoneNumber: "+233200000000", provider: "phone" },
      db,
    );
  });

  afterAll(async () => {
    await db.user.deleteMany({ where: { id: actor.userId } });
    await db.$disconnect();
  });

  it("creates the learner once and reuses it", async () => {
    expect(actor.isNewUser).toBe(true);
    expect(actor.role).toBe("LEARNER");
    const again = await resolveActorForIdentity(
      { firebaseUid: uid, email: null, phoneNumber: null, provider: "phone" },
      db,
    );
    expect(again).toMatchObject({ userId: actor.userId, isNewUser: false });
  });

  it("blocks completing onboarding until the profile is filled in", async () => {
    await expect(updateMyProfile(actor, { completeOnboarding: true }, db)).rejects.toThrow(
      "Finish your profile",
    );
    const me = await updateMyProfile(
      actor,
      {
        firstName: "Kofi",
        country: "Ghana",
        city: "Kumasi",
        worlds: ["BUSINESS"],
        industry: "RETAIL",
        businessStage: "RUNNING",
        teamSize: "TWO_TO_FIVE",
        dailyGoalMinutes: 5,
        reminderTime: "19:00",
        timeZone: "Africa/Accra",
        completeOnboarding: true,
      },
      db,
    );
    expect(me.profile.onboardingCompleted).toBe(true);
    expect(me.gamification.totalXp).toBe(0);
  });

  it("serves a guest preview of 3 cards with no answers", async () => {
    const preview = await getGuestPreview(db);
    expect(preview.cards).toHaveLength(3);
    for (const c of preview.cards) {
      expect(c.viewer).toBeNull();
      for (const q of c.questions) expect(q.answered).toBeNull();
    }
  });

  it("pays +10 for a first-try correct answer once, and hides answers after a wrong try", async () => {
    const card = await getFirstWinCard(actor, db);
    const q = card.questions[0]!;
    const wrong = await submitQuizAnswer(actor, q.id, { selectedIndex: 0 }, db);
    expect(wrong).toMatchObject({ isCorrect: false, correctIndex: null, explanation: null });
    expect(wrong.reward.xpAwarded).toBe(0);

    const right = await submitQuizAnswer(actor, q.id, { selectedIndex: 1 }, db);
    expect(right.isCorrect).toBe(true);
    expect(right.attemptNumber).toBe(2);
    expect(right.reward.awards).toEqual([{ reason: "QUIZ_CORRECT", amount: 5 }]);
    expect(right.reward.summary.currentStreak).toBe(1);

    const repeat = await submitQuizAnswer(actor, q.id, { selectedIndex: 1 }, db);
    expect(repeat.reward.xpAwarded).toBe(0);
  });

  it("serves a personalised feed only in the learner's worlds", async () => {
    const page = await getFeedPage(actor, undefined, db);
    expect(page.cards.length).toBeGreaterThan(0);
    for (const c of page.cards) expect(c.worlds).toContain("BUSINESS");
    expect(
      page.cards.some(
        (c) => c.worlds.includes("INVESTMENT_BANKING") && !c.worlds.includes("BUSINESS"),
      ),
    ).toBe(false);
  });

  it("pays a skill bite once, hits the 5-minute goal, and drops it from the fresh feed", async () => {
    const page = await getFeedPage(actor, undefined, db);
    const bites = page.cards.filter((c) => c.type === "SKILL_BITE");
    expect(bites.length).toBeGreaterThanOrEqual(2);

    const first = await completeCard(actor, bites[0]!.id, {}, db);
    expect(first.reward.awards).toContainEqual({ reason: "SKILL_BITE_COMPLETED", amount: 10 });
    const twice = await completeCard(actor, bites[0]!.id, {}, db);
    expect(twice.alreadyCompleted).toBe(true);
    expect(twice.reward.xpAwarded).toBe(0);

    const dilemma = page.cards.find((c) => c.type === "DILEMMA")!;
    await expect(completeCard(actor, dilemma.id, {}, db)).rejects.toThrow("Pick one");
    const d = await completeCard(actor, dilemma.id, { choiceIndex: 1 }, db);
    expect(d.reward.awards).toContainEqual({ reason: "DILEMMA_ANSWERED", amount: 15 });

    let goalPaid = d.reward.awards.some((a) => a.reason === "DAILY_GOAL_MET");
    for (const c of bites.slice(1)) {
      const r = await completeCard(actor, c.id, {}, db);
      goalPaid ||= r.reward.awards.some((a) => a.reason === "DAILY_GOAL_MET");
    }
    const me = await getMe(actor, db);
    expect(me.gamification.today.secondsLearned).toBeGreaterThanOrEqual(300);
    expect(me.gamification.today.goalMet).toBe(true);
    expect(goalPaid).toBe(true);

    const ledger = await db.xpEvent.aggregate({
      where: { userId: actor.userId },
      _sum: { amount: true },
    });
    expect(me.gamification.totalXp).toBe(ledger._sum.amount);

    const after = await getFeedPage(actor, undefined, db);
    expect(
      after.cards.filter((c) => !after.caughtUp || !c.viewer?.completed).map((c) => c.id),
    ).not.toContain(bites[0]!.id);
  });

  it("derives badges from the ledger", async () => {
    const { badges } = await listMyBadges(actor, db);
    const byId = Object.fromEntries(badges.map((b) => [b.id, b]));
    expect(byId.FIRST_WIN?.earned).toBe(true);
    expect(byId.DECISION_MAKER).toMatchObject({ earned: false, current: 1, target: 5 });
    expect(byId.GOAL_GETTER).toMatchObject({ current: 1 });
    expect(byId.STREAK_30?.earned).toBe(false);
    await expect(listMyBadges(null, db)).rejects.toThrow("Authentication");
  });

  it("saves and lists cards", async () => {
    const page = await getFeedPage(actor, undefined, db);
    const target = page.cards[0]!;
    const saved = await updateCardInteraction(actor, target.id, { saved: true, liked: true }, db);
    expect(saved).toMatchObject({ saved: true, liked: true });
    const list = await listSavedCards(actor, db);
    expect(list.map((c) => c.id)).toContain(target.id);
  });

  it("rejects a junk cursor", async () => {
    await expect(getFeedPage(actor, "garbage", db)).rejects.toThrow("Invalid feed cursor");
  });

  it("saves settings and timestamps analytics consent", async () => {
    const me = await updateMyProfile(actor, { dataSaver: true, analyticsConsent: true }, db);
    expect(me.profile.settings).toMatchObject({ dataSaver: true, analyticsConsent: true });
    const row = await db.userProfile.findUnique({ where: { userId: actor.userId } });
    expect(row?.analyticsConsentAt).toBeInstanceOf(Date);
    await updateMyProfile(actor, { analyticsConsent: false }, db);
    const after = await db.userProfile.findUnique({ where: { userId: actor.userId } });
    expect(after?.analyticsConsentAt).toBeNull();
  });

  it("deactivates on request, then purges after the grace period", async () => {
    const revoked: string[] = [];
    const deleted: string[] = [];
    const revoker = {
      revokeSessions: async (uid: string) => void revoked.push(uid),
      deleteIdentity: async (uid: string) => void deleted.push(uid),
    };
    const now = new Date("2026-12-08T10:00:00Z");
    const result = await requestAccountDeletion(actor, revoker, db, now);
    expect(result.deleteBy).toBe("2027-01-07T10:00:00.000Z");
    expect(revoked).toEqual([uid]);

    await expect(
      resolveActorForIdentity(
        { firebaseUid: uid, email: null, phoneNumber: null, provider: "phone" },
        db,
      ),
    ).rejects.toThrow("not active");

    expect(await purgeDeletedAccounts(revoker, db, new Date("2026-12-10T10:00:00Z"))).toEqual({
      purged: 0,
      failed: 0,
    });
    const later = await purgeDeletedAccounts(revoker, db, new Date("2026-12-16T10:00:00Z"));
    expect(later.purged).toBeGreaterThanOrEqual(1);
    expect(deleted).toContain(uid);
    expect(await db.user.findUnique({ where: { id: actor.userId } })).toBeNull();
    expect(await db.xpEvent.count({ where: { userId: actor.userId } })).toBe(0);
  });
});
