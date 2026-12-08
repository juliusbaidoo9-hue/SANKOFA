import { z } from "zod";

/**
 * Sankofa user roles derived from Section 2 of the Product & Technical Specification.
 * Guest is unauthenticated (no persisted user record required).
 * SPONSOR is reserved for the later revenue phase.
 */
export const UserRoleSchema = z.enum([
  "LEARNER",
  "VERIFIED_EXPERT",
  "EDITOR",
  "MODERATOR",
  "ADMIN",
  "SPONSOR",
]);

export type UserRole = z.infer<typeof UserRoleSchema>;

export const INTERNAL_STAFF_ROLES: readonly UserRole[] = [
  "EDITOR",
  "MODERATOR",
  "ADMIN",
] as const;
