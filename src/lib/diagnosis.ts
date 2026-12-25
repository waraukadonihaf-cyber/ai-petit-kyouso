/** 悩み診断の5つの質問の、答えにつける名前。質問の順（q1〜q5） */
export const DIAGNOSIS_LABELS = ["いちばんの悩み", "いつごろから", "相手との会話", "いまの気持ち", "どうなりたいか"] as const;

/** 保存した答えを、質問の順に並べる（DBは順番を覚えていない）。答えていないものは出さない */
export function diagnosisAnswers(saved: unknown): { label: string; answer: string }[] {
  const answers = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
  return DIAGNOSIS_LABELS.flatMap((label) => {
    const answer = answers[label];
    return typeof answer === "string" && answer ? [{ label, answer }] : [];
  });
}
