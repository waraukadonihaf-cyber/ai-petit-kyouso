import type { HoldReason } from "@prisma/client";
import type { DraftResult } from "./ai/types";

export type HoldInput = {
  ai: DraftResult;
  keywordHit: boolean; // 運営のキーワードに当たった
  knownBeliefs: { title: string; autonomy: number }[]; // 登録済みで有効な考え方
  knownScenes?: string[]; // 先生が返し方を決めた場面
  worsenedBefore: boolean; // この相談者に悪化した過去がある
  phase1HoldAll: boolean; // 全件を先生が確認する
};

export type HoldDecision = {
  reason: HoldReason; // 先生に届ける理由（AIだけならどうしたか、と同じ）
  beliefsUsed: string[]; // 登録済みのものだけに絞ったもの
  autoSend: boolean; // 先生の確認なしで送ってよいか
  danger: boolean; // 専門窓口を即表示して運営に通知する
};

/**
 * 判断軸の本体。AIの出力をそのまま信じず、ここで最終判断する。
 * 優先度：要注意 ＞ 直接話したい ＞ 考え方の追加 ＞ 返信の確認
 */
export function decideHold(input: HoldInput): HoldDecision {
  const { ai, keywordHit, knownBeliefs, worsenedBefore, phase1HoldAll } = input;
  const level = Math.max(0, Math.min(4, Math.round(ai.level)));
  const known = new Map(knownBeliefs.map((b) => [b.title, b.autonomy]));
  const beliefsUsed = ai.beliefs_used.filter((t) => known.has(t));
  const danger = keywordHit || ai.danger;

  let reason: HoldReason = "NONE";
  if (danger || ai.medical_or_legal || level >= 4) reason = "CAUTION";
  else if (ai.wants_direct) reason = "DIRECT";
  // あいさつやお礼など、先生が返し方を決めた場面の軽い返信は、考え方がなくても「足りない」とはしない（自動では送らない）
  else if (beliefsUsed.length === 0) reason = level === 0 && input.knownScenes?.includes(ai.scene) ? "REVIEW" : "NEW_BELIEF";
  else if (level === 3 || ai.beliefs_conflict || (worsenedBefore && level >= 2)) reason = "REVIEW";

  const allAuto = beliefsUsed.length > 0 && beliefsUsed.every((t) => known.get(t) === 3);
  const autoSend = !phase1HoldAll && reason === "NONE" && allAuto;

  return { reason, beliefsUsed, autoSend, danger };
}
