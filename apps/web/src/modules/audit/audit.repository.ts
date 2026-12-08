import type { Prisma } from "@prisma/client";
import type { DbClient } from "@/infrastructure/database/types";

export interface AuditRecord {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  note?: string | null;
  metadata?: Prisma.InputJsonValue;
}

/** Appends one audit entry. Call inside the same transaction as the change it records. */
export function recordAudit(db: DbClient, entry: AuditRecord) {
  return db.auditLog.create({
    data: {
      actorId: entry.actorId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      fromStatus: entry.fromStatus ?? null,
      toStatus: entry.toStatus ?? null,
      note: entry.note ?? null,
      metadata: entry.metadata,
    },
  });
}

/** Newest first, with the actor's email for display. */
export function findAuditEntries(db: DbClient, entityType: string, entityId: string, take = 100) {
  return db.auditLog.findMany({
    where: { entityType, entityId },
    orderBy: { createdAt: "desc" },
    take,
    include: {
      actor: { select: { authIdentities: { select: { email: true }, take: 1 } } },
    },
  });
}
