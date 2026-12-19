import { NextResponse } from "next/server";
import { extractBearerToken } from "@/modules/authentication/bearer-token";
import { verifyAdminSession } from "@/modules/authentication/auth.service";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";

export async function GET(request: Request) {
  try {
    const token = extractBearerToken(request.headers.get("authorization"));
    const admin = await verifyAdminSession(token);
    return NextResponse.json({ data: admin }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
