import { ACCOUNT_DELETION_SLA_DAYS, type AccountDeletionResult } from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import { ownAvatarKey } from "./avatar.service";
import type { MediaStoragePort } from "@/infrastructure/storage/storage.port";
import { assertAuthenticated, type AuthActor } from "@/shared/authorization/rbac";

/** Days a request waits before purge, leaving room for support to stop a mistaken request. */
export const ACCOUNT_PURGE_GRACE_DAYS = 7;
const DAY_MS = 86_400_000;

export interface IdentityRevoker {
  /** Signs the learner out everywhere (Firebase refresh tokens). */
  revokeSessions: (firebaseUid: string) => Promise<void>;
  /** Deletes the Firebase Auth user. */
  deleteIdentity: (firebaseUid: string) => Promise<void>;
}

/**
 * Learner asks to delete their account. The account is deactivated at once
 * (every later request gets 403), sessions are revoked, and personal data is
 * purged by `purgeDeletedAccounts` within the 30-day SLA.
 */
export async function requestAccountDeletion(
  actor: AuthActor | null,
  revoker: IdentityRevoker,
  db: typeof prisma = prisma,
  now: Date = new Date(),
): Promise<AccountDeletionResult> {
  const { userId, firebaseUid } = assertAuthenticated(actor);
  const user = await db.user.update({
    where: { id: userId },
    data: { isActive: false, deletionRequestedAt: now },
    select: { deletionRequestedAt: true },
  });

  // External call stays outside any transaction. A failed revoke still leaves
  // the account deactivated in Sankofa, so it cannot be used.
  await revoker.revokeSessions(firebaseUid).catch(() => undefined);

  const requestedAt = user.deletionRequestedAt ?? now;
  return {
    requestedAt: requestedAt.toISOString(),
    deleteBy: new Date(requestedAt.getTime() + ACCOUNT_DELETION_SLA_DAYS * DAY_MS).toISOString(),
  };
}

/**
 * Daily job: hard-deletes Sankofa data (cascades to profile, progress, XP) and the
 * Firebase identity for requests older than the grace period. Returns counts.
 * The profile photo is removed from media storage too, when one is passed.
 * Content and audit data that are not personal stay untouched.
 */
export async function purgeDeletedAccounts(
  revoker: IdentityRevoker,
  db: typeof prisma = prisma,
  now: Date = new Date(),
  storage?: MediaStoragePort,
): Promise<{ purged: number; failed: number }> {
  const cutoff = new Date(now.getTime() - ACCOUNT_PURGE_GRACE_DAYS * DAY_MS);
  const due = await db.user.findMany({
    where: { deletionRequestedAt: { lte: cutoff } },
    select: {
      id: true,
      authIdentities: { select: { firebaseUid: true } },
      profile: { select: { avatarUrl: true } },
    },
    take: 500,
  });

  let purged = 0;
  let failed = 0;
  for (const user of due) {
    try {
      for (const identity of user.authIdentities) {
        await revoker.deleteIdentity(identity.firebaseUid);
      }
      await db.user.delete({ where: { id: user.id } });
      const avatarKey = ownAvatarKey(user.id, user.profile?.avatarUrl);
      if (storage && avatarKey) await storage.deleteObject(avatarKey).catch(() => undefined);
      purged += 1;
    } catch {
      failed += 1;
    }
  }
  return { purged, failed };
}
