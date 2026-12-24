import type { Choice, HoldReason } from "@prisma/client";

export const reasonLabel: Record<HoldReason, string> = {
  CAUTION: "要注意",
  DIRECT: "直接話したい",
  NEW_BELIEF: "考え方の追加",
  REVIEW: "返信の確認",
  NONE: "保留理由なし",
};

export const reasonColor: Record<HoldReason, string> = {
  CAUTION: "bg-red-100 text-red-800",
  DIRECT: "bg-violet-100 text-violet-800",
  NEW_BELIEF: "bg-amber-100 text-amber-800",
  REVIEW: "bg-sky-100 text-sky-800",
  NONE: "bg-gray-100 text-gray-700",
};

export const choiceLabel: Record<Choice, string> = {
  SEND_AS_IS: "このまま送る",
  EDIT_SEND: "直して送る",
  OWN: "自分で書く",
  INVITE_SESSION: "個別セッションに誘う",
};

export const levelLabel: Record<number, string> = {
  0: "L0 気持ちを受け止める",
  1: "L1 内省・ワーク",
  2: "L2 行動の準備",
  3: "L3 相手への行動を後押しする",
  4: "L4 取り返しのつかない決断",
};

export const autonomyLabel: Record<number, string> = {
  1: "1：下書きだけ",
  2: "2：確認してから送る",
  3: "3：自動で送る",
};

export function fmtDate(d: Date): string {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** 例：1月23日 */
export function fmtDay(d: Date): string {
  return new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", month: "long", day: "numeric" }).format(d);
}
