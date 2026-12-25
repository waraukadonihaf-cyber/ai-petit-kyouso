"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { addSession, editEvent } from "@/lib/eventData";
import { parseJstLocal } from "@/lib/platform";

const s = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);
const int = (fd: FormData, k: string, min: number, max: number, def: number) => {
  const n = Number(fd.get(k));
  return Number.isInteger(n) && n >= min && n <= max ? n : def;
};

export type EventFormState = { error?: string; typed?: Record<string, string>; done?: boolean };

const DATE_ERROR = "日時を、これから先の日時で入れてください。";
const FIELDS = ["kind", "title", "startsAt", "durationMin", "capacity", "place", "note", "bring", "memo"];
/** 直してもらうときに、書いたものを残す */
const retry = (fd: FormData, error: string): EventFormState => ({ error, typed: Object.fromEntries(FIELDS.map((k) => [k, s(fd, k, 4000)])) });

/** 入力欄から読む。日時が正しくないか、過ぎていたら null */
function readEvent(fd: FormData, kind: string) {
  const startsAt = parseJstLocal(s(fd, "startsAt", 20));
  if (!startsAt || startsAt.getTime() < Date.now()) return null;
  return {
    title: s(fd, "title", 100) || (kind === "SESSION" ? "個別セッション" : "オンライン座談会"),
    startsAt,
    durationMin: int(fd, "durationMin", 10, 600, 60),
    capacity: int(fd, "capacity", 0, 1000, kind === "SESSION" ? 1 : 0),
    place: s(fd, "place", 500),
    note: s(fd, "note", 2000),
    bring: s(fd, "bring", 500),
  };
}

/** 個別セッションを入れる。選んだ相談者だけに見える */
export async function createSession(_prev: EventFormState, fd: FormData): Promise<EventFormState> {
  const me = await requireSalonUser("SUPPORTER");
  const data = readEvent(fd, "SESSION");
  if (!data) return retry(fd, DATE_ERROR);
  const { startsAt, durationMin, place, note, bring } = data;
  let added: boolean;
  try {
    added = await addSession(me.salonId, s(fd, "clientId", 40), { startsAt, durationMin, place, note, bring });
  } catch (err) {
    console.error("[createSession]", err);
    return retry(fd, "入れられませんでした。もう一度お試しください。");
  }
  if (!added) return retry(fd, "だれと会うかを選んでください。");
  revalidatePath("/s", "layout");
  if (fd.get("stay") === "1") return { done: true };
  redirect("/s/events?saved=1");
}

/** 座談会を出す。いまは画面に入口を出していない */
export async function createEvent(_prev: EventFormState, fd: FormData): Promise<EventFormState> {
  const me = await requireSalonUser("SUPPORTER");
  const kind = "ROUNDTABLE";
  const data = readEvent(fd, kind);
  if (!data) return retry(fd, DATE_ERROR);
  await prisma.event.create({ data: { salonId: me.salonId, kind, ...data } });
  revalidatePath("/s/events");
  redirect("/s/events?saved=1");
}

/** これからの予定を直す。日時を変えると、申し込んだ人の画面に知らせが出る */
export async function updateEvent(_prev: EventFormState, fd: FormData): Promise<EventFormState> {
  const me = await requireSalonUser("SUPPORTER");
  const data = readEvent(fd, s(fd, "kind", 20));
  if (!data) return retry(fd, DATE_ERROR);
  let result: Awaited<ReturnType<typeof editEvent>>;
  try {
    result = await editEvent(me.salonId, s(fd, "id", 40), { ...data, memo: s(fd, "memo", 4000) });
  } catch (err) {
    console.error("[updateEvent]", err);
    return retry(fd, "保存できませんでした。もう一度「保存する」を押してください。");
  }
  if (result === "few") return retry(fd, "定員を、もう申し込んでいる人数より少なくはできません。");
  if (result === "gone") return retry(fd, "この予定は、始まったか、取りやめになっています。");
  revalidatePath("/s/events");
  redirect("/s/events?saved=notes");
}

/** 終わった予定の、ふりかえりを書く */
export async function saveEventMemo(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.event.updateMany({ where: { id: s(fd, "id", 40), salonId: me.salonId, cancelledAt: null }, data: { memo: s(fd, "memo", 4000) } });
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
  redirect("/s/events");
}
