import { notFound } from "next/navigation";
import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { clientEvent } from "@/lib/eventData";
import { SAMPLE_CLIENT, lookSalon } from "@/lib/lookSample";
import { EventView } from "@/components/client/EventView";

export default async function LookEvent({ params }: PageProps<"/look/events/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const [salon, found] = await Promise.all([lookSalon(me.salonId), clientEvent(me.salonId, SAMPLE_CLIENT.id, id)]);
  if (!found) notFound();
  return <EventView event={found.event} joined={false} base={LOOK_BASE} supporterName={salon.supporterName} />;
}
