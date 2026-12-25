// 先生のスマホへの通知の決まり。画面やDBに依存しないので試験しやすい。
import type { HoldReason } from "@prisma/client";
import { DAY_MS } from "./time";

export type NotifyKind = "caution" | "direct" | "consult" | "event" | "work";
export type Timing = "NOW" | "MORNING" | "OFF";
export type NotifyPrefs = Record<NotifyKind, string> & { quietNight: boolean };

/** 先生が選べるもの。ワークの回答（work）は、いま相談者に出していないので入れない */
export const KINDS: { key: NotifyKind; label: string }[] = [
  { key: "caution", label: "要注意の相談" },
  { key: "direct", label: "直接話したい" },
  { key: "consult", label: "ふつうの相談" },
  { key: "event", label: "イベントの申し込み" },
];
export const TIMINGS: { value: Timing; label: string }[] = [
  { value: "NOW", label: "すぐ" },
  { value: "MORNING", label: "朝8時にまとめて" },
  { value: "OFF", label: "受け取らない" },
];
export const DEFAULT_PREFS: NotifyPrefs = { caution: "NOW", direct: "NOW", consult: "MORNING", event: "MORNING", work: "OFF", quietNight: true };

export const MORNING_HOUR = 8;
const NIGHT_HOUR = 22;
const JST_MS = 9 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const jstHour = (at: Date) => new Date(at.getTime() + JST_MS).getUTCHours();

/** 夜10時から朝8時まで */
export function isNight(at: Date): boolean {
  const h = jstHour(at);
  return h >= NIGHT_HOUR || h < MORNING_HOUR;
}

export function kindOf(reason: HoldReason): NotifyKind {
  return reason === "CAUTION" ? "caution" : reason === "DIRECT" ? "direct" : "consult";
}

/** 起きたときに、すぐ知らせるか */
export function sendsNow(prefs: NotifyPrefs, kind: NotifyKind, at: Date): boolean {
  if (prefs[kind] !== "NOW") return false;
  return kind === "caution" || !prefs.quietNight || !isNight(at);
}

/** 朝のまとめに入れるか。「すぐ」でも、夜のあいだ鳴らさなかったものは朝に知らせる */
export function goesToMorning(prefs: NotifyPrefs, kind: NotifyKind, at: Date): boolean {
  return prefs[kind] === "MORNING" || (prefs[kind] === "NOW" && !sendsNow(prefs, kind, at));
}

/** その日の朝8時（日本時間） */
function morningOf(at: Date): Date {
  const dayStart = Math.floor((at.getTime() + JST_MS) / DAY_MS) * DAY_MS - JST_MS;
  return new Date(dayStart + MORNING_HOUR * HOUR_MS);
}

/**
 * 朝のまとめを送る時間なら、その日の朝8時を返す。digestAt がそれより前の人に送る。
 * サーバーが止まっていて遅れても、昼までなら送る。それを過ぎたら次の朝にまとめる。
 */
export function morningDue(at: Date): Date | null {
  const morning = morningOf(at);
  const late = at.getTime() - morning.getTime();
  return late >= 0 && late < 4 * HOUR_MS ? morning : null;
}

export type PushText = { title: string; body: string; url: string };

/** すぐ送る通知の文。人に見られても困らないように、名前と相談の中身は入れない */
export const NOW_TEXT: Record<NotifyKind, PushText> = {
  caution: { title: "急ぎで見てほしい相談があります", body: "開いて確認してください", url: "/s/queue" },
  direct: { title: "直接話したい、という相談です", body: "1件届いています", url: "/s/queue" },
  consult: { title: "新しい相談が届きました", body: "分身が下書きを用意しています", url: "/s/queue" },
  event: { title: "イベントに申し込みがありました", body: "予定の画面で確認できます", url: "/s/events" },
  work: { title: "ワークの回答が届きました", body: "ひとこと返せます", url: "/s/works" },
};

/** 朝のまとめの文。何もなければ null（送らない） */
export function morningText(counts: Record<NotifyKind, number>): PushText | null {
  const consults = counts.caution + counts.direct + counts.consult;
  const parts = [
    consults > 0 && `相談が${consults}件`,
    counts.work > 0 && `ワークの回答が${counts.work}件`,
    counts.event > 0 && `イベントの申し込みが${counts.event}件`,
  ].filter(Boolean);
  return parts.length ? { title: "おはようございます", body: `${parts.join("、")}届いています`, url: "/s" } : null;
}

const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

/** 通知の送り先として正しいか。サーバーが知らない場所へ送らないように、ブラウザ各社の送り先だけを受け付ける */
export function isPushEndpoint(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.port && PUSH_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}
