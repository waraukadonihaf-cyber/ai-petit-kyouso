-- AlterTable
ALTER TABLE "Belief" ADD COLUMN     "categoryId" TEXT,
ADD COLUMN     "exampleAsk" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "exampleModel" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "exampleReply" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Salon" ADD COLUMN     "emoji" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "replyLength" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "tone" TEXT NOT NULL DEFAULT '',
ALTER COLUMN "howToCall" SET DEFAULT '';

-- CreateTable
CREATE TABLE "ReplyScene" (
    "id" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "choice" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReplyScene_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ReplyScene_salonId_key_key" ON "ReplyScene"("salonId", "key");

-- AddForeignKey
ALTER TABLE "Belief" ADD CONSTRAINT "Belief_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "IdeaCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReplyScene" ADD CONSTRAINT "ReplyScene_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

