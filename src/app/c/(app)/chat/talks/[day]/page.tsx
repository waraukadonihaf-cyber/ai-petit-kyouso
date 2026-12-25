import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { withCards } from "@/lib/ideaData";
import { clientTalks, talkHeading } from "@/lib/talks";
import { TalkDayView } from "@/components/client/TalksView";

export default async function TalkDayPage({ params }: PageProps<"/c/chat/talks/[day]">) {
  const me = await requireSalonUser("CLIENT");
  const { day } = await params;
  const talk = (await clientTalks(me.id)).find((t) => t.day === day);
  if (!talk) notFound();
  const [salon, saved, messages] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, include: { photo: { select: { updatedAt: true } } } }),
    prisma.talkSummary.findUnique({ where: { clientId_day: { clientId: me.id, day } } }),
    withCards(me.salonId, talk.messages),
  ]);
  return <TalkDayView base={CLIENT_BASE} salon={salon} talk={{ day, ...talkHeading(talk, saved) }} messages={messages} />;
}
