-- AlterTable
ALTER TABLE "user_profiles" ADD COLUMN     "analytics_consent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "analytics_consent_at" TIMESTAMP(3),
ADD COLUMN     "daily_reminder_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "dark_mode" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "data_saver" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "streak_reminder_enabled" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "deletion_requested_at" TIMESTAMP(3);
