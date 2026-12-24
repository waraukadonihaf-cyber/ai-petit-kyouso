import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { ideaForToday } from "@/lib/ideaData";
import { clientEvents } from "@/lib/eventData";
import { SAMPLE_CLIENT, lookSalon, sampleWorks } from "@/lib/lookSample";
import { HomeView } from "@/components/client/HomeView";

export default async function LookHome() {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, events, idea] = await Promise.all([lookSalon(me.salonId), clientEvents(me.salonId, SAMPLE_CLIENT.id), ideaForToday(me.salonId)]);
  return (
    <HomeView
      base={LOOK_BASE}
      me={SAMPLE_CLIENT}
      salon={salon}
      pending={1}
      lastReply={null}
      works={sampleWorks(salon.dailyWork)}
      events={events}
      cancelled={[]}
      todayMessages={[]}
      todayDigest={null}
      idea={idea}
    />
  );
}
