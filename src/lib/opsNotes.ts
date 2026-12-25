// 運営と先生の、短いことばのやりとり
import { prisma } from "./db";
import { NOTE_MAX } from "./opsNoteText";
import { daysAgo } from "./time";

/** 先生のホームに出しておく日数 */
const SHOW_DAYS = 7;
const RECENT = 6;

export type Note = { id: string; fromOps: boolean; body: string; createdAt: Date; readAt: Date | null };

/** 先生のホームに出す、運営からのいちばん新しいひとこと。先生がもう返事をしていれば replied */
export async function noteForHome(salonId: string): Promise<{ body: string; createdAt: Date; replied: boolean } | null> {
  const note = await prisma.opsNote.findFirst({ where: { salonId, fromOps: true, createdAt: { gte: daysAgo(SHOW_DAYS) } }, orderBy: { createdAt: "desc" } });
  if (!note) return null;
  const reply = await prisma.opsNote.findFirst({ where: { salonId, fromOps: false, createdAt: { gt: note.createdAt } }, select: { id: true } });
  return { body: note.body, createdAt: note.createdAt, replied: Boolean(reply) };
}

/** 空なら何もしない */
export async function addNote(salonId: string, authorId: string, fromOps: boolean, text: string): Promise<boolean> {
  const body = text.trim().slice(0, NOTE_MAX);
  if (!body) return false;
  await prisma.$transaction([
    prisma.opsNote.create({ data: { salonId, authorId, fromOps, body } }),
    // 運営がひとこと返したら、先生からの返事は読んだことにする
    ...(fromOps ? [prisma.opsNote.updateMany({ where: { salonId, fromOps: false, readAt: null }, data: { readAt: new Date() } })] : []),
  ]);
  return true;
}

/** 運営の画面に出す、サロンごとの最近のやりとり（新しい順） */
export async function recentNotes(): Promise<(salonId: string) => Note[]> {
  const notes = await prisma.opsNote.findMany({ where: { OR: [{ createdAt: { gte: daysAgo(60) } }, { fromOps: false, readAt: null }] }, orderBy: { createdAt: "desc" } });
  return (salonId) => notes.filter((n) => n.salonId === salonId).slice(0, RECENT);
}

/** 運営がまだ読んでいない、先生からの返事 */
export function unreadFromSupporters() {
  return prisma.opsNote.findMany({
    where: { fromOps: false, readAt: null },
    orderBy: { createdAt: "desc" },
    include: { salon: { select: { name: true, supporterName: true } } },
  });
}
