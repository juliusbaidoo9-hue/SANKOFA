/**
 * Users module boundary.
 * Owns user profiles, onboarding preferences, selected worlds, business profile,
 * and account deletion workflows (Ghana Data Protection Act 30-day SLA).
 */
export { avatarFolder, ownAvatarKey, removeMyAvatar, uploadMyAvatar } from "./avatar.service";
export { getLearnerContext, getMe, toUserProfile, updateMyProfile } from "./users.service";
export {
  ACCOUNT_PURGE_GRACE_DAYS,
  purgeDeletedAccounts,
  requestAccountDeletion,
  type IdentityRevoker,
} from "./account-deletion.service";
export { changeUserRole, listUsersForAdmin } from "./role-admin.service";
export { assertRoleChangeAllowed } from "./role-admin.domain";
