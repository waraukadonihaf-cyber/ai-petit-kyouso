import type { Event } from "@prisma/client";
import { prisma } from "./db";
import { MAX_EVENT_MIN, splitEvents, type ClientEvents, type EventWithEntries } from "./events";
import { daysAgo, now } from "./time";

const entries = { select: { clientId: true, movedFrom: true } } as const;
/** これより前に始まった予定は、必ず終わっている */
const oldest = () => new Date(now() - MAX_EVENT_MIN * 60_000);

/** 相談者に見せる予定。自分の予約と、ほかの予定に分ける */
export async function clientEvents(salonId: string, clientId: string): Promise<ClientEvents> {
  const events = await prisma.event.findMany({
    where: { salonId, cancelledAt: null, startsAt: { gt: oldest() } },
    include: { entries },
    orderBy: { startsAt: "asc" },
  });
  return splitEvents(events, clientId, new Date());
}

/** 予定1つ。取りやめ・終わった・始まっていて申し込んでいないものは null */
export async function clientEvent(salonId: string, clientId: string, id: string): Promise<{ event: EventWithEntries; joined: boolean } | null> {
  const event = await prisma.event.findFirst({ where: { id, salonId, cancelledAt: null, startsAt: { gt: oldest() } }, include: { entries } });
  if (!event) return null;
  const { mine, others } = splitEvents([event], clientId, new Date());
  return mine.length + others.length > 0 ? { event, joined: mine.length > 0 } : null;
}

/** 申し込んだあとに先生が取りやめて、まだ本人が確かめていない予定 */
export function cancelledEvents(clientId: string) {
  return prisma.event.findMany({
    where: { cancelledAt: { not: null }, startsAt: { gt: daysAgo(7) }, entries: { some: { clientId, cancelSeenAt: null } } },
    orderBy: { startsAt: "asc" },
  });
}

export type EventEdit = Pick<Event, "title" | "startsAt" | "durationMin" | "capacity" | "place" | "note" | "bring" | "memo">;

/**
 * これからの予定を書き直す。日時が変わったら、申し込んだ人に前の日時を残して知らせる。
 * 続けて変えても、本人が知っている日時は最初のまま。もとの日時にもどしたら、知らせも消す。
 */
export async function editEvent(salonId: string, id: string, data: EventEdit): Promise<"ok" | "gone" | "few"> {
  return prisma.$transaction(
    async (tx) => {
      const event = await tx.event.findFirst({
        where: { id, salonId, cancelledAt: null, startsAt: { gt: new Date() } },
        include: { _count: { select: { entries: true } } },
      });
      if (!event) return "gone";
      if (data.capacity > 0 && data.capacity < event._count.entries) return "few";
      await tx.event.update({ where: { id }, data });
      if (event.startsAt.getTime() !== data.startsAt.getTime()) {
        await tx.eventEntry.updateMany({ where: { eventId: id, movedFrom: null }, data: { movedFrom: event.startsAt } });
        await tx.eventEntry.updateMany({ where: { eventId: id, movedFrom: data.startsAt }, data: { movedFrom: null } });
      }
      return "ok";
    },
    { isolationLevel: "Serializable" },
  );
}
