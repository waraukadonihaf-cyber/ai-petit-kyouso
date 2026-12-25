import type { Choice } from "@prisma/client";

/** くらべるには、自分で書いた返事と、分身の下書きからの返事が、それぞれこの数だけ要る */
export const NEED = 5;
/** これより長いものは、画面を開いたまま離れていたとみなして数えない（秒） */
export const LEFT_OPEN = 30 * 60;
const RECENT = 30;

export type TimedReply = { choice: Choice; durationSec: number | null };
type Compare = { ownSec: number; draftSec: number; alone: number | null };
export type Growth = { people: number; ownLeft: number; draftLeft: number; compare: Compare | null };

/** ふつうの1件にかかった時間。とび抜けて長い1件に引っぱられないよう、真ん中の値を使う */
export function median(list: number[]): number {
  const s = [...list].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
const isOwn = (r: TimedReply) => r.choice === "OWN";
const isDraft = (r: TimedReply) => r.choice === "SEND_AS_IS" || r.choice === "EDIT_SEND";
const seconds = (list: TimedReply[]) => list.flatMap(({ durationSec: d }) => (d && d <= LEFT_OPEN ? [d] : []));

/**
 * 分身と一緒に何人ふえたか。
 * people は、この30日に先生が返事を送った人数。month は、この30日の返事の記録。
 * ownPast は、自分で書いた返事の記録（新しい順）。慣れると自分で書くことが減るので、30日より前のものも使う。
 */
export function growth(people: number, month: TimedReply[], ownPast: TimedReply[]): Growth {
  const own = seconds(ownPast.filter(isOwn)).slice(0, RECENT);
  const draft = seconds(month.filter(isDraft));
  const base = { people, ownLeft: Math.max(0, NEED - own.length), draftLeft: Math.max(0, NEED - draft.length) };
  if (base.ownLeft || base.draftLeft) return { ...base, compare: null };
  const ownSec = median(own);
  const draftSec = median(draft);
  // かけた時間を、1件あたりの時間で割りもどす：同じ時間を全部自分で書くのに使ったら、返せた割合
  const ownCount = month.filter(isOwn).length;
  const draftCount = month.filter(isDraft).length;
  const share = (ownCount + (draftCount * draftSec) / ownSec) / (ownCount + draftCount);
  const alone = Math.max(1, Math.round(people * share));
  return { ...base, compare: { ownSec, draftSec, alone: draftSec < ownSec && alone < people ? alone : null } };
}

/** 例：40秒、2.5分、12分 */
export function timeParts(sec: number): [string, string] {
  if (sec < 60) return [String(Math.max(1, Math.round(sec))), "秒"];
  const min = sec / 60;
  return [String(min < 10 ? Math.round(min * 10) / 10 : Math.round(min)), "分"];
}
