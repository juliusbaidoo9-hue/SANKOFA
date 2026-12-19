import { NextResponse } from "next/server";
import { extractBearerToken } from "@/modules/authentication/bearer-token";
import { verifyAndResolveSession } from "@/modules/authentication/auth.service";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(request: Request) {
  try {
    const token = extractBearerToken(request.headers.get("authorization"));
    const user = await verifyAndResolveSession(token);
    return NextResponse.json({ data: user }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
