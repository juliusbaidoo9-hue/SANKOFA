import type { Prisma, UserRole } from "@prisma/client";
import type { DbClient } from "@/infrastructure/database/types";

export const STAFF_ROLES: UserRole[] = ["EDITOR", "MODERATOR", "ADMIN"];

const userSelect = {
  id: true,
  role: true,
  isActive: true,
  createdAt: true,
  profile: { select: { firstName: true } },
  authIdentities: {
    select: { email: true, phoneNumber: true },
    take: 1,
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.UserSelect;

export type AdminUserRow = Prisma.UserGetPayload<{ select: typeof userSelect }>;

export async function listUsers(
  db: DbClient,
  f: { q?: string; role?: UserRole | "STAFF"; skip: number; take: number },
) {
  const where: Prisma.UserWhereInput = { deletedAt: null };
  if (f.role === "STAFF") where.role = { in: STAFF_ROLES };
  else if (f.role) where.role = f.role;
  if (f.q) {
    where.OR = [
      { authIdentities: { some: { email: { contains: f.q, mode: "insensitive" } } } },
      { authIdentities: { some: { phoneNumber: { contains: f.q } } } },
      { profile: { firstName: { contains: f.q, mode: "insensitive" } } },
    ];
  }
  const [items, total] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: f.skip,
      take: f.take,
      select: userSelect,
    }),
    db.user.count({ where }),
  ]);
  return { items, total };
}

export function findUserForAdmin(db: DbClient, id: string) {
  return db.user.findFirst({ where: { id, deletedAt: null }, select: userSelect });
}

export function countActiveAdmins(db: DbClient) {
  return db.user.count({ where: { role: "ADMIN", isActive: true, deletedAt: null } });
}

export function setRole(db: DbClient, id: string, role: UserRole) {
  return db.user.update({ where: { id }, data: { role }, select: userSelect });
}
