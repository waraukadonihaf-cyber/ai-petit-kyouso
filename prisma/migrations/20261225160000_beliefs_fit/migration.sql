-- 相談に合いそうな考え方。下書きには入れず、先生が足すときの候補に出す
ALTER TABLE "HoldItem" ADD COLUMN "beliefsFit" TEXT[] DEFAULT ARRAY[]::TEXT[];
