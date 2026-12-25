import { prisma } from "./db";
import { LEFT_OPEN, median, timeParts } from "./growth";
import { ENOUGH, usualSpeed, withinDayRate } from "./replySpeed";
import { daysAgo, now } from "./time";

/** この7日の、先生の支えた数字。日数をそろえてくらべるため、週の区切りではなく「この7日」と「その前の7日」で数える */
export type Support = {
  people: number; // 返事を届けた相談者の数
  before: number; // その前の7日
  withinDay: number | null; // 24時間以内に返せた割合。相談が少なければ null
  each: string | null; // 1通にかかった時間（例：2.5分）。少なければ null
};

/** サロンごとの数字。salonId を渡せば、そのサロンだけ */
export async function supportBySalon(salonId?: string): Promise<(id: string) => Support> {
  const at = now();
  const week = { gte: daysAgo(7) };
  const people = (createdAt: { gte: Date; lt?: Date }) =>
    prisma.message.groupBy({ by: ["salonId", "clientId"], where: { salonId, sender: "SUPPORTER", createdAt } });
  const [recent, earlier, asked, logs] = await Promise.all([
    people(week),
    people({ gte: daysAgo(14), lt: daysAgo(7) }),
    prisma.holdItem.findMany({ where: { salonId, createdAt: week }, select: { salonId: true, createdAt: true, resolvedAt: true } }),
    prisma.approvalLog.findMany({ where: { salonId, createdAt: week, durationSec: { gt: 0, lte: LEFT_OPEN } }, select: { salonId: true, durationSec: true } }),
  ]);
  return (id) => {
    const mine = <T extends { salonId: string }>(list: T[]) => list.filter((x) => x.salonId === id);
    const secs = mine(logs).map((l) => l.durationSec!);
    return {
      people: mine(recent).length,
      before: mine(earlier).length,
      withinDay: withinDayRate(mine(asked), at),
      each: secs.length < ENOUGH ? null : timeParts(median(secs)).join(""),
    };
  };
}

/**
 * 返事を待っている相談者に見せる目安（例：半日）。
 * この人がもう目安より長く待っているときは、かえってつらくなるので null
 */
export async function usualReply(salonId: string, waitingSince?: Date): Promise<string | null> {
  const asked = await prisma.holdItem.findMany({
    where: { salonId, createdAt: { gte: daysAgo(30) } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { createdAt: true, resolvedAt: true },
  });
  const at = now();
  const usual = usualSpeed(asked, at);
  return usual && (!waitingSince || at - waitingSince.getTime() < usual.ms) ? usual.label : null;
}
