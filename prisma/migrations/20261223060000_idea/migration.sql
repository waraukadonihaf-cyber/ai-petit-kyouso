-- CreateTable
CREATE TABLE "Idea" (
    "id" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "videoId" TEXT NOT NULL DEFAULT '',
    "point" TEXT NOT NULL DEFAULT '',
    "body" TEXT NOT NULL DEFAULT '',
    "publishedAt" TIMESTAMP(3),
    "beliefId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Idea_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Idea_salonId_publishedAt_idx" ON "Idea"("salonId", "publishedAt");

-- AddForeignKey
ALTER TABLE "Idea" ADD CONSTRAINT "Idea_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Idea" ADD CONSTRAINT "Idea_beliefId_fkey" FOREIGN KEY ("beliefId") REFERENCES "Belief"("id") ON DELETE SET NULL ON UPDATE CASCADE;

