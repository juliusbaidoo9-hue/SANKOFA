import type { UserProfile as UserProfileRow } from "@prisma/client";
import type { Me, UpdateProfileRequest, UserProfile } from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import type { DbClient } from "@/infrastructure/database/types";
import { getGamificationSummary, type LearnerContext } from "@/modules/gamification";
import { assertAuthenticated, type AuthActor } from "@/shared/authorization/rbac";
import { NotFoundError, ValidationError } from "@/shared/errors/app-error";
import { findUserWithProfile, upsertProfile } from "./users.repository";

export const DEFAULT_TIME_ZONE = "Africa/Accra";

function toDailyGoal(value: number | null | undefined): UserProfile["dailyGoalMinutes"] {
  return value === 5 || value === 10 || value === 15 ? value : null;
}

export function toUserProfile(row: UserProfileRow | null): UserProfile {
  return {
    firstName: row?.firstName ?? null,
    avatarUrl: row?.avatarUrl ?? null,
    country: row?.country ?? null,
    city: row?.city ?? null,
    worlds: row?.worlds ?? ["BUSINESS"],
    industry: row?.industry ?? null,
    businessStage: row?.businessStage ?? null,
    teamSize: row?.teamSize ?? null,
    dailyGoalMinutes: toDailyGoal(row?.dailyGoalMinutes),
    reminderTime: row?.reminderTime ?? null,
    timeZone: row?.timeZone ?? DEFAULT_TIME_ZONE,
    onboardingCompleted: Boolean(row?.onboardingCompletedAt),
    settings: {
      dailyReminderEnabled: row?.dailyReminderEnabled ?? true,
      streakReminderEnabled: row?.streakReminderEnabled ?? true,
      dataSaver: row?.dataSaver ?? false,
      darkMode: row?.darkMode ?? false,
      analyticsConsent: row?.analyticsConsent ?? false,
    },
  };
}

/** Loads the learner context (time zone, goal) every progress use case needs. */
export async function getLearnerContext(db: DbClient, userId: string) {
  const user = await findUserWithProfile(db, userId);
  if (!user) throw new NotFoundError("User not found.");
  const profile = toUserProfile(user.profile);
  const learner: LearnerContext = {
    userId,
    timeZone: profile.timeZone,
    dailyGoalMinutes: profile.dailyGoalMinutes,
  };
  return { user, profile, learner };
}

export async function getMe(actor: AuthActor | null, db: DbClient = prisma): Promise<Me> {
  const { userId } = assertAuthenticated(actor);
  const { user, profile, learner } = await getLearnerContext(db, userId);
  return {
    id: user.id,
    role: user.role,
    profile,
    gamification: await getGamificationSummary(db, learner),
  };
}

/** Required before onboarding can be marked complete (steps 4–7 of the flow). */
const ONBOARDING_REQUIRED: (keyof UserProfile)[] = ["firstName", "worlds", "dailyGoalMinutes"];

export async function updateMyProfile(
  actor: AuthActor | null,
  input: UpdateProfileRequest,
  db: DbClient = prisma,
): Promise<Me> {
  const { userId } = assertAuthenticated(actor);
  const { user } = await getLearnerContext(db, userId);

  const { completeOnboarding, worlds, ...fields } = input;
  const merged = toUserProfile({
    ...(user.profile as UserProfileRow),
    ...fields,
    ...(worlds ? { worlds } : {}),
  });

  if (completeOnboarding) {
    const missing = ONBOARDING_REQUIRED.filter((key) => merged[key] === null);
    if (missing.length > 0) {
      throw new ValidationError("Finish your profile before completing onboarding.", { missing });
    }
  }

  await upsertProfile(db, userId, {
    ...fields,
    ...(worlds ? { worlds: [...new Set(worlds)] } : {}),
    ...(completeOnboarding && !user.profile?.onboardingCompletedAt
      ? { onboardingCompletedAt: new Date() }
      : {}),
    // Record when consent was given (or clear it when withdrawn).
    ...(fields.analyticsConsent !== undefined
      ? { analyticsConsentAt: fields.analyticsConsent ? new Date() : null }
      : {}),
  });

  return getMe(actor, db);
}
