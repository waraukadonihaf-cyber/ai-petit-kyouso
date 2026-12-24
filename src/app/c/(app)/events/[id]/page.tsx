import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { clientEvent } from "@/lib/eventData";
import { EventDone, EventView } from "@/components/client/EventView";

export default async function EventPage({ params, searchParams }: PageProps<"/c/events/[id]">) {
  const me = await requireSalonUser("CLIENT");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [salon, found] = await Promise.all([prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }), clientEvent(me.salonId, me.id, id)]);
  if (!found) redirect("/c/events?event=gone");
  if (found.joined && sp.done === "1") return <EventDone event={found.event} />;
  return (
    <EventView
      event={found.event}
      joined={found.joined}
      base={CLIENT_BASE}
      supporterName={salon.supporterName}
      notice={!found.joined && sp.event === "full" ? "申し込めませんでした。ほかの方の申し込みと重なったか、満席です。" : undefined}
    />
  );
}
