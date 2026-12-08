import { z } from "zod";
import { createApiSuccessSchema } from "../common/api-response";
import { WorldSchema } from "../common/worlds";
import { CardTypeSchema, ContentStatusSchema } from "../content/card.contract";
import { ContentOriginSchema } from "./admin-content.contract";

/**
 * CMS schedule calendar: what goes live on which day, plus approved cards that
 * still need a date. Days are calendar days in Ghana time (GMT, no daylight saving).
 */
export const SCHEDULE_MAX_DAYS = 31;

export const AdminScheduleQuerySchema = z
  .object({
    /** First day shown, YYYY-MM-DD. Defaults to today. */
    from: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.")
      .refine((d) => {
        const t = new Date(`${d}T00:00:00Z`);
        return !Number.isNaN(t.getTime()) && t.toISOString().startsWith(d);
      }, "Not a real date.")
      .optional(),
    days: z.coerce.number().int().min(1).max(SCHEDULE_MAX_DAYS).default(7),
  })
  .strict();
export type AdminScheduleQuery = z.input<typeof AdminScheduleQuerySchema>;

export const ScheduleEntrySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  type: CardTypeSchema,
  status: ContentStatusSchema,
  origin: ContentOriginSchema,
  worlds: z.array(WorldSchema),
  /** When it goes (or went) live. Null only for approved cards waiting for a date. */
  publishedAt: z.string().datetime().nullable(),
  isLive: z.boolean(),
});
export type ScheduleEntry = z.infer<typeof ScheduleEntrySchema>;

export const ScheduleDaySchema = z.object({
  date: z.string(),
  items: z.array(ScheduleEntrySchema),
  /** No Daily Pulse planned for this day. */
  missingDailyPulse: z.boolean(),
});
export type ScheduleDay = z.infer<typeof ScheduleDaySchema>;

export const AdminScheduleSchema = z.object({
  from: z.string(),
  to: z.string(),
  today: z.string(),
  days: z.array(ScheduleDaySchema),
  /** Approved cards with no publish date yet, oldest first. */
  unscheduled: z.array(ScheduleEntrySchema),
});
export type AdminSchedule = z.infer<typeof AdminScheduleSchema>;
export const AdminScheduleResponseSchema = createApiSuccessSchema(AdminScheduleSchema);
