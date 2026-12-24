import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { PDF, ideaKind, listOrder, pickForToday, type IdeaContent, type ShownFile, type ShownIdea } from "./ideas";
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

type Row = { id: string; kind: string } & Pick<IdeaContent, "title" | "videoId" | "point" | "body" | "fileIds">;

/** 画面に出す形にする。資料には、ファイルの情報を付ける */
export async function toShown<T extends Row>(rows: T[]): Promise<(T & ShownIdea)[]> {
  const ids = rows.flatMap((r) => r.fileIds);
  const files = ids.length ? await fileInfo({ id: { in: ids } }) : new Map<string, ShownFile>();
  return rows.map((r) => ({ ...r, kind: ideaKind(r.kind), files: r.fileIds.flatMap((id) => files.get(id) ?? []) }));
}

/** 相談者に見えているもの。一覧の並び順 */
export async function publishedIdeas(salonId: string) {
  const rows = await prisma.idea.findMany({
    where: { salonId, publishedAt: { not: null } },
    include: { category: { select: { id: true, name: true, order: true } } },
  });
  return toShown(listOrder(rows));
}

/** 相談者のホームに出す1つ */
export async function ideaForToday(salonId: string): Promise<ShownIdea | null> {
  const rows = await prisma.idea.findMany({ where: { salonId, publishedAt: { not: null } }, orderBy: { publishedAt: "desc" } });
  const idea = pickForToday(rows, jstDay(new Date()));
  return idea ? (await toShown([idea]))[0] : null;
}

/** 相談者に見えている1つ */
export async function publishedIdea(salonId: string, id: string) {
  const row = await prisma.idea.findFirst({
    where: { id, salonId, publishedAt: { not: null } },
    include: { salon: { select: { supporterName: true } } },
  });
  return row ? (await toShown([row]))[0] : null;
}
