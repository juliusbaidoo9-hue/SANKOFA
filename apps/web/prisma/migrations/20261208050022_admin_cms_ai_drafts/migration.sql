-- CreateEnum
CREATE TYPE "ContentOrigin" AS ENUM ('HUMAN', 'AI');

-- CreateEnum
CREATE TYPE "ContentLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "ClaimKind" AS ENUM ('STATISTIC', 'LIVING_PERSON', 'OTHER');

-- CreateEnum
CREATE TYPE "ClaimStatus" AS ENUM ('UNCHECKED', 'VERIFIED', 'DISPUTED');

-- AlterTable
ALTER TABLE "content_cards" ADD COLUMN     "ai_model" TEXT,
ADD COLUMN     "ai_prompt_version" TEXT,
ADD COLUMN     "framework_tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "level" "ContentLevel",
ADD COLUMN     "origin" "ContentOrigin" NOT NULL DEFAULT 'HUMAN',
ADD COLUMN     "review_note" TEXT;

-- CreateTable
CREATE TABLE "content_claims" (
    "id" UUID NOT NULL,
    "card_id" UUID NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "text" TEXT NOT NULL,
    "kind" "ClaimKind" NOT NULL,
    "sources" TEXT[],
    "status" "ClaimStatus" NOT NULL DEFAULT 'UNCHECKED',
    "note" TEXT,
    "checked_by_id" UUID,
    "checked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_id" UUID,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "from_status" TEXT,
    "to_status" TEXT,
    "note" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "content_claims_card_id_position_idx" ON "content_claims"("card_id", "position");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_created_at_idx" ON "audit_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_idx" ON "audit_logs"("actor_id");

-- CreateIndex
CREATE INDEX "content_cards_origin_status_updated_at_idx" ON "content_cards"("origin", "status", "updated_at" DESC);

-- AddForeignKey
ALTER TABLE "content_claims" ADD CONSTRAINT "content_claims_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "content_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_claims" ADD CONSTRAINT "content_claims_checked_by_id_fkey" FOREIGN KEY ("checked_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
