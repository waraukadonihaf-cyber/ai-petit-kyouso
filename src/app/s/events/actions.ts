"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { EVENT_KINDS, parseJstLocal } from "@/lib/platform";

const s = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);
const int = (fd: FormData, k: string, min: number, max: number, def: number) => {
  const n = Number(fd.get(k));
  return Number.isInteger(n) && n >= min && n <= max ? n : def;
};

export type NewEventState = { error?: string; typed?: Record<string, string> };

export async function createEvent(_prev: NewEventState, fd: FormData): Promise<NewEventState> {
  const me = await requireSalonUser("SUPPORTER");
  const kind = s(fd, "kind", 20) in EVENT_KINDS ? s(fd, "kind", 20) : "ROUNDTABLE";
  const startsAt = parseJstLocal(s(fd, "startsAt", 20));
  const title = s(fd, "title", 100) || (kind === "SESSION" ? "個別セッション" : "オンライン座談会");
  if (!startsAt || startsAt.getTime() < Date.now()) {
    const keys = ["kind", "title", "startsAt", "durationMin", "capacity", "place", "note", "bring"];
    return { error: "日時を、これから先の日時で入れてください。", typed: Object.fromEntries(keys.map((k) => [k, s(fd, k, 2000)])) };
  }
  await prisma.event.create({
    data: {
      salonId: me.salonId,
      kind,
      title,
      startsAt,
      durationMin: int(fd, "durationMin", 10, 600, 60),
      capacity: int(fd, "capacity", 0, 1000, kind === "SESSION" ? 1 : 0),
      place: s(fd, "place", 500),
      note: s(fd, "note", 2000),
      bring: s(fd, "bring", 500),
    },
  });
  revalidatePath("/s/events");
  redirect("/s/events?saved=1");
}

/** 内容・持ち物・自分用のメモを書き直す。終わった予定は、メモだけ直せる */
export async function saveEventNotes(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  const id = s(fd, "id", 40);
  const memo = s(fd, "memo", 4000);
  const where = { id, salonId: me.salonId, cancelledAt: null };
  const upcoming = await prisma.event.updateMany({
    where: { ...where, startsAt: { gt: new Date() } },
    data: { note: s(fd, "note", 2000), bring: s(fd, "bring", 500), memo },
  });
  if (upcoming.count === 0) await prisma.event.updateMany({ where, data: { memo } });
  revalidatePath("/s/events");
  redirect("/s/events?saved=notes");
}

/** 予定の画面を開いたら、申し込みのお知らせを「見た」にする */
export async function markEntriesSeen() {
  const me = await requireSalonUser("SUPPORTER");
  const eventsSeenAt = new Date();
  await prisma.notifySetting.upsert({ where: { userId: me.id }, create: { userId: me.id, eventsSeenAt }, update: { eventsSeenAt } });
}

export async function cancelEvent(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.event.updateMany({
    where: { id: s(fd, "id", 40), salonId: me.salonId, cancelledAt: null },
    data: { cancelledAt: new Date() },
  });
  revalidatePath("/s/events");
}
