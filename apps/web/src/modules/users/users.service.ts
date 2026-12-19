import "server-only";
import { UserRole } from "@prisma/client";
import { getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { prisma } from "@/infrastructure/database/prisma";
import { ConflictError, ForbiddenError, NotFoundError } from "@/shared/errors/app-error";

export interface AdminUserDto {
  id: string;
  name: string;
  email: string;
  city: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

const STAFF_ROLES = new Set<UserRole>([UserRole.ADMIN, UserRole.EDITOR, UserRole.MODERATOR]);

export async function listAdminUsers(): Promise<AdminUserDto[]> {
  const rows = await prisma.user.findMany({
    where: { deletedAt: null },
    include: {
      profile: true,
      authIdentities: { take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((u) => ({
    id: u.id,
    name: u.profile?.firstName ?? "Sankofa Member",
    email: u.authIdentities[0]?.email ?? u.authIdentities[0]?.phoneNumber ?? "—",
    city: u.profile?.city ?? "Accra",
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt.toISOString(),
  }));
}

export async function createDashboardTeamUser(
  actor: { id: string; role: UserRole },
  input: {
    name: string;
    email: string;
    password: string;
    city: string;
    role: UserRole;
  },
): Promise<AdminUserDto> {
  if (actor.role !== UserRole.ADMIN) {
    throw new ForbiddenError("Only Admins can create new Dashboard Team accounts.");
  }
  if (!STAFF_ROLES.has(input.role)) {
    throw new ForbiddenError("Dashboard Team users must have ADMIN, EDITOR, or MODERATOR role.");
  }

  const projectId = process.env.FIREBASE_PROJECT_ID ?? "sankofa-local";
  const app = getApps().length > 0 ? getApp() : initializeApp({ projectId });
  const auth = getAuth(app);

  let firebaseUid: string;
  try {
    const fbUser = await auth.createUser({
      email: input.email,
      password: input.password,
      displayName: input.name,
      emailVerified: true,
    });
    firebaseUid = fbUser.uid;
  } catch {
    throw new ConflictError("An account with this email already exists in Firebase Auth.");
  }

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        role: input.role,
        isActive: true,
        authIdentities: {
          create: {
            firebaseUid,
            provider: "password",
            email: input.email,
          },
        },
        profile: {
          create: {
            firstName: input.name,
            country: "Ghana",
            city: input.city || "Accra",
          },
        },
      },
      include: {
        profile: true,
        authIdentities: { take: 1 },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DASHBOARD_USER_CREATED",
        targetType: "User",
        targetId: user.id,
        metadata: { email: input.email, role: input.role },
      },
    });

    return user;
  });

  return {
    id: created.id,
    name: created.profile?.firstName ?? input.name,
    email: created.authIdentities[0]?.email ?? input.email,
    city: created.profile?.city ?? input.city,
    role: created.role,
    isActive: created.isActive,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function updateAdminUser(
  actor: { id: string; role: UserRole },
  targetUserId: string,
  input: { role?: UserRole; isActive?: boolean },
): Promise<AdminUserDto> {
  if (actor.role !== UserRole.ADMIN) {
    throw new ForbiddenError("Only Admins can update user roles or account status.");
  }

  const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!existing) {
    throw new NotFoundError("User not found.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: targetUserId },
      data: {
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      include: {
        profile: true,
        authIdentities: { take: 1 },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "USER_UPDATED",
        targetType: "User",
        targetId: user.id,
        metadata: input,
      },
    });

    return user;
  });

  return {
    id: updated.id,
    name: updated.profile?.firstName ?? "Sankofa Member",
    email: updated.authIdentities[0]?.email ?? updated.authIdentities[0]?.phoneNumber ?? "—",
    city: updated.profile?.city ?? "Accra",
    role: updated.role,
    isActive: updated.isActive,
    createdAt: updated.createdAt.toISOString(),
  };
}
