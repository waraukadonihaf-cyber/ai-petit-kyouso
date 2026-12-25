-- 分身の人格。NULL は、まだ保存していない（前の「話し方」の設定から文を作って使う）
ALTER TABLE "Salon" ADD COLUMN "persona" TEXT;
