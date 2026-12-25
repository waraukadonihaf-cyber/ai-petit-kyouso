import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { SAMPLE_CLIENT, lookSalon } from "@/lib/lookSample";
import { MyPageView } from "@/components/client/MyPageView";

export default async function LookAccount() {
  const me = await requireSalonUser("SUPPORTER");
  const salon = await lookSalon(me.salonId);
  return <MyPageView base={LOOK_BASE} name={SAMPLE_CLIENT.name} diagnosis={SAMPLE_CLIENT.diagnosis} supporterName={salon.supporterName} registered />;
}
