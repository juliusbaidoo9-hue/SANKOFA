import "server-only";
import { UserRole } from "@prisma/client";
import { verifyFirebaseIdToken } from "@/infrastructure/firebase/admin";
import { ForbiddenError } from "@/shared/errors/app-error";
import {
  findOrCreateUserByFirebaseIdentity,
  type ResolvedUserRecord,
} from "./auth.repository";

const ADMIN_CONSOLE_ROLES = new Set<UserRole>([
  UserRole.ADMIN,
  UserRole.EDITOR,
  UserRole.MODERATOR,
]);

export async function verifyAndResolveSession(idToken: string): Promise<ResolvedUserRecord> {
  const identity = await verifyFirebaseIdToken(idToken);
  const user = await findOrCreateUserByFirebaseIdentity(identity);

  if (!user.isActive) {
    throw new ForbiddenError("Your account has been suspended.");
  }

  return user;
}

export async function verifyAdminSession(idToken: string): Promise<ResolvedUserRecord> {
  const user = await verifyAndResolveSession(idToken);

  if (!ADMIN_CONSOLE_ROLES.has(user.role)) {
    throw new ForbiddenError("Admin, Editor, or Moderator role is required to access Sankofa CMS.");
  }

  return user;
}
