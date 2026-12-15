-- CreateTable
CREATE TABLE "ViewAsLog" (
    "id" TEXT NOT NULL,
    "opsId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "ViewAsLog_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ViewAsLog" ADD CONSTRAINT "ViewAsLog_opsId_fkey" FOREIGN KEY ("opsId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ViewAsLog" ADD CONSTRAINT "ViewAsLog_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
