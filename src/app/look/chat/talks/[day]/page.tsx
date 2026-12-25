import { notFound } from "next/navigation";
import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { lookSalon, sampleMessages } from "@/lib/lookSample";
import { talkHeading } from "@/lib/talks";
import { groupTalks } from "@/lib/talkText";
import { TalkDayView } from "@/components/client/TalksView";

export default async function LookTalkDay({ params }: PageProps<"/look/chat/talks/[day]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { day } = await params;
  const talk = groupTalks(sampleMessages()).find((t) => t.day === day);
  if (!talk) notFound();
  return <TalkDayView base={LOOK_BASE} salon={await lookSalon(me.salonId)} talk={{ day, ...talkHeading(talk) }} messages={talk.messages} />;
}
