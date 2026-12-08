import {
  ADMIN_PAGE_SIZE,
  AdminUserListQuerySchema,
  ChangeRoleRequestSchema,
  type AdminUser,
} from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import { recordAudit } from "@/modules/audit";
import { assertHasRole, type AuthActor } from "@/shared/authorization/rbac";
import { NotFoundError } from "@/shared/errors/app-error";
import { parseSchema } from "@/shared/validation/parse-schema";
import { assertRoleChangeAllowed } from "./role-admin.domain";
import {
  countActiveAdmins,
  findUserForAdmin,
  listUsers,
  setRole,
  type AdminUserRow,
} from "./role-admin.repository";

type Db = typeof prisma;
const ADMIN_ONLY = ["ADMIN"] as const;

function toAdminUser(row: AdminUserRow): AdminUser {
  const identity = row.authIdentities[0];
  return {
    id: row.id,
    email: identity?.email ?? null,
    phoneNumber: identity?.phoneNumber ?? null,
    firstName: row.profile?.firstName ?? null,
    role: row.role,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Admin-only list of accounts. Searching by email, phone or name is a sensitive
 * identity lookup, so each search is written to the audit log.
 */
export async function listUsersForAdmin(
  actor: AuthActor | null,
  rawQuery: unknown,
  db: Db = prisma,
) {
  const a = assertHasRole(actor, ADMIN_ONLY);
  const query = parseSchema(AdminUserListQuerySchema, rawQuery);
  const q = query.q || undefined;
  const { items, total } = await listUsers(db, {
    q,
    role: query.role,
    skip: (query.page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });
  if (q) {
    await recordAudit(db, {
      actorId: a.userId,
      action: "user.search",
      entityType: "user",
      entityId: "*",
      note: q,
      metadata: { results: total },
    });
  }
  return { items: items.map(toAdminUser), total, page: query.page, pageSize: ADMIN_PAGE_SIZE };
}

export async function changeUserRole(
  actor: AuthActor | null,
  userId: string,
  rawInput: unknown,
  db: Db = prisma,
): Promise<AdminUser> {
  const a = assertHasRole(actor, ADMIN_ONLY);
  const input = parseSchema(ChangeRoleRequestSchema, rawInput);
  return db.$transaction(async (tx) => {
    const target = await findUserForAdmin(tx, userId);
    if (!target) throw new NotFoundError("User not found.");
    assertRoleChangeAllowed({
      actorUserId: a.userId,
      targetUserId: target.id,
      currentRole: target.role,
      nextRole: input.role,
      activeAdminCount: await countActiveAdmins(tx),
    });
    const updated = await setRole(tx, target.id, input.role);
    await recordAudit(tx, {
      actorId: a.userId,
      action: "user.role",
      entityType: "user",
      entityId: target.id,
      fromStatus: target.role,
      toStatus: input.role,
      note: input.note?.trim() || null,
    });
    return toAdminUser(updated);
  });
}
