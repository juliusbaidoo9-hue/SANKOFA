import type { Prisma } from "@prisma/client";
import type { DbClient } from "@/infrastructure/database/types";

export function findUserWithProfile(db: DbClient, userId: string) {
  return db.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, profile: true },
  });
}

export function upsertProfile(
  db: DbClient,
  userId: string,
  data: Omit<Prisma.UserProfileUncheckedCreateInput, "userId">,
) {
  return db.userProfile.upsert({
    where: { userId },
    create: { ...data, userId },
    update: data,
  });
}
