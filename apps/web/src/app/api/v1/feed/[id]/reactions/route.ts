import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAndResolveSession } from "@/modules/authentication/auth.service";
import { extractBearerToken } from "@/modules/authentication/bearer-token";
import { toggleContentReaction } from "@/modules/content/content.service";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";
import { parseSchema } from "@/shared/validation/parse-schema";

const reactionSchema = z.object({
  liked: z.boolean().optional(),
  saved: z.boolean().optional(),
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const token = extractBearerToken(request.headers.get("authorization"));
    const user = await verifyAndResolveSession(token);
    const { id } = await context.params;
    const body: unknown = await request.json();
    const input = parseSchema(reactionSchema, body);
    const result = await toggleContentReaction(user.id, id, input);
    return NextResponse.json({ data: result }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
