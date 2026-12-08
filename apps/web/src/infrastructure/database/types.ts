import type { Prisma, PrismaClient } from "@prisma/client";

/** Either the root client or an open transaction, so repositories compose into transactions. */
export type DbClient = PrismaClient | Prisma.TransactionClient;
