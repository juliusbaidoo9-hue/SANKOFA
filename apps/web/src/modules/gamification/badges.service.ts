import type { BadgeList } from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import type { DbClient } from "@/infrastructure/database/types";
import { assertAuthenticated, type AuthActor } from "@/shared/authorization/rbac";
import { evaluateBadges } from "./badges.domain";
import { countXpEventsByReason, ensureGamificationProfile } from "./gamification.repository";

/** GET /me/badges: every badge with progress; only the caller's own. */
export async function listMyBadges(
  actor: AuthActor | null,
  db: DbClient = prisma,
): Promise<BadgeList> {
  const { userId } = assertAuthenticated(actor);
  const [xpEventCounts, profile] = await Promise.all([
    countXpEventsByReason(db, userId),
    ensureGamificationProfile(db, userId),
  ]);
  return { badges: evaluateBadges({ xpEventCounts, longestStreak: profile.longestStreak }) };
}
