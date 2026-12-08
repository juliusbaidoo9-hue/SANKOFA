import { z } from "zod";
import { createApiSuccessSchema } from "../common/api-response";
import { UserRoleSchema } from "../common/roles";

/* ---------- Media library ---------- */

/** Uploaded originals are checked by content, not by name. Stored as WebP. */
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_UPLOAD_BYTES = 8 * 1024 * 1024;
/** Stored images are resized to fit this width (low-data rule). */
export const STORED_IMAGE_MAX_WIDTH = 1280;

/**
 * Sent with every upload (as form fields). Editorial rule 6: real, licensed or
 * public-domain photography only, never AI-generated images.
 */
export const MediaUploadFieldsSchema = z
  .object({
    credit: z.string().trim().min(2).max(160),
    alt: z.string().trim().min(3).max(200),
    confirmLicensed: z.literal("true", {
      errorMap: () => ({
        message: "Confirm the photo is licensed or public domain and not AI-generated.",
      }),
    }),
  })
  .strict();
export type MediaUploadFields = z.infer<typeof MediaUploadFieldsSchema>;

export const MediaAssetSchema = z.object({
  id: z.string().uuid(),
  url: z.string(),
  width: z.number().int(),
  height: z.number().int(),
  bytes: z.number().int(),
  credit: z.string(),
  alt: z.string(),
  uploadedBy: z.string().nullable(),
  createdAt: z.string().datetime(),
  /** Cards using this image. */
  usedBy: z.number().int(),
});
export type MediaAsset = z.infer<typeof MediaAssetSchema>;
export const MediaAssetResponseSchema = createApiSuccessSchema(MediaAssetSchema);

export const MediaListQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
  })
  .strict();
export const MediaListResponseSchema = createApiSuccessSchema(
  z.object({
    items: z.array(MediaAssetSchema),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
  }),
);

/* ---------- Users and roles ---------- */

/** Roles an admin can give in Phase 1. Verified Expert and Sponsor come later. */
export const ASSIGNABLE_ROLES = ["LEARNER", "EDITOR", "MODERATOR", "ADMIN"] as const;
export const AssignableRoleSchema = z.enum(ASSIGNABLE_ROLES);

export const AdminUserListQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional(),
    /** "STAFF" = editors, moderators and admins. */
    role: z.union([UserRoleSchema, z.literal("STAFF")]).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
  })
  .strict();
export type AdminUserListQuery = z.input<typeof AdminUserListQuerySchema>;

export const AdminUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().nullable(),
  phoneNumber: z.string().nullable(),
  firstName: z.string().nullable(),
  role: UserRoleSchema,
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
});
export type AdminUser = z.infer<typeof AdminUserSchema>;
export const AdminUserListResponseSchema = createApiSuccessSchema(
  z.object({
    items: z.array(AdminUserSchema),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
  }),
);

export const ChangeRoleRequestSchema = z
  .object({ role: AssignableRoleSchema, note: z.string().trim().max(300).optional() })
  .strict();
export type ChangeRoleRequest = z.infer<typeof ChangeRoleRequestSchema>;
export const AdminUserResponseSchema = createApiSuccessSchema(AdminUserSchema);
