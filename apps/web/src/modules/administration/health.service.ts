import type { HealthStatus } from "@sankofa/contracts";
import { checkDatabaseConnection } from "@/infrastructure/database/prisma";

export interface HealthCheckDeps {
  checkDatabase: () => Promise<"connected" | "unconfigured" | "unreachable">;
  now?: () => Date;
}

const defaultDeps: HealthCheckDeps = {
  checkDatabase: checkDatabaseConnection,
  now: () => new Date(),
};

/**
 * Application service for system health checks.
 * Framework-agnostic: contains no Next.js imports so it can be extracted cleanly.
 */
export async function getSystemHealth(
  deps: HealthCheckDeps = defaultDeps,
): Promise<HealthStatus> {
  const database = await deps.checkDatabase();
  const status: HealthStatus["status"] = database === "unreachable" ? "degraded" : "ok";

  return {
    status,
    service: "sankofa-api",
    version: "v1",
    timestamp: (deps.now ? deps.now() : new Date()).toISOString(),
    checks: {
      database,
    },
  };
}
