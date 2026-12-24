import { prisma } from "./db";
import { daysAgo } from "./time";

/** 先生がまだ見ていない、これからの予定への申し込み。予定の画面を開くと消える */
export async function newEntries(salonId: string, userId: string) {
  const setting = await prisma.notifySetting.findUnique({ where: { userId }, select: { eventsSeenAt: true } });
  return prisma.eventEntry.findMany({
    where: {
      createdAt: { gt: setting?.eventsSeenAt ?? daysAgo(14) },
      event: { salonId, cancelledAt: null, startsAt: { gt: new Date() } },
    },
    include: { client: { select: { name: true } }, event: { select: { title: true, startsAt: true } } },
    orderBy: { createdAt: "desc" },
  });
}
