import { prisma } from "@/lib/db";
import { serverTranscription } from "@/lib/transcribe";
import { DEFAULT_WORD } from "@/lib/platform";

/** 書く画面で、どの投稿にも共通して使うもの */
export async function editorData(salonId: string) {
  const [salon, categories, clients, liveCount] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: salonId }, select: { supporterName: true, dailyWord: true } }),
    prisma.ideaCategory.findMany({ where: { salonId }, orderBy: [{ order: "asc" }, { id: "asc" }], select: { id: true, name: true } }),
    prisma.user.count({ where: { salonId, role: "CLIENT" } }),
    prisma.idea.count({ where: { salonId, publishedAt: { not: null } } }),
  ]);
  return { by: salon.supporterName, dailyWord: salon.dailyWord || DEFAULT_WORD, categories, clients, nextNo: liveCount + 1, serverTranscription: serverTranscription() };
}
