import { prisma } from "@/lib/db";
import { withCards } from "@/lib/ideaData";

const CHAT_LIMIT = 200;

/** 「相談」の画面に出すやりとり。多いときは新しいほうを残し、古い順に並べて返す */
export async function chatMessages(client: { id: string; salonId: string }) {
  const newestFirst = await prisma.message.findMany({
    where: { clientId: client.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: CHAT_LIMIT,
    include: { voice: { select: { durationSec: true } } },
  });
  return withCards(client.salonId, newestFirst.reverse());
}
