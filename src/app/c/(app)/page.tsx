import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { unreadReplies } from "@/lib/chatMessages";
import { cancelledEvents, clientEvents } from "@/lib/eventData";
import { movedEvents } from "@/lib/events";
import { ideaForToday } from "@/lib/ideaData";
import { usualReply } from "@/lib/support";
import { HomeView } from "@/components/client/HomeView";

export default async function ClientHome() {
  const me = await requireSalonUser("CLIENT");
  const [salon, pending, unread, events, cancelled, idea] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, include: { photo: { select: { updatedAt: true } } } }),
    prisma.holdItem.findFirst({ where: { clientId: me.id, status: "PENDING" }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    unreadReplies(me),
    clientEvents(me.salonId, me.id),
    cancelledEvents(me.id),
    ideaForToday(me.salonId),
  ]);

  const usual = pending && (await usualReply(me.salonId, pending.createdAt));

  return <HomeView base={CLIENT_BASE} me={me} salon={salon} pending={Boolean(pending)} usual={usual} unread={unread} events={events} cancelled={cancelled} moved={movedEvents(events.mine, me.id)} idea={idea} />;
}
