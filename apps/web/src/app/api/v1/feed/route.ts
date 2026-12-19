import { ContentType, type Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAndResolveSession } from "@/modules/authentication/auth.service";
import { extractBearerToken } from "@/modules/authentication/bearer-token";
import { createCommunityPost, listPublicFeed } from "@/modules/content/content.service";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";
import { parseSchema } from "@/shared/validation/parse-schema";

const createFeedPostSchema = z.object({
  title: z.string().trim().min(3).max(500),
  body: z.string().trim().max(4000).optional(),
  type: z.nativeEnum(ContentType),
  channel: z.enum(["Business", "Finance", "For You"]).default("For You"),
  hashtags: z.array(z.string().trim().min(1)).optional(),
  canvasStyle: z.record(z.unknown()).optional(),
  quizOptions: z.array(z.record(z.unknown())).optional(),
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const channel = searchParams.get("channel") ?? undefined;
    const items = await listPublicFeed(channel);
    return NextResponse.json({ data: items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = extractBearerToken(request.headers.get("authorization"));
    const user = await verifyAndResolveSession(token);
    const body: unknown = await request.json();
    const input = parseSchema(createFeedPostSchema, body);
    const created = await createCommunityPost(user.id, {
      title: input.title,
      body: input.body,
      type: input.type,
      channel: input.channel,
      hashtags: input.hashtags,
      canvasStyle: input.canvasStyle as Prisma.InputJsonValue | undefined,
      quizOptions: input.quizOptions as Prisma.InputJsonValue | undefined,
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
