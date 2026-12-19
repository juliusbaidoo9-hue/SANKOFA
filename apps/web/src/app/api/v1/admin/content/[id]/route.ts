import { ContentStatus, ContentType } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/modules/authentication/auth.service";
import { extractBearerToken } from "@/modules/authentication/bearer-token";
import { updateAdminContent } from "@/modules/content/content.service";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";
import { parseSchema } from "@/shared/validation/parse-schema";

const patchContentSchema = z
  .object({
    status: z.nativeEnum(ContentStatus).optional(),
    title: z.string().trim().min(3).max(300).optional(),
    body: z.string().trim().max(4000).nullable().optional(),
    type: z.nativeEnum(ContentType).optional(),
    channel: z.enum(["Business", "Finance", "For You"]).optional(),
    hashtags: z.array(z.string().trim().min(1)).optional(),
    videoUrl: z.string().trim().max(500).nullable().optional(),
    videoFileName: z.string().trim().max(255).nullable().optional(),
    scheduledFor: z.string().trim().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update.",
  });

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const token = extractBearerToken(request.headers.get("authorization"));
    const admin = await verifyAdminSession(token);
    const { id } = await context.params;
    const body: unknown = await request.json();
    const input = parseSchema(patchContentSchema, body);
    const updated = await updateAdminContent(admin.id, id, input);
    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
