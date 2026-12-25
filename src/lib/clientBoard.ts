// 先生が見る、相談者の状態の見せ方（分け方・色・言葉・並び順）。DBに依存しないので試験しやすい。
import type { HoldReason } from "@prisma/client";
import type { ClientStatus } from "./clientStatus";
import { DAY_MS, agoLabel, daysSince, now } from "./time";
import { waitLabel } from "./salonStatus";

export type Group = "wait" | "away" | "ok";
export const GROUPS: { key: Group; heading: string }[] = [
  { key: "wait", heading: "返事を待っている" },
  { key: "away", heading: "離れそう" },
  { key: "ok", heading: "いつも通り" },
];

export type Tone = "caution" | "direct" | "wait" | "away" | "ok";
export const TONE: Record<Tone, { face: string; text: string; panel: string }> = {
  caution: { face: "bg-red-100 text-red-800 ring-red-500", text: "text-red-700", panel: "bg-red-50" },
  direct: { face: "bg-violet-100 text-violet-800 ring-violet-500", text: "text-violet-700", panel: "bg-violet-50" },
  wait: { face: "bg-brand-100 text-brand-700 ring-brand-500", text: "text-brand-700", panel: "bg-brand-50" },
  away: { face: "bg-amber-100 text-amber-900 ring-amber-500", text: "text-amber-800", panel: "bg-amber-50" },
  ok: { face: "bg-gray-100 text-gray-700 ring-gray-300", text: "text-gray-600", panel: "bg-gray-50" },
};

const LOOK: Record<ClientStatus, { group: Group; tone: Tone }> = {
  要注意: { group: "wait", tone: "caution" },
  直接話したい: { group: "wait", tone: "direct" },
  返信待ち: { group: "wait", tone: "wait" },
  離れそう: { group: "away", tone: "away" },
  新しく入った: { group: "ok", tone: "ok" },
  いつも通り: { group: "ok", tone: "ok" },
};
export const lookOf = (status: ClientStatus) => LOOK[status];

const TONES: Tone[] = ["caution", "direct", "wait", "away", "ok"];

export const toneOf = (reason: HoldReason): Tone => (reason === "CAUTION" ? "caution" : reason === "DIRECT" ? "direct" : "wait");

/** 待っている時間を短く。例：40分、8時間、2日 */
export function waitShort(ms: number): string {
  return ms >= DAY_MS ? `${Math.floor(ms / DAY_MS)}日` : waitLabel(ms);
}

/** 例：要注意・2時間待ち、直接話したい・5時間待ち、8時間待ち */
export function waitWords(reason: HoldReason, since: Date, at = now()): string {
  const wait = `${waitShort(at - since.getTime())}待ち`;
  return reason === "CAUTION" ? `要注意・${wait}` : reason === "DIRECT" ? `直接話したい・${wait}` : wait;
}

/** 一覧の、名前の右に出すひとこと。待っている時間か、最後にやりとりした日 */
export function rowWords(p: BoardPerson, at = now()): string {
  if (p.waitingSince) return waitWords(p.status === "要注意" ? "CAUTION" : p.status === "直接話したい" ? "DIRECT" : "NONE", p.waitingSince, at);
  if (p.status === "離れそう") return statusWords(p, at);
  return p.lastTalkAt ? agoLabel(p.lastTalkAt, at) : "新しく入った";
}

export type BoardPerson = {
  status: ClientStatus;
  waitingSince: Date | null; // いちばん長く待っている相談の日時
  lastWroteAt: Date | null; // 本人が最後に相談を送った日時
  lastTalkAt: Date | null; // 本人の相談か、先生からの言葉の、新しいほう
  createdAt: Date;
};

/** チャットの名前の下に出す、いまの状態のひとこと。返事を待っている人には waitWords を使う */
export function statusWords(p: BoardPerson, at = now()): string {
  if (p.status === "離れそう") return `${daysSince(p.lastTalkAt ?? p.createdAt, at)}日やりとりなし`;
  if (!p.lastWroteAt) return "まだ相談はありません";
  const ago = agoLabel(p.lastWroteAt, at);
  const talked = ago === "いま" ? "いま話しました" : ago === "きのう" ? "きのう話しました" : `${ago}に話しました`;
  return p.status === "新しく入った" ? `新しく入った人・${talked}` : talked;
}

/** 一覧の並び。急ぎの状態が先、同じ状態なら、待っている人は長い順、ほかは最近やりとりした順 */
export function sortBoard<T extends BoardPerson>(people: T[]): T[] {
  return [...people].sort((a, b) => {
    const tone = TONES.indexOf(LOOK[a.status].tone) - TONES.indexOf(LOOK[b.status].tone);
    if (tone) return tone;
    if (a.waitingSince && b.waitingSince) return a.waitingSince.getTime() - b.waitingSince.getTime();
    return (b.lastTalkAt?.getTime() ?? 0) - (a.lastTalkAt?.getTime() ?? 0);
  });
}

/** 同じ人から続けて届いた相談を、1つにまとめる。急ぎの理由と、いちばん長い待ち時間を残し、文は新しいものを出す */
export function byPerson<T extends { clientId: string; reason: HoldReason; createdAt: Date }>(items: T[]): (T & { latest: T; count: number })[] {
  const people = new Map<string, T[]>();
  for (const h of items) people.set(h.clientId, [...(people.get(h.clientId) ?? []), h]);
  return [...people.values()].map((list) => {
    const old = [...list].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const reason = (["CAUTION", "DIRECT"] as const).find((r) => old.some((h) => h.reason === r)) ?? old[0].reason;
    return { ...old[0], reason, latest: old[old.length - 1], count: old.length };
  });
}

/** 返す順。要注意・直接話したいを先に、ほかは長く待っている順 */
export function replyOrder<T extends { reason: HoldReason; createdAt: Date }>(items: T[]): { urgent: T[]; rest: T[] } {
  const old = [...items].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  return {
    urgent: [...old.filter((h) => h.reason === "CAUTION"), ...old.filter((h) => h.reason === "DIRECT")],
    rest: old.filter((h) => h.reason !== "CAUTION" && h.reason !== "DIRECT"),
  };
}
