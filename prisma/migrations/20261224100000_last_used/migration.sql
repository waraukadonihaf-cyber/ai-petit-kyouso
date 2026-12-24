-- AlterTable
ALTER TABLE "User" ADD COLUMN "lastUsedAt" TIMESTAMP(3);

-- これまでの分は、残っている記録（相談・ワークの回答・先生の確認）のいちばん新しい日時を入れる
UPDATE "User" u SET "lastUsedAt" = t.at
FROM (
  SELECT id, MAX(at) AS at FROM (
    SELECT "clientId" AS id, "createdAt" AS at FROM "Message" WHERE "sender" = 'CLIENT'
    UNION ALL SELECT "clientId", "createdAt" FROM "WorkEntry"
    UNION ALL SELECT "actorId", "createdAt" FROM "ApprovalLog"
  ) x GROUP BY id
) t
WHERE u.id = t.id;
