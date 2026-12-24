import { notFound } from "next/navigation";
import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { isReply, lookSalon, sampleMessages } from "@/lib/lookSample";
import { jstDay } from "@/lib/platform";
import { DayView } from "@/components/client/DayView";

export default async function LookDay({ params }: PageProps<"/look/records/[day]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { day } = await params;
  const messages = sampleMessages().filter((m) => isReply(m) && jstDay(m.createdAt) === day);
  if (messages.length === 0) notFound();
  return <DayView base={LOOK_BASE} day={day} salon={await lookSalon(me.salonId)} messages={messages} digest={null} />;
}
