import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { clientEvents } from "@/lib/eventData";
import { SAMPLE_CLIENT, lookSalon } from "@/lib/lookSample";
import { EventsView } from "@/components/client/EventsView";

export default async function LookEvents() {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, events] = await Promise.all([lookSalon(me.salonId), clientEvents(me.salonId, SAMPLE_CLIENT.id)]);
  return <EventsView base={LOOK_BASE} salon={salon} events={events} />;
}
