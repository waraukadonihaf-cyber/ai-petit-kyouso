-- 日時が変わったことを、まだ確かめていない相談者に知らせるため
ALTER TABLE "EventEntry" ADD COLUMN "movedFrom" TIMESTAMP(3);
