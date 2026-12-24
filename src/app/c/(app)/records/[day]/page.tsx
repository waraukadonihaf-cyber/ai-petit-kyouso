import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { dayWords, refreshDigestLater, wordMessages } from "@/lib/digest";
import { DayView } from "@/components/client/DayView";

export default async function DayPage({ params }: PageProps<"/c/records/[day]">) {
  const me = await requireSalonUser("CLIENT");
  const { day } = await params;
  const messages = await wordMessages(me.id, { day });
  if (messages.length === 0) notFound();
  const [salon, digest] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.dailyDigest.findUnique({ where: { clientId_day: { clientId: me.id, day } } }),
  ]);
  if (!dayWords(messages, digest).fresh) refreshDigestLater(me.id, day);
  return <DayView base={CLIENT_BASE} day={day} salon={salon} messages={messages} digest={digest} />;
}
