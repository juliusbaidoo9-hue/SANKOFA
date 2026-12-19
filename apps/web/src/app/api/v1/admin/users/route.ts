import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/modules/authentication/auth.service";
import { extractBearerToken } from "@/modules/authentication/bearer-token";
import { createDashboardTeamUser, listAdminUsers } from "@/modules/users/users.service";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";
import { parseSchema } from "@/shared/validation/parse-schema";

const createDashboardUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  city: z.string().trim().min(2).max(80).default("Accra"),
  role: z.enum([UserRole.ADMIN, UserRole.EDITOR, UserRole.MODERATOR]),
});

export async function GET(request: Request) {
  try {
    const token = extractBearerToken(request.headers.get("authorization"));
    await verifyAdminSession(token);
    const users = await listAdminUsers();
    return NextResponse.json({ data: users }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = extractBearerToken(request.headers.get("authorization"));
    const admin = await verifyAdminSession(token);
    const body: unknown = await request.json();
    const input = parseSchema(createDashboardUserSchema, body);
    const created = await createDashboardTeamUser({ id: admin.id, role: admin.role }, input);
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
