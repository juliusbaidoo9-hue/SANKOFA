import "server-only";
import { UserRole, type Prisma } from "@prisma/client";
import { prisma } from "@/infrastructure/database/prisma";
import type { VerifiedFirebaseIdentity } from "@/infrastructure/firebase/admin";

export interface ResolvedUserRecord {
  id: string;
  role: UserRole;
  isActive: boolean;
  firebaseUid: string;
  email: string | null;
  phoneNumber: string | null;
  provider: string;
  firstName: string | null;
  city: string | null;
  avatarUrl: string | null;
}

export async function findOrCreateUserByFirebaseIdentity(
  identity: VerifiedFirebaseIdentity,
  db: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<ResolvedUserRecord> {
  const existing = await db.authIdentity.findUnique({
    where: { firebaseUid: identity.firebaseUid },
    include: {
      user: {
        include: {
          profile: true,
        },
      },
    },
  });

  if (existing) {
    return {
      id: existing.user.id,
      role: existing.user.role,
      isActive: existing.user.isActive,
      firebaseUid: existing.firebaseUid,
      email: existing.email ?? identity.email,
      phoneNumber: existing.phoneNumber ?? identity.phoneNumber,
      provider: existing.provider,
      firstName: existing.user.profile?.firstName ?? null,
      city: existing.user.profile?.city ?? null,
      avatarUrl: existing.user.profile?.avatarUrl ?? null,
    };
  }

  const created = await db.user.create({
    data: {
      role: UserRole.LEARNER,
      isActive: true,
      authIdentities: {
        create: {
          firebaseUid: identity.firebaseUid,
          provider: identity.provider,
          email: identity.email,
          phoneNumber: identity.phoneNumber,
        },
      },
      profile: {
        create: {
          firstName: identity.email ? identity.email.split("@")[0] : "Learner",
          country: "Ghana",
          dailyGoalMinutes: 10,
        },
      },
    },
    include: {
      authIdentities: true,
      profile: true,
    },
  });

  return {
    id: created.id,
    role: created.role,
    isActive: created.isActive,
    firebaseUid: identity.firebaseUid,
    email: identity.email,
    phoneNumber: identity.phoneNumber,
    provider: identity.provider,
    firstName: created.profile?.firstName ?? null,
    city: created.profile?.city ?? null,
    avatarUrl: created.profile?.avatarUrl ?? null,
  };
}
