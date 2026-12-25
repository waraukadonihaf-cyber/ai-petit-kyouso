import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { cancelledEvents, clientEvents } from "@/lib/eventData";
import { movedEvents } from "@/lib/events";
import { EventsView } from "@/components/client/EventsView";

const NOTICE: Record<string, string> = {
  gone: "この予定は終了したか、取りやめになりました。",
  left: "予約を取り消しました。",
};

export default async function EventsPage({ searchParams }: PageProps<"/c/events">) {
  const me = await requireSalonUser("CLIENT");
  const sp = await searchParams;
  const [salon, events, cancelled] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    clientEvents(me.salonId, me.id),
    cancelledEvents(me.id),
  ]);
  const notice = typeof sp.event === "string" ? NOTICE[sp.event] : undefined;

  return <EventsView base={CLIENT_BASE} salon={salon} events={events} cancelled={cancelled} moved={movedEvents(events.mine, me.id)} notice={notice} />;
}
