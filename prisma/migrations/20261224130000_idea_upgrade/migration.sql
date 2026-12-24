-- AlterTable
ALTER TABLE "Belief" ADD COLUMN     "topic" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Idea" ADD COLUMN     "categoryId" TEXT,
ADD COLUMN     "fileIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "pending" JSONB,
ADD COLUMN     "pinnedAt" TIMESTAMP(3),
ADD COLUMN     "topic" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "IdeaCategory" (
    "id" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "IdeaCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IdeaFile" (
    "id" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "ideaId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "pages" INTEGER NOT NULL DEFAULT 0,
    "data" BYTEA NOT NULL,
    "cover" BYTEA,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IdeaFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IdeaView" (
    "ideaId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "lastAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "talkedAt" TIMESTAMP(3),

    CONSTRAINT "IdeaView_pkey" PRIMARY KEY ("ideaId","clientId")
);

-- CreateIndex
CREATE UNIQUE INDEX "IdeaCategory_salonId_name_key" ON "IdeaCategory"("salonId", "name");

-- CreateIndex
CREATE INDEX "IdeaFile_ideaId_idx" ON "IdeaFile"("ideaId");

-- AddForeignKey
ALTER TABLE "Idea" ADD CONSTRAINT "Idea_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "IdeaCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IdeaCategory" ADD CONSTRAINT "IdeaCategory_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IdeaFile" ADD CONSTRAINT "IdeaFile_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IdeaFile" ADD CONSTRAINT "IdeaFile_ideaId_fkey" FOREIGN KEY ("ideaId") REFERENCES "Idea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IdeaView" ADD CONSTRAINT "IdeaView_ideaId_fkey" FOREIGN KEY ("ideaId") REFERENCES "Idea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IdeaView" ADD CONSTRAINT "IdeaView_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- いまあるサロンに、はじめのカテゴリーを入れる（先生があとから名前を変えられる）
INSERT INTO "IdeaCategory" ("id", "salonId", "name", "order")
SELECT 'cat' || md5(s."id" || c."name"), s."id", c."name", c."n"
FROM "Salon" s
CROSS JOIN (VALUES ('夫婦', 0), ('家族・義実家', 1), ('仕事', 2), ('自分の気持ち', 3)) AS c("name", "n");

-- いまある投稿の「保存した日」は、載せた日か作った日にする
UPDATE "Idea" SET "updatedAt" = COALESCE("publishedAt", "createdAt");
