import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { SAMPLE_CLIENT, lookEvents, lookSalon } from "@/lib/lookSample";
import { EventsView } from "@/components/client/EventsView";

export default async function LookEvents() {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, events] = await Promise.all([lookSalon(me.salonId), lookEvents(me.salonId)]);
  return <EventsView base={LOOK_BASE} me={SAMPLE_CLIENT} salon={salon} events={events} />;
}
