-- 運営と先生の、短いことばのやりとり
-- CreateTable
CREATE TABLE "OpsNote" (
    "id" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "fromOps" BOOLEAN NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),

    CONSTRAINT "OpsNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OpsNote_salonId_createdAt_idx" ON "OpsNote"("salonId", "createdAt");

-- AddForeignKey
ALTER TABLE "OpsNote" ADD CONSTRAINT "OpsNote_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;
