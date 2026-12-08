import "server-only";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

/**
 * Reusable server-only PrismaClient singleton.
 * Prevents exhausting Supabase PgBouncer/Supavisor connections during
 * Next.js development hot reloads.
 */
export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function checkDatabaseConnection(): Promise<
  "connected" | "unconfigured" | "unreachable"
> {
  if (!process.env.DATABASE_URL) {
    return "unconfigured";
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return "connected";
  } catch {
    return "unreachable";
  }
}
