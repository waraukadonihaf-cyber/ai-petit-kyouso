import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { PDF, ideaKind, numbered, pickForToday, type IdeaContent, type ShownFile, type ShownIdea } from "./ideas";
import type { ThumbSource } from "./thumb";
import { jstDay } from "./platform";

const FILE_INFO = { id: true, name: true, mimeType: true, pages: true } as const;

/** ファイルの中身は重いので、名前などの情報だけを読む */
async function fileInfo(where: Prisma.IdeaFileWhereInput): Promise<Map<string, ShownFile>> {
  const [files, covers] = await Promise.all([
    prisma.ideaFile.findMany({ where, select: FILE_INFO }),
    prisma.ideaFile.findMany({ where: { AND: [where, { cover: { not: null } }] }, select: { id: true } }),
  ]);
  const withCover = new Set(covers.map((c) => c.id));
  return new Map(files.map((f) => [f.id, { ...f, hasCover: f.mimeType !== PDF || withCover.has(f.id) }]));
}

type Row = { id: string; kind: string } & Pick<IdeaContent, "title" | "videoId" | "point" | "body" | "fileIds" | "thumbStyle" | "thumbWords" | "thumbFileId">;

/** 画面に出す形にする。資料には、ファイルの情報を付ける */
export async function toShown<T extends Row>(rows: T[]): Promise<(T & ShownIdea)[]> {
  const ids = rows.flatMap((r) => r.fileIds);
  const files = ids.length ? await fileInfo({ id: { in: ids } }) : new Map<string, ShownFile>();
  return rows.map((r) => ({ ...r, kind: ideaKind(r.kind), files: r.fileIds.flatMap((id) => files.get(id) ?? []) }));
}

/** 相談者に見えているもの。読む順番に、番号を付けて */
export async function publishedIdeas(salonId: string) {
  const rows = await prisma.idea.findMany({
    where: { salonId, publishedAt: { not: null } },
    include: { category: { select: { id: true, name: true, order: true } } },
  });
  return toShown(numbered(rows));
}

/** 相談者のホームに出す1つ */
export async function ideaForToday(salonId: string): Promise<ShownIdea | null> {
  const rows = await prisma.idea.findMany({ where: { salonId, publishedAt: { not: null } }, orderBy: { publishedAt: "desc" } });
  const idea = pickForToday(rows, jstDay(new Date()));
  return idea ? (await toShown([idea]))[0] : null;
}

export type PublishedIdea = Awaited<ReturnType<typeof publishedIdeas>>[number];

/** 相談者に見えている1つと、順番で次のもの */
export async function publishedIdea(salonId: string, id: string) {
  const all = await publishedIdeas(salonId);
  const i = all.findIndex((x) => x.id === id);
  if (i < 0) return null;
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: salonId }, select: { supporterName: true } });
  return { idea: all[i], next: all[i + 1] ?? null, by: salon.supporterName };
}

/** サムネイル・番号・タイトルだけの、小さな1つ分（本文はのぞく） */
export type IdeaCard = ThumbSource & { id: string; no: number; category: string };

export function toCard(i: PublishedIdea): IdeaCard {
  const { id, no, kind, title, videoId, files, thumbStyle, thumbWords, thumbFileId } = i;
  return { id, no, kind, title, videoId, files, thumbStyle, thumbWords, thumbFileId, category: i.category?.name ?? "" };
}

/** 先生が返事に添えられるもの */
export const attachableIdeas = async (salonId: string) => (await publishedIdeas(salonId)).map(toCard);

/** 返事に添える考え方のIDを確かめる。相談者に見えていないものなら null（添えずに送る） */
export async function attachId(salonId: string, id: string | undefined): Promise<string | null> {
  if (!id) return null;
  return (await prisma.idea.findFirst({ where: { id, salonId, publishedAt: { not: null } }, select: { id: true } }))?.id ?? null;
}

/** やりとりに、添えた考え方のカードを付ける。いまは見せていないものは付けない */
export async function withCards<T extends { ideaId: string | null }>(salonId: string, messages: T[]): Promise<(T & { card: IdeaCard | null })[]> {
  const cards = messages.some((m) => m.ideaId) ? new Map((await attachableIdeas(salonId)).map((c) => [c.id, c])) : new Map<string, IdeaCard>();
  return messages.map((m) => ({ ...m, card: (m.ideaId && cards.get(m.ideaId)) || null }));
}
