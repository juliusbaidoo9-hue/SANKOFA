import type { UserRole } from "@sankofa/contracts";
import { ForbiddenError, ValidationError } from "@/shared/errors/app-error";

/**
 * Pure rules for changing someone's role in the CMS.
 * - Only admins change roles.
 * - Nobody changes their own role (no accidental self-lockout or self-promotion).
 * - The last active admin can't be demoted.
 */
export function assertRoleChangeAllowed(input: {
  actorUserId: string;
  targetUserId: string;
  currentRole: UserRole;
  nextRole: UserRole;
  activeAdminCount: number;
}): void {
  if (input.actorUserId === input.targetUserId) {
    throw new ForbiddenError("You can't change your own role. Ask another admin.");
  }
  if (input.currentRole === input.nextRole) {
    throw new ValidationError("They already have that role.");
  }
  if (input.currentRole === "ADMIN" && input.activeAdminCount <= 1) {
    throw new ValidationError("Sankofa needs at least one admin. Make someone else admin first.");
  }
}
