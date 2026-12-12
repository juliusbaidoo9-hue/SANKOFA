import { z } from "zod";
import { createApiSuccessSchema } from "../common/api-response";
import { UserRoleSchema } from "../common/roles";
import { MVP_WORLDS, WorldSchema } from "../common/worlds";
import { GamificationSummarySchema } from "../gamification/gamification.contract";

/** Onboarding step 6: industries offered to SME owners. */
export const IndustrySchema = z.enum([
  "FOOD_HOSPITALITY",
  "RETAIL",
  "SERVICES",
  "MANUFACTURING",
  "AGRICULTURE",
  "TECH",
  "OTHER",
]);
export type Industry = z.infer<typeof IndustrySchema>;

export const BusinessStageSchema = z.enum(["IDEA", "STARTING", "RUNNING", "GROWING"]);
export type BusinessStage = z.infer<typeof BusinessStageSchema>;

export const TeamSizeSchema = z.enum(["SOLO", "TWO_TO_FIVE", "SIX_TO_TWENTY", "TWENTY_PLUS"]);
export type TeamSize = z.infer<typeof TeamSizeSchema>;

/** Onboarding step 7: daily goal in minutes. */
export const DAILY_GOAL_OPTIONS = [5, 10, 15] as const;
export const DailyGoalMinutesSchema = z.union([z.literal(5), z.literal(10), z.literal(15)]);
export type DailyGoalMinutes = z.infer<typeof DailyGoalMinutesSchema>;

/** Local wall-clock time, 24h "HH:mm". */
export const ReminderTimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm (24h).");

const isValidTimeZone = (value: string): boolean => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

export const TimeZoneSchema = z
  .string()
  .min(1)
  .max(64)
  .refine(isValidTimeZone, "Unknown time zone.");

export const MvpWorldSchema = WorldSchema.refine((w) => MVP_WORLDS.includes(w), {
  message: "This world is not available yet.",
});

/** Me > Settings toggles. */
export const UserSettingsSchema = z.object({
  dailyReminderEnabled: z.boolean(),
  /** 8 PM nudge when today's goal isn't met yet. */
  streakReminderEnabled: z.boolean(),
  dataSaver: z.boolean(),
  darkMode: z.boolean(),
  analyticsConsent: z.boolean(),
});
export type UserSettings = z.infer<typeof UserSettingsSchema>;

export const UserProfileSchema = z.object({
  firstName: z.string().nullable(),
  /** Absolute (Supabase) or, in development, relative to the API origin. */
  avatarUrl: z.string().nullable(),
  country: z.string().nullable(),
  city: z.string().nullable(),
  worlds: z.array(WorldSchema),
  industry: IndustrySchema.nullable(),
  businessStage: BusinessStageSchema.nullable(),
  teamSize: TeamSizeSchema.nullable(),
  dailyGoalMinutes: DailyGoalMinutesSchema.nullable(),
  reminderTime: ReminderTimeSchema.nullable(),
  timeZone: z.string(),
  onboardingCompleted: z.boolean(),
  settings: UserSettingsSchema,
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const MeSchema = z.object({
  id: z.string().uuid(),
  role: UserRoleSchema,
  profile: UserProfileSchema,
  gamification: GamificationSummarySchema,
});
export type Me = z.infer<typeof MeSchema>;
export const MeResponseSchema = createApiSuccessSchema(MeSchema);
export type MeResponse = z.infer<typeof MeResponseSchema>;

/**
 * PATCH /me/profile — partial update used by each onboarding step and later by
 * Me > Preferences. Unknown fields are rejected.
 */
export const UpdateProfileRequestSchema = z
  .object({
    firstName: z.string().trim().min(1).max(60),
    country: z.string().trim().min(2).max(60),
    city: z.string().trim().min(1).max(80),
    worlds: z.array(MvpWorldSchema).min(1).max(MVP_WORLDS.length),
    industry: IndustrySchema,
    businessStage: BusinessStageSchema,
    teamSize: TeamSizeSchema,
    dailyGoalMinutes: DailyGoalMinutesSchema,
    reminderTime: ReminderTimeSchema,
    timeZone: TimeZoneSchema,
    completeOnboarding: z.literal(true),
    dailyReminderEnabled: z.boolean(),
    streakReminderEnabled: z.boolean(),
    dataSaver: z.boolean(),
    darkMode: z.boolean(),
    analyticsConsent: z.boolean(),
  })
  .partial()
  .strict();
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

/* ---------- Profile photo ---------- */

/**
 * POST /me/avatar takes multipart `file` (JPEG, PNG or WebP) up to this size and
 * stores a 512px square WebP. DELETE /me/avatar removes it. Both return `Me`.
 * The photo can only be set by upload, never by pointing at another URL.
 */
export const MAX_AVATAR_UPLOAD_BYTES = 5 * 1024 * 1024;

/* ---------- Account deletion (Ghana Data Protection Act, 30-day SLA) ---------- */

export const ACCOUNT_DELETION_SLA_DAYS = 30;

export const RequestAccountDeletionSchema = z
  .object({
    /** The learner must type DELETE to confirm. */
    confirm: z.literal("DELETE"),
  })
  .strict();
export type RequestAccountDeletion = z.infer<typeof RequestAccountDeletionSchema>;

export const AccountDeletionResultSchema = z.object({
  requestedAt: z.string().datetime(),
  /** Latest date by which personal data is deleted. */
  deleteBy: z.string().datetime(),
});
export type AccountDeletionResult = z.infer<typeof AccountDeletionResultSchema>;
export const AccountDeletionResponseSchema = createApiSuccessSchema(AccountDeletionResultSchema);
