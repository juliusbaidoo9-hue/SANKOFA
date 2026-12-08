import { NextResponse } from "next/server";
import type { HealthResponse } from "@sankofa/contracts";
import { getSystemHealth } from "@/modules/administration";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/health
 * Thin HTTP adapter delegating to the administration health service.
 */
export async function GET() {
  try {
    const health = await getSystemHealth();
    const statusCode = health.status === "ok" ? 200 : 503;

    const payload: HealthResponse = {
      data: health,
    };

    return NextResponse.json(payload, { status: statusCode });
  } catch (error) {
    return toErrorResponse(error);
  }
}
