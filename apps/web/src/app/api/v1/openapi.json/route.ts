import { NextResponse } from "next/server";
import { buildOpenApiSpec } from "@/infrastructure/openapi/spec";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/openapi.json
 * Serves the live OpenAPI 3.1 document consumed by Swagger UI (/docs) and API clients.
 */
export async function GET() {
  return NextResponse.json(buildOpenApiSpec("/api/v1"), {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
