// 分身が下書きを書くときに読む、その相談者の「これまで」。読むのは、本人の記録だけ
import type { Sender, TalkSummary } from "@prisma/client";
import { prisma } from "./db";
import { jstDay } from "./platform";
import { talkHeading } from "./talks";
import { dayParts, groupTalks } from "./talkText";
import { DAY_MS, daysSince } from "./time";

const TALKS_MAX = 20;
const NOTES_MAX = 10;
const NOTE_LENGTH = 500;
const MEETINGS_MAX = 10;

type RecordMessage = { id: string; sender: Sender; body: string; createdAt: Date };

export type RecordSource = {
  at: Date; // 今回の相談が届いた日時
  diagnosis: unknown;
  messages: RecordMessage[]; // 今回より前のやりとり。古い順
  summaries: Pick<TalkSummary, "day" | "title" | "summary" | "sourceKey">[];
  historyFrom: Date | null; // これより新しいやりとりは、全文を別に渡している
  meetings: { title: string; startsAt: Date }[]; // 本人が申し込んだ予定。古い順
  dangerAt: Date[]; // 危険な兆候があった相談の日時
  notes: { body: string; createdAt: Date }[]; // 先生のメモ。新しい順
};

/** 例：2026年12月25日（金） */
export function fullDay(d: Date): string {
  const p = dayParts(jstDay(d));
  return `${p.year}年${p.month}月${p.date}日（${p.weekday}）`;
}

const answers = (diagnosis: unknown): string[] =>
  diagnosis && typeof diagnosis === "object" ? Object.entries(diagnosis).flatMap(([k, v]) => (typeof v === "string" && v ? [`${k}：${v}`] : [])) : [];

/** AIに渡す文にする。書くことがない項目は出さない */
export function recordText(s: RecordSource): string {
  const mine = s.messages.filter((m) => m.sender === "CLIENT");
  const last = mine.at(-1);
  const saved = new Map(s.summaries.map((t) => [t.day, t]));
  const talks = groupTalks(s.messages)
    .filter((t) => s.historyFrom && t.messages[0].createdAt < s.historyFrom)
    .slice(0, TALKS_MAX)
    .reverse()
    .map((t) => {
      const { title, summary } = talkHeading(t, saved.get(t.day));
      return `${fullDay(t.messages[0].createdAt)}：${title}${summary && `。${summary}`}`;
    });
  const met = s.meetings.filter((m) => m.startsAt < s.at).slice(-MEETINGS_MAX);
  const next = s.meetings.filter((m) => m.startsAt >= s.at).slice(0, MEETINGS_MAX);
  const meeting = (m: { title: string; startsAt: Date }) => `${fullDay(m.startsAt)}：${m.title}`;
  const sections: [string, string[]][] = [
    [
      "話した日",
      last ? [`はじめて：${fullDay(mine[0].createdAt)}`, `今回の前に話したのは：${fullDay(last.createdAt)}（${daysSince(last.createdAt, s.at.getTime())}日前）`] : ["今回がはじめての相談"],
    ],
    ["はじめに答えた悩み診断", answers(s.diagnosis)],
    ["前に話したこと（古い順）", talks],
    ["申し込んで、もう終わった予定（来たかどうかの記録はない）", met.map(meeting)],
    ["これから会う予定", next.map(meeting)],
    ["危険な兆候があった相談の日", [...new Set(s.dangerAt.map(fullDay))]],
    ["先生のメモ（相談者には見せていない）", s.notes.map((n) => `${fullDay(n.createdAt)}：${n.body.slice(0, NOTE_LENGTH)}`)],
  ];
  return sections.flatMap(([title, lines]) => (lines.length ? [`## ${title}`, ...lines.map((l) => `- ${l}`)] : [])).join("\n");
}

/**
 * withNotes は、先生が必ず確認してから送るときだけ true にする。
 * 自動で送る設定では、メモの中身が相談者に届くおそれがあるので渡さない
 */
export async function clientRecord(clientId: string, { at, historyFrom, withNotes }: { at: Date; historyFrom: Date | null; withNotes: boolean }): Promise<string> {
  const [client, messages, summaries, entries, dangers, notes] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: clientId }, select: { diagnosis: true } }),
    prisma.message.findMany({
      where: { clientId, createdAt: { lt: at } },
      select: { id: true, sender: true, body: true, createdAt: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    prisma.talkSummary.findMany({ where: { clientId } }),
    prisma.eventEntry.findMany({
      where: { clientId, event: { cancelledAt: null, startsAt: { gt: new Date(at.getTime() - 365 * DAY_MS) } } },
      select: { event: { select: { title: true, startsAt: true } } },
      orderBy: { event: { startsAt: "asc" } },
    }),
    prisma.holdItem.findMany({ where: { clientId, danger: true, createdAt: { lt: at } }, select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 5 }),
    withNotes ? prisma.supporterNote.findMany({ where: { clientId }, select: { body: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: NOTES_MAX }) : [],
  ]);
  return recordText({ at, historyFrom, diagnosis: client.diagnosis, messages, summaries, meetings: entries.map((e) => e.event), dangerAt: dangers.map((d) => d.createdAt).reverse(), notes });
}
