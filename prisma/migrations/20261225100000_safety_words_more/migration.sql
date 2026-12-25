-- 運営が保存した「要注意の言葉」に、似た言い方を一度だけ足す（もう入っているものは足さない）
UPDATE "SafetySetting" s SET "keywords" = s."keywords" || add.words
FROM (
  SELECT t."id", string_agg(E'\n' || w.word, '' ORDER BY w.n) AS words
  FROM "SafetySetting" t
  CROSS JOIN unnest(ARRAY['殺す', '殺して', '消えてしまいたい', '死んだほうが', '死んだ方が', '生きていたくない', '首をしめ', '首を締め', '殴る', '飛び降り', '自傷']) WITH ORDINALITY AS w(word, n)
  WHERE NOT (w.word = ANY (SELECT btrim(k, E' \r\t　') FROM regexp_split_to_table(t."keywords", E'[\n,、]') AS k))
  GROUP BY t."id"
) add
WHERE add."id" = s."id";
