-- AlterTable
ALTER TABLE "Idea" ADD COLUMN     "order" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "thumbFileId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "thumbStyle" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "thumbWords" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "ideaId" TEXT;

-- CreateIndex
CREATE INDEX "Message_ideaId_idx" ON "Message"("ideaId");

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_ideaId_fkey" FOREIGN KEY ("ideaId") REFERENCES "Idea"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- いま見せているものに、読む順番を付ける（「いちばん上」にしていたものが先、あとは載せた順）
UPDATE "Idea" SET "order" = r.n
FROM (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "salonId" ORDER BY "pinnedAt" DESC NULLS LAST, "publishedAt", "id") AS n
  FROM "Idea" WHERE "publishedAt" IS NOT NULL
) r
WHERE "Idea"."id" = r."id";
