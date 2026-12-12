-- AlterTable
ALTER TABLE "content_cards" ADD COLUMN "external_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "content_cards_external_id_key" ON "content_cards"("external_id");
