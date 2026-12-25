import { after } from "next/server";
import { prisma } from "./db";
import { aiEnabled } from "./ai";
import { claudeDigest } from "./ai/digest";
import { dayRange, needsSummary, pickQuote, sourceKey, textBodies, verbatim, type WordMessage } from "./dailyWords";
import { jstDay } from "./platform";

/** 相談者に届いた先生の言葉。専門窓口の案内（SYSTEM）は入れない */
export function wordMessages(clientId: string, opts: { day?: string; take?: number } = {}): Promise<WordMessage[]> {
  const range = opts.day ? dayRange(opts.day) : undefined;
  if (range === null) return Promise.resolve([]);
  return prisma.message
    .findMany({
      where: { clientId, sender: { in: ["SUPPORTER", "AI"] }, createdAt: range },
      select: { id: true, body: true, createdAt: true, voice: { select: { durationSec: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: opts.take,
    })
    .then((rows) => rows.reverse());
}

/** まだ「相談」の画面で見ていない、先生からの返事 */
export function unreadReplies(client: { id: string; chatSeenAt: Date | null }): Promise<WordMessage[]> {
  return prisma.message.findMany({
    where: { clientId: client.id, sender: { in: ["SUPPORTER", "AI"] }, createdAt: { gt: client.chatSeenAt ?? undefined } },
    select: { id: true, body: true, createdAt: true, voice: { select: { durationSec: true } } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}

/** 相談者が、この返事までを見た。前にもどることはない */
export async function markSeenUpTo(clientId: string, messageId: string) {
  const last = await prisma.message.findFirst({ where: { id: messageId, clientId }, select: { createdAt: true } });
  if (!last) return;
  await prisma.user.updateMany({
    where: { id: clientId, OR: [{ chatSeenAt: null }, { chatSeenAt: { lt: last.createdAt } }] },
    data: { chatSeenAt: last.createdAt },
  });
}

export type DayWords = { quote: string; points: string[]; fresh: boolean };

/** 画面に出す一文と要約。まとめが無い・古いときは、要約は出さず一文だけにする */
export function dayWords(messages: WordMessage[], digest?: { quote: string; points: string[]; sourceKey: string } | null): DayWords {
  if (digest && digest.sourceKey === sourceKey(messages)) return { quote: digest.quote, points: digest.points, fresh: true };
  return { quote: pickQuote(messages), points: [], fresh: !needsSummary(messages) };
}

/** その日のまとめを作って残す。AIが未設定のときは何もしない（仮のAIの文を要約として見せない） */
export async function refreshDigest(clientId: string, day: string) {
  if (!aiEnabled()) return;
  const messages = await wordMessages(clientId, { day });
  if (!needsSummary(messages)) return;
  const key = sourceKey(messages);
  const existing = await prisma.dailyDigest.findUnique({ where: { clientId_day: { clientId, day } } });
  if (existing?.sourceKey === key) return;

  const made = await claudeDigest(textBodies(messages));
  const data = {
    quote: (made && verbatim(made.quote, messages)) ?? pickQuote(messages),
    points: (made?.points ?? []).map((p) => p.trim()).filter(Boolean).slice(0, 3),
    sourceKey: key,
  };
  await prisma.dailyDigest.upsert({ where: { clientId_day: { clientId, day } }, create: { clientId, day, ...data }, update: data });
}

/** 画面や送信を待たせずに、あとでまとめを作る。失敗しても、次にその日を開いたときに作り直す */
export function refreshDigestLater(clientId: string, day = jstDay(new Date())) {
  after(async () => {
    try {
      await refreshDigest(clientId, day);
    } catch (err) {
      console.error("[digest] 一日のまとめを作れませんでした", err);
    }
  });
}
