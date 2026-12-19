import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/modules/authentication/auth.service";
import { extractBearerToken } from "@/modules/authentication/bearer-token";
import { updateAdminUser } from "@/modules/users/users.service";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";
import { parseSchema } from "@/shared/validation/parse-schema";

const patchUserSchema = z
  .object({
    role: z.nativeEnum(UserRole).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => data.role !== undefined || data.isActive !== undefined, {
    message: "Provide role or isActive to update.",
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
    const input = parseSchema(patchUserSchema, body);
    const updated = await updateAdminUser({ id: admin.id, role: admin.role }, id, input);
    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
