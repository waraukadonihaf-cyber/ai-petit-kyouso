import { Prisma, type Idea } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./db";
import { FILE_MAX_COUNT, PDF, ideaKind, numbered, ideaProblem, readPending, sameContent, youtubeId, type IdeaContent } from "./ideas";
import { THUMB_WORDS_MAX, thumbStyle } from "./thumb";
import { now } from "./time";

/** 先生の画面から届く、書いた内容 */
export const IdeaInputSchema = z.object({
  id: z.string().max(40).default(""),
  kind: z.enum(["TEXT", "VIDEO", "FILE"]),
  title: z.string().max(200),
  link: z.string().max(500).default(""),
  point: z.string().max(1000).default(""),
  body: z.string().max(20000).default(""),
  categoryId: z.string().max(40).nullable().default(null),
  fileIds: z.array(z.string().max(40)).max(20).default([]),
  thumbStyle: z.string().max(20).default(""),
  thumbWords: z.string().max(200).default(""),
  thumbFileId: z.string().max(40).default(""),
  topic: z.string().max(100).default(""),
  beliefId: z.string().max(40).default(""),
});
export type IdeaInput = z.input<typeof IdeaInputSchema>;
type Parsed = z.output<typeof IdeaInputSchema>;

export type StoreResult = { id: string; error?: undefined } | { id?: undefined; error: string };
const GONE = { error: "見つかりませんでした。一覧からもう一度開いてください。" };

export function contentOf(idea: Idea): IdeaContent {
  const { title, videoId, point, body, categoryId, fileIds, thumbStyle, thumbWords, thumbFileId } = idea;
  return { title, videoId, point, body, categoryId, fileIds, thumbStyle, thumbWords, thumbFileId };
}

/** このサロンのカテゴリーだけを残す（消されたカテゴリーなら null） */
async function ownCategory(salonId: string, id: string | null): Promise<string | null> {
  if (!id) return null;
  return (await prisma.ideaCategory.findFirst({ where: { id, salonId }, select: { id: true } }))?.id ?? null;
}

async function toContent(salonId: string, kind: Parsed["kind"], v: Parsed): Promise<IdeaContent> {
  const wanted = [...(kind === "FILE" ? v.fileIds : []), v.thumbFileId].filter(Boolean);
  const files = v.id && wanted.length ? await prisma.ideaFile.findMany({ where: { id: { in: wanted }, ideaId: v.id, salonId }, select: { id: true, mimeType: true } }) : [];
  const own = new Set(files.map((f) => f.id));
  return {
    title: v.title.trim().slice(0, 100),
    videoId: kind === "VIDEO" ? (youtubeId(v.link) ?? "") : "",
    point: kind === "VIDEO" ? v.point.trim().slice(0, 300) : "",
    body: v.body.trim().slice(0, 10000),
    categoryId: await ownCategory(salonId, v.categoryId),
    fileIds: kind === "FILE" ? [...new Set(v.fileIds)].filter((id) => own.has(id)).slice(0, FILE_MAX_COUNT) : [],
    thumbStyle: thumbStyle(v.thumbStyle),
    thumbWords: v.thumbWords.trim().slice(0, THUMB_WORDS_MAX),
    thumbFileId: files.some((f) => f.id === v.thumbFileId && f.mimeType !== PDF) ? v.thumbFileId : "",
  };
}

const find = (salonId: string, id: string) => prisma.idea.findFirst({ where: { id, salonId } });

/** 外したファイルを消す。いま送っている途中のものを消さないよう、10分たったものだけ */
async function dropUnusedFiles(ideaId: string) {
  const idea = await prisma.idea.findUnique({ where: { id: ideaId } });
  if (!idea) return;
  const pending = readPending(idea.pending);
  const used = [...idea.fileIds, idea.thumbFileId, ...(pending ? [...pending.fileIds, pending.thumbFileId] : [])];
  await prisma.ideaFile.deleteMany({ where: { ideaId, id: { notIn: used }, createdAt: { lt: new Date(now() - 10 * 60 * 1000) } } });
}

/** 書いたところまで保存する。見せているものは「直しかけ」に入れ、相談者の画面は変えない */
export async function saveIdeaContent(salonId: string, input: IdeaInput): Promise<StoreResult> {
  const v = IdeaInputSchema.parse(input);
  if (!v.id) {
    const belief = v.beliefId ? await prisma.belief.findFirst({ where: { id: v.beliefId, salonId }, select: { id: true } }) : null;
    const data = await toContent(salonId, v.kind, v);
    return { id: (await prisma.idea.create({ data: { ...data, salonId, kind: v.kind, topic: v.topic, beliefId: belief?.id } })).id };
  }
  const idea = await find(salonId, v.id);
  if (!idea) return GONE;
  const next = await toContent(salonId, ideaKind(idea.kind), v);
  await prisma.idea.update({
    where: { id: idea.id },
    data: idea.publishedAt ? { pending: sameContent(next, contentOf(idea)) ? Prisma.DbNull : next } : next,
  });
  return { id: idea.id };
}

/** 相談者に見せる。見せているものなら、直した内容に入れかえる */
export async function publishIdeaContent(salonId: string, input: IdeaInput): Promise<StoreResult> {
  const v = IdeaInputSchema.parse(input);
  const existing = v.id ? await find(salonId, v.id) : null;
  if (v.id && !existing) return GONE;
  const kind = existing ? ideaKind(existing.kind) : v.kind;
  const problem = ideaProblem(kind, await toContent(salonId, kind, v));
  if (problem) return { error: problem };
  const saved = await saveIdeaContent(salonId, v);
  if (saved.error !== undefined) return saved;
  const data = await toContent(salonId, kind, { ...v, id: saved.id });
  // はじめて見せるものは、読む順番のいちばん最後に入れる
  const shown = existing?.publishedAt ? {} : { publishedAt: new Date(), order: (await lastOrder(salonId)) + 1 };
  await prisma.idea.update({ where: { id: saved.id }, data: { ...data, ...shown, pending: Prisma.DbNull } });
  await dropUnusedFiles(saved.id);
  return saved;
}

/** 直しかけを捨てて、見せている内容のままにする */
export async function discardPending(salonId: string, id: string) {
  await prisma.idea.updateMany({ where: { id, salonId, publishedAt: { not: null } }, data: { pending: Prisma.DbNull } });
  if (await find(salonId, id)) await dropUnusedFiles(id);
}

/** 見せるのをやめて、下書きに戻す。直しかけがあれば、それを下書きの中身にする */
export async function unpublishIdea(salonId: string, id: string) {
  const idea = await find(salonId, id);
  if (!idea?.publishedAt) return;
  const pending = readPending(idea.pending);
  const data = pending ? { ...pending, categoryId: await ownCategory(salonId, pending.categoryId) } : {};
  await prisma.idea.update({ where: { id }, data: { ...data, pending: Prisma.DbNull, publishedAt: null } });
}

async function lastOrder(salonId: string): Promise<number> {
  return (await prisma.idea.aggregate({ where: { salonId, publishedAt: { not: null } }, _max: { order: true } }))._max.order ?? 0;
}

/** 読む順番を入れかえる。その間に増えたものがあれば、うしろに残す */
export async function saveIdeaOrder(salonId: string, ids: string[]) {
  const live = numbered(await prisma.idea.findMany({ where: { salonId, publishedAt: { not: null } }, select: { id: true, order: true } })).map((i) => i.id);
  const wanted = [...new Set(ids)].filter((id) => live.includes(id));
  const next = [...wanted, ...live.filter((id) => !wanted.includes(id))];
  await prisma.$transaction(next.map((id, i) => prisma.idea.updateMany({ where: { id, salonId }, data: { order: i + 1 } })));
}

/** 相談者が開いた。人数を数えるために、1人1回だけ残す（また見たら日時を新しくする） */
export async function recordView(client: { id: string; salonId: string }, ideaId: string, talked = false) {
  const idea = await prisma.idea.findFirst({ where: { id: ideaId, salonId: client.salonId, publishedAt: { not: null } }, select: { id: true } });
  if (!idea) return;
  const at = new Date();
  const seen = { lastAt: at, ...(talked ? { talkedAt: at } : {}) };
  await prisma.ideaView.upsert({
    where: { ideaId_clientId: { ideaId, clientId: client.id } },
    create: { ideaId, clientId: client.id, ...seen },
    update: seen,
  });
}

// ---- カテゴリー ----

export const CATEGORY_MAX = 20;
export const CATEGORY_NAME_MAX = 12;
export const DEFAULT_CATEGORIES = ["夫婦", "家族・義実家", "仕事", "自分の気持ち"];

/** 新しく作る。同じ名前があれば、それを返す */
export async function addCategory(salonId: string, rawName: string): Promise<{ id: string; name: string } | null> {
  const name = rawName.trim().slice(0, CATEGORY_NAME_MAX);
  if (!name) return null;
  const all = await prisma.ideaCategory.findMany({ where: { salonId }, orderBy: { order: "asc" } });
  const same = all.find((c) => c.name === name);
  if (same) return same;
  if (all.length >= CATEGORY_MAX) return null;
  return prisma.ideaCategory.create({ data: { salonId, name, order: (all.at(-1)?.order ?? -1) + 1 } });
}

/** ひとつ上へ動かす */
export async function moveCategoryUp(salonId: string, id: string) {
  const ids = (await prisma.ideaCategory.findMany({ where: { salonId }, orderBy: [{ order: "asc" }, { id: "asc" }], select: { id: true } })).map((c) => c.id);
  const i = ids.indexOf(id);
  if (i < 1) return;
  [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]];
  await prisma.$transaction(ids.map((cid, order) => prisma.ideaCategory.update({ where: { id: cid }, data: { order } })));
}
