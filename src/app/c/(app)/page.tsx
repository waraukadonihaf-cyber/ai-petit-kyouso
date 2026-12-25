import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { unreadReplies } from "@/lib/chatMessages";
import { cancelledEvents, clientEvents } from "@/lib/eventData";
import { ideaForToday } from "@/lib/ideaData";
import { HomeView } from "@/components/client/HomeView";

export default async function ClientHome() {
  const me = await requireSalonUser("CLIENT");
  const [salon, pending, unread, events, cancelled, idea] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, include: { photo: { select: { updatedAt: true } } } }),
    prisma.holdItem.count({ where: { clientId: me.id, status: "PENDING" } }),
    unreadReplies(me),
    clientEvents(me.salonId, me.id),
    cancelledEvents(me.id),
    ideaForToday(me.salonId),
  ]);

  return <HomeView base={CLIENT_BASE} me={me} salon={salon} pending={pending} unread={unread} events={events} cancelled={cancelled} idea={idea} />;
}
