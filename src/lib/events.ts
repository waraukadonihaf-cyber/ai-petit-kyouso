// 相談者の「セッション」で使う、予定の小さな関数。画面やDBに依存しないので試験しやすい。
import type { Event } from "@prisma/client";
import { fmtEventDate, jstDay } from "./platform";
import { DAY_MS } from "./time";

export type EventWithEntries = Event & { entries: { clientId: string; movedFrom?: Date | null }[] };
export type MovedEvent = { event: EventWithEntries; from: Date };
export type ClientEvents = { mine: EventWithEntries[]; others: EventWithEntries[] };

/** 予定の長さの上限（分）。先生が予定を出す画面と合わせる */
export const MAX_EVENT_MIN = 600;

export function eventEnd(e: Pick<Event, "startsAt" | "durationMin">): Date {
  return new Date(e.startsAt.getTime() + e.durationMin * 60_000);
}

/**
 * 自分の予約は終わるまで出す（遅れて来ても参加方法を見られるように）。ほかの予定は、始まったら出さない。
 * 個別セッションは本人だけのもの。ほかの相談者には、あることも見せない
 */
export function splitEvents(events: EventWithEntries[], clientId: string, at: Date): ClientEvents {
  const joined = (e: EventWithEntries) => e.entries.some((x) => x.clientId === clientId);
  return {
    mine: events.filter((e) => joined(e) && eventEnd(e) > at),
    others: events.filter((e) => !joined(e) && e.kind !== "SESSION" && e.startsAt > at),
  };
}

/** 日時が変わったことを、本人がまだ確かめていない予約 */
export function movedEvents(mine: EventWithEntries[], clientId: string): MovedEvent[] {
  return mine.flatMap((event) => {
    const from = event.entries.find((x) => x.clientId === clientId)?.movedFrom;
    return from ? [{ event, from }] : [];
  });
}

/** 「20:00」の形 */
export function eventTime(d: Date): string {
  return fmtEventDate(d).slice(-5);
}

/** 「12/26（土）20:00〜21:00」の形 */
export function eventRange(e: Pick<Event, "startsAt" | "durationMin">): string {
  return `${fmtEventDate(e.startsAt)}〜${eventTime(eventEnd(e))}`;
}

/** あと何日か。日本時間の日付で数える */
export function untilLabel(startsAt: Date, at: Date): string {
  if (startsAt <= at) return "いま開催中";
  const days = Math.round((Date.parse(jstDay(startsAt)) - Date.parse(jstDay(at))) / DAY_MS);
  return days === 0 ? "今日" : days === 1 ? "明日" : `あと${days}日`;
}

/** 参加方法の文から、最初のURLを取り出す。なければ null（会場の住所など） */
export function placeUrl(place: string): string | null {
  const found = place.match(/https?:\/\/[^\s<>"'、。（）「」]+/)?.[0];
  return found && URL.canParse(found) ? found : null;
}

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/([,;])/g, "\\$1");
const icsTime = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");

/** 1行は75バイトまで、という決まりに合わせて折り返す（文字の途中では切らない） */
function fold(line: string): string {
  const rows: string[] = [];
  let row = "";
  let size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 74) {
      rows.push(row);
      row = "";
      size = 0;
    }
    row += ch;
    size += n;
  }
  return [...rows, row].join("\r\n ");
}

/** スマホやパソコンのカレンダーに入れるためのファイル（iCalendar） */
export function eventCalendar(e: Pick<Event, "id" | "title" | "startsAt" | "durationMin" | "place" | "bring">, at: Date): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ai-petit-kyouso//JA",
    "BEGIN:VEVENT",
    `UID:${e.id}@ai-petit-kyouso`,
    `DTSTAMP:${icsTime(at)}`,
    `DTSTART:${icsTime(e.startsAt)}`,
    `DTEND:${icsTime(eventEnd(e))}`,
    `SUMMARY:${icsText(e.title)}`,
    ...(e.place ? [`LOCATION:${icsText(e.place)}`] : []),
    ...(e.bring ? [`DESCRIPTION:${icsText(`持ち物・準備：${e.bring}`)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
