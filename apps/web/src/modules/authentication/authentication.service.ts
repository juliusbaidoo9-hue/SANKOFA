import { Prisma } from "@prisma/client";
import { prisma } from "@/infrastructure/database/prisma";
import type { DbClient } from "@/infrastructure/database/types";
import {
  verifyFirebaseIdToken,
  type VerifiedFirebaseIdentity,
} from "@/infrastructure/firebase/admin";
import type { AuthActor } from "@/shared/authorization/rbac";
import { ForbiddenError } from "@/shared/errors/app-error";
import { extractBearerToken } from "./bearer-token";
import { resolveDevIdentity } from "./dev-auth";

export interface AuthenticatedActor extends AuthActor {
  /** True when this request created the Sankofa user (first sign-in). */
  isNewUser: boolean;
}

async function findActor(db: DbClient, firebaseUid: string) {
  return db.authIdentity.findUnique({
    where: { firebaseUid },
    select: { user: { select: { id: true, role: true, isActive: true, deletedAt: true } } },
  });
}

/**
 * Finds the Sankofa user for a verified Firebase identity, creating
 * User + AuthIdentity + UserProfile + GamificationProfile on first sign-in.
 * The role always comes from PostgreSQL, never from the client.
 */
export async function resolveActorForIdentity(
  identity: VerifiedFirebaseIdentity,
  db: typeof prisma = prisma,
): Promise<AuthenticatedActor> {
  let isNewUser = false;
  let found = await findActor(db, identity.firebaseUid);

  if (!found) {
    try {
      await db.$transaction(async (tx) => {
        const user = await tx.user.create({ data: {} });
        await tx.authIdentity.create({
          data: {
            userId: user.id,
            firebaseUid: identity.firebaseUid,
            provider: identity.provider,
            email: identity.email,
            phoneNumber: identity.phoneNumber,
          },
        });
        await tx.userProfile.create({ data: { userId: user.id } });
        await tx.gamificationProfile.create({ data: { userId: user.id } });
      });
      isNewUser = true;
    } catch (error) {
      // Two first requests raced; the other one created the user.
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) {
        throw error;
      }
    }
    found = await findActor(db, identity.firebaseUid);
  }

  const user = found?.user;
  if (!user || !user.isActive || user.deletedAt) {
    throw new ForbiddenError("This account is not active.");
  }

  return { userId: user.id, firebaseUid: identity.firebaseUid, role: user.role, isNewUser };
}

/** Verifies the bearer token server-side and resolves the Sankofa actor. */
export async function authenticateRequest(
  authorizationHeader: string | null,
): Promise<AuthenticatedActor> {
  const token = extractBearerToken(authorizationHeader);
  const identity = resolveDevIdentity(token) ?? (await verifyFirebaseIdToken(token));
  return resolveActorForIdentity(identity);
}
