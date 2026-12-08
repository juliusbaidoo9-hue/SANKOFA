import { z } from "zod";

/**
 * Sankofa content worlds derived from Sections 4 & 12 of the specification.
 * Phase 1 (MVP) focuses on BUSINESS and INVESTMENT_BANKING.
 * Remaining worlds are planned for Phase 3 (Scale).
 */
export const WorldSchema = z.enum([
  "BUSINESS",
  "INVESTMENT_BANKING",
  "MEDICINE",
  "ENGINEERING",
  "LAW",
  "AGRICULTURE",
]);

export type World = z.infer<typeof WorldSchema>;

export const MVP_WORLDS: readonly World[] = [
  "BUSINESS",
  "INVESTMENT_BANKING",
] as const;
