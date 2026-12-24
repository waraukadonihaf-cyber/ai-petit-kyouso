import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { wordMessages } from "@/lib/digest";
import { ideaForToday } from "@/lib/ideaData";
import { jstDay } from "@/lib/platform";
import { daysAgo } from "@/lib/time";
import { HomeView } from "@/components/client/HomeView";

export default async function ClientHome({ searchParams }: PageProps<"/c">) {
  const me = await requireSalonUser("CLIENT");
  const sp = await searchParams;
  const today = jstDay(new Date());
  const [salon, pending, lastReply, works, events, todayMessages, todayDigest, idea] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, include: { photo: { select: { updatedAt: true } } } }),
    prisma.holdItem.count({ where: { clientId: me.id, status: "PENDING" } }),
    prisma.message.findFirst({
      where: { clientId: me.id, sender: { in: ["SUPPORTER", "AI"] } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.workEntry.findMany({
      where: { clientId: me.id, createdAt: { gte: daysAgo(60) } },
      orderBy: { day: "desc" },
    }),
    prisma.event.findMany({
      where: { salonId: me.salonId, cancelledAt: null, startsAt: { gt: new Date() } },
      include: { entries: { select: { clientId: true } } },
      orderBy: { startsAt: "asc" },
      take: 2,
    }),
    wordMessages(me.id, { day: today }),
    prisma.dailyDigest.findUnique({ where: { clientId_day: { clientId: me.id, day: today } } }),
    ideaForToday(me.salonId),
  ]);

  return (
    <HomeView
      base={CLIENT_BASE}
      me={me}
      salon={salon}
      pending={pending}
      lastReply={lastReply}
      works={works}
      events={events}
      todayMessages={todayMessages}
      todayDigest={todayDigest}
      idea={idea}
      sp={sp}
    />
  );
}
