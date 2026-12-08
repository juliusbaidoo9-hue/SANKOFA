import type { UserRole } from "@sankofa/contracts";
import { ForbiddenError, UnauthorizedError } from "@/shared/errors/app-error";

export interface AuthActor {
  userId: string;
  firebaseUid: string;
  role: UserRole;
}

export function assertAuthenticated(actor: AuthActor | null | undefined): AuthActor {
  if (!actor) {
    throw new UnauthorizedError("Authentication is required.");
  }
  return actor;
}

export function assertHasRole(
  actor: AuthActor | null | undefined,
  allowedRoles: readonly UserRole[],
): AuthActor {
  const authenticated = assertAuthenticated(actor);
  if (!allowedRoles.includes(authenticated.role)) {
    throw new ForbiddenError("Insufficient role permissions.");
  }
  return authenticated;
}

export function assertSelfOrAdmin(
  actor: AuthActor | null | undefined,
  targetUserId: string,
): AuthActor {
  const authenticated = assertAuthenticated(actor);
  if (authenticated.userId !== targetUserId && authenticated.role !== "ADMIN") {
    throw new ForbiddenError("You can only access your own resources.");
  }
  return authenticated;
}
