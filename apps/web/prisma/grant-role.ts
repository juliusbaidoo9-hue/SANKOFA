/**
 * Gives a signed-up account a CMS role. The person must have signed in once first.
 *
 *   pnpm --filter @sankofa/web admin:grant-role -- someone@example.com EDITOR
 *
 * Roles: LEARNER, EDITOR, MODERATOR, ADMIN. Writes an audit log entry.
 * Run it with the DATABASE_URL of the environment you mean to change.
 */
import { PrismaClient, type UserRole } from "@prisma/client";

const ROLES: UserRole[] = ["LEARNER", "EDITOR", "MODERATOR", "ADMIN"];
const prisma = new PrismaClient();

async function main() {
  const [emailArg, roleArg] = process.argv.slice(2).filter((a) => a !== "--");
  const email = emailArg?.trim().toLowerCase();
  const role = roleArg?.toUpperCase() as UserRole | undefined;
  if (!email || !role || !ROLES.includes(role)) {
    throw new Error(`Usage: admin:grant-role -- <email> <${ROLES.join("|")}>`);
  }
  const identity = await prisma.authIdentity.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { userId: true, user: { select: { role: true } } },
  });
  if (!identity) throw new Error(`No account with ${email}. Ask them to sign in once first.`);

  await prisma.$transaction([
    prisma.user.update({ where: { id: identity.userId }, data: { role } }),
    prisma.auditLog.create({
      data: {
        action: "user.role",
        entityType: "user",
        entityId: identity.userId,
        fromStatus: identity.user.role,
        toStatus: role,
        note: "Set with the admin:grant-role script",
      },
    }),
  ]);
  console.log(`${email} is now ${role} (was ${identity.user.role}).`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
