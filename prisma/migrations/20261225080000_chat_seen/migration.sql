-- AlterTable
ALTER TABLE "User" ADD COLUMN "chatSeenAt" TIMESTAMP(3);

-- これまでに届いた返事は、見たものとして始める
UPDATE "User" SET "chatSeenAt" = CURRENT_TIMESTAMP WHERE "role" = 'CLIENT';
