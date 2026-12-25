-- 分身の下書きから送った返事の印。先生が自分で書いた・話した返事には「AIの補助あり」を出さない
ALTER TABLE "Message" ADD COLUMN "aiAssisted" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Message" SET "aiAssisted" = true WHERE "sender" = 'AI';

-- これまでの返事は、承認の記録（同じ人・同じ文・同じ時刻）から印を付ける
UPDATE "Message" m SET "aiAssisted" = true
FROM "ApprovalLog" l JOIN "HoldItem" h ON h."id" = l."holdItemId"
WHERE m."sender" = 'SUPPORTER' AND m."clientId" = h."clientId" AND m."body" = l."sentText"
  AND l."choice" IN ('SEND_AS_IS', 'EDIT_SEND')
  AND m."createdAt" BETWEEN l."createdAt" - INTERVAL '30 seconds' AND l."createdAt" + INTERVAL '30 seconds';

-- 補助の画面で頼んだ下書きから送った返事。その表がまだ無い環境では何もしない
DO $$ BEGIN
  IF to_regclass('"ReplyDraft"') IS NOT NULL THEN
    UPDATE "Message" m SET "aiAssisted" = true FROM "ReplyDraft" d WHERE d."messageId" = m."id";
  END IF;
END $$;
