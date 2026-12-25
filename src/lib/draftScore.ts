import type { Choice } from "@prisma/client";

/** 重さごとの呼び名。L4（取り返しのつかない決断）は、いつも先生が見るので数えない */
export const SCORE_LEVELS = ["気持ちを受け止める", "自分を見つめる・ワーク", "行動の準備", "相手への行動をすすめる"];

export type DraftScore = { total: number; asIs: number; edited: number; own: number; levels: { label: string; total: number; asIs: number }[] };

/** 直さずに送れた割合。返事が少ないうちは、たまたまの数字になるので null */
export const asIsRate = (s: Pick<DraftScore, "total" | "asIs">): number | null => (s.total >= 10 ? Math.round((s.asIs / s.total) * 100) : null);

/** 分身の下書きを、先生がどう使ったか */
export function draftScore(logs: { choice: Choice; level: number }[]): DraftScore {
  const count = (list: typeof logs, ...choices: Choice[]) => list.filter((l) => choices.includes(l.choice)).length;
  return {
    total: logs.length,
    asIs: count(logs, "SEND_AS_IS"),
    edited: count(logs, "EDIT_SEND"),
    own: count(logs, "OWN", "INVITE_SESSION"),
    levels: SCORE_LEVELS.map((label, level) => {
      const own = logs.filter((l) => l.level === level);
      return { label, total: own.length, asIs: count(own, "SEND_AS_IS") };
    }),
  };
}
