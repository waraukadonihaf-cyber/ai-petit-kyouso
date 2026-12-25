import { after } from "next/server";
import type { Sender, TalkSummary } from "@prisma/client";
import { prisma } from "./db";
import { aiEnabled } from "./ai";
import { claudeTalkSummary } from "./ai/talkSummary";
import { jstDay } from "./platform";
import { firstWords, groupTalks, readyToSummarize, sourceKey, type Talk } from "./talkText";

/** 1回開いたときに作る要約の数。鍵を入れた直後に、昔の話をまとめて作りすぎない */
const SUMMARIES_PER_OPEN = 10;

export type TalkMessage = { id: string; sender: Sender; body: string; createdAt: Date; ideaId: string | null; aiAssisted: boolean; voice: { durationSec: number } | null };

/** 相談者の話を、話した日ごとに。新しい日が先 */
export async function clientTalks(clientId: string): Promise<Talk<TalkMessage>[]> {
  const messages = await prisma.message.findMany({
    where: { clientId },
    select: { id: true, sender: true, body: true, createdAt: true, ideaId: true, aiAssisted: true, voice: { select: { durationSec: true } } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return groupTalks(messages);
}

export const talkSummaries = (clientId: string) => prisma.talkSummary.findMany({ where: { clientId } });

/** 見出しと要約。要約が無い・古いときは、相談者が書いた最初の一文だけにする */
export function talkHeading(talk: Talk<{ id: string; sender: Sender; body: string }>, saved?: Pick<TalkSummary, "title" | "summary" | "sourceKey"> | null) {
  if (saved?.title && saved.sourceKey === sourceKey(talk.messages)) return { title: saved.title, summary: saved.summary };
  return { title: firstWords(talk.messages), summary: "" };
}

/** まだ要約していない話を、新しいほうからまとめる。AIが未設定のときは何もしない */
export async function summarizeTalks(clientId: string, talks: Talk<TalkMessage>[], saved: TalkSummary[]) {
  if (!aiEnabled()) return;
  const keys = new Map(saved.map((s) => [s.day, s.sourceKey]));
  const today = jstDay(new Date());
  const todo = talks.filter((t) => readyToSummarize(t.messages, today) && keys.get(t.day) !== sourceKey(t.messages)).slice(0, SUMMARIES_PER_OPEN);
  for (const { day, messages } of todo) {
    const made = await claudeTalkSummary(messages);
    // 断られた話も空で残し、開くたびに頼み直さない
    const data = { title: made?.title.trim() ?? "", summary: made?.summary.trim() ?? "", sourceKey: sourceKey(messages) };
    await prisma.talkSummary.upsert({ where: { clientId_day: { clientId, day } }, create: { clientId, day, ...data }, update: data });
  }
}

/** 画面を待たせずに、あとで要約を作る。失敗しても、次に開いたときに作り直す */
export function summarizeTalksLater(clientId: string, talks: Talk<TalkMessage>[], saved: TalkSummary[]) {
  after(async () => {
    try {
      await summarizeTalks(clientId, talks, saved);
    } catch (err) {
      console.error("[talks] 話の要約を作れませんでした", err);
    }
  });
}
