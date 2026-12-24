import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { ideaForToday } from "@/lib/ideaData";
import { SAMPLE_CLIENT, lookEvents, lookSalon, sampleWorks } from "@/lib/lookSample";
import { HomeView } from "@/components/client/HomeView";

export default async function LookHome() {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, events, idea] = await Promise.all([lookSalon(me.salonId), lookEvents(me.salonId, 2), ideaForToday(me.salonId)]);
  return (
    <HomeView
      base={LOOK_BASE}
      me={SAMPLE_CLIENT}
      salon={salon}
      pending={1}
      lastReply={null}
      works={sampleWorks(salon.dailyWork)}
      events={events}
      todayMessages={[]}
      todayDigest={null}
      idea={idea}
    />
  );
}
