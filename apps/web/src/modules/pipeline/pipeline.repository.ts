import type { Prisma } from "@prisma/client";
import type { DbClient } from "@/infrastructure/database/types";

/** Source URLs that already have a card (any status), so a story is drafted once. */
export async function findDraftedSourceUrls(db: DbClient, urls: string[]): Promise<string[]> {
  if (urls.length === 0) return [];
  const rows = await db.contentCard.findMany({
    where: { sourceUrl: { in: urls } },
    select: { sourceUrl: true },
  });
  return rows.map((r) => r.sourceUrl).filter((u): u is string => !!u);
}

export function recordPipelineRun(db: DbClient, runId: string, metadata: Prisma.InputJsonValue) {
  return db.auditLog.create({
    data: { action: "pipeline.run", entityType: "pipeline_run", entityId: runId, metadata },
  });
}
