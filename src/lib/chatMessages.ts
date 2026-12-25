import { prisma } from "@/lib/db";
import { withCards } from "@/lib/ideaData";
import type { WordMessage } from "@/lib/talkText";

/** はじめに出す数と、上に送るたびに増やす数 */
export const CHAT_STEP = 50;

/** 「相談」の画面に出すやりとり。新しいほうから take 通を、古い順に並べて返す */
export async function chatMessages(client: { id: string; salonId: string }, take = CHAT_STEP) {
  const newestFirst = await prisma.message.findMany({
    where: { clientId: client.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: take + 1,
    include: { voice: { select: { durationSec: true } } },
  });
  return { messages: await withCards(client.salonId, newestFirst.slice(0, take).reverse()), hasOlder: newestFirst.length > take };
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
