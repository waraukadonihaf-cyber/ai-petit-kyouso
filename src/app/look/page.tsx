import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { ideaForToday } from "@/lib/ideaData";
import { clientEvents } from "@/lib/eventData";
import { SAMPLE_CLIENT, lookSalon } from "@/lib/lookSample";
import { usualReply } from "@/lib/support";
import { HomeView } from "@/components/client/HomeView";

export default async function LookHome() {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, events, idea, usual] = await Promise.all([lookSalon(me.salonId), clientEvents(me.salonId, SAMPLE_CLIENT.id), ideaForToday(me.salonId), usualReply(me.salonId)]);
  return <HomeView base={LOOK_BASE} me={SAMPLE_CLIENT} salon={salon} pending usual={usual} unread={[]} events={events} cancelled={[]} moved={[]} idea={idea} />;
}
