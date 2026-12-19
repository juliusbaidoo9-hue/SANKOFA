import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAndResolveSession } from "@/modules/authentication/auth.service";
import { extractBearerToken } from "@/modules/authentication/bearer-token";
import { createItemComment, listItemComments } from "@/modules/content/content.service";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";
import { parseSchema } from "@/shared/validation/parse-schema";

const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(1000),
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const comments = await listItemComments(id);
    return NextResponse.json({ data: comments }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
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
    const input = parseSchema(createCommentSchema, body);
    const comment = await createItemComment(user.id, id, input.body);
    return NextResponse.json({ data: comment }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
