-- AlterTable
ALTER TABLE "Belief" ADD COLUMN     "sourceIdeaId" TEXT;

-- AddForeignKey
ALTER TABLE "Belief" ADD CONSTRAINT "Belief_sourceIdeaId_fkey" FOREIGN KEY ("sourceIdeaId") REFERENCES "Idea"("id") ON DELETE SET NULL ON UPDATE CASCADE;
