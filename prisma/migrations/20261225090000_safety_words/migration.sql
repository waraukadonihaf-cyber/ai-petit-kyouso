-- 運営が保存した「要注意の言葉」に、足りない2つを一度だけ足す。
-- まだ保存していないときは行が無く、アプリの最初の一覧がそのまま使われる
UPDATE "SafetySetting" SET "keywords" = "keywords" || E'\n死ね'
WHERE "keywords" !~ E'(^|[\n,、])\\s*死ね\\s*($|[\n,、])';

UPDATE "SafetySetting" SET "keywords" = "keywords" || E'\n助けて'
WHERE "keywords" !~ E'(^|[\n,、])\\s*助けて\\s*($|[\n,、])';
