import type { Prisma } from "@prisma/client";
import type { DbClient } from "@/infrastructure/database/types";

const withUsage = {
  uploadedBy: { select: { authIdentities: { select: { email: true }, take: 1 } } },
  _count: { select: { cards: true } },
} satisfies Prisma.MediaAssetInclude;

export type MediaRow = Prisma.MediaAssetGetPayload<{ include: typeof withUsage }>;

export function createMediaRow(db: DbClient, data: Prisma.MediaAssetUncheckedCreateInput) {
  return db.mediaAsset.create({ data, include: withUsage });
}

export function findMedia(db: DbClient, id: string) {
  return db.mediaAsset.findUnique({ where: { id }, include: withUsage });
}

export async function listMediaRows(db: DbClient, f: { q?: string; skip: number; take: number }) {
  const where: Prisma.MediaAssetWhereInput = f.q
    ? {
        OR: [
          { alt: { contains: f.q, mode: "insensitive" } },
          { credit: { contains: f.q, mode: "insensitive" } },
        ],
      }
    : {};
  const [items, total] = await Promise.all([
    db.mediaAsset.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: f.skip,
      take: f.take,
      include: withUsage,
    }),
    db.mediaAsset.count({ where }),
  ]);
  return { items, total };
}

export function deleteMediaRow(db: DbClient, id: string) {
  return db.mediaAsset.delete({ where: { id } });
}
