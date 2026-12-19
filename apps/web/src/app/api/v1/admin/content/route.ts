import { ContentStatus, ContentType } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/modules/authentication/auth.service";
import { extractBearerToken } from "@/modules/authentication/bearer-token";
import { createAdminContent, listAdminContent } from "@/modules/content/content.service";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";
import { parseSchema } from "@/shared/validation/parse-schema";

const createContentSchema = z.object({
  title: z.string().trim().min(3).max(300),
  body: z.string().trim().max(4000).optional(),
  type: z.nativeEnum(ContentType),
  channel: z.enum(["Business", "Finance", "For You"]),
  status: z.nativeEnum(ContentStatus),
  hashtags: z.array(z.string().trim().min(1)).optional(),
  videoUrl: z.string().trim().max(500).optional(),
  videoFileName: z.string().trim().max(255).optional(),
  scheduledFor: z.string().trim().optional(),
});

export async function GET(request: Request) {
  try {
    const token = extractBearerToken(request.headers.get("authorization"));
    await verifyAdminSession(token);
    const items = await listAdminContent();
    return NextResponse.json({ data: items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = extractBearerToken(request.headers.get("authorization"));
    const admin = await verifyAdminSession(token);
    const body: unknown = await request.json();
    const input = parseSchema(createContentSchema, body);
    const created = await createAdminContent(admin.id, input);
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
