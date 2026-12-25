import { aiEnabled } from "./ai";
import { claudeFindBeliefs, type FoundBelief } from "./ai/teach";
import { roughBelief } from "./beliefText";
import { prisma } from "./db";
import { toShown } from "./ideaData";
import { ideaKind, ideaProblem } from "./ideas";

/** 倉庫（先生の考え方）の資料のうち、分身に教えられるもの。まだ教えていないものが先、その中では新しい順 */
export async function teachableIdeas(salonId: string) {
  const rows = await prisma.idea.findMany({ where: { salonId }, include: { _count: { select: { taught: true } } }, orderBy: { updatedAt: "desc" } });
  const ideas = await toShown(rows.filter((i) => !ideaProblem(ideaKind(i.kind), i)));
  // 分身の考え方をもとに書いた文章（beliefId あり）は、分身がもう知っている
  return ideas.map((i) => ({ ...i, taught: i._count.taught > 0 || i.beliefId !== null })).sort((a, b) => Number(a.taught) - Number(b.taught));
}

export type FoundInIdea = { found: FoundBelief[]; byAi: boolean; skipped: number; error?: undefined } | { found?: undefined; error: string };

/** AIに一度に渡せる大きさ（送るときに約1.3倍になるので、余裕を見る） */
const READ_MAX_BYTES = 20 * 1024 * 1024;

/** 倉庫の資料1つから、考え方の候補を見つける。AIが使えないときは、先生の文章をそのまま1つの候補にする */
export async function findBeliefsInIdea(salonId: string, id: string): Promise<FoundInIdea> {
  const idea = await prisma.idea.findFirst({ where: { id, salonId } });
  if (!idea) return { error: "見つかりませんでした。画面を開き直してください。" };
  const words = [idea.point, idea.body].map((t) => t.trim()).filter(Boolean).join("\n\n");
  const video = ideaKind(idea.kind) === "VIDEO";
  if (video && !words) return { error: "動画の中身は読めないので、説明の文章から見つけます。「先生の考え方」で、この動画に説明を書いてからお試しください。" };

  if (!aiEnabled()) {
    if (!words) return { error: "PDFや写真を読むには、本物のAIをつなぐ必要があります。" };
    const rough = roughBelief(words, idea.title);
    return { found: [{ title: idea.title.slice(0, 100), summary: rough.summary, body: rough.body.slice(0, 2000), page: 0 }], byAi: false, skipped: 0 };
  }

  const info = idea.fileIds.length ? await prisma.ideaFile.findMany({ where: { id: { in: idea.fileIds }, salonId }, select: { id: true, size: true } }) : [];
  const ids: string[] = [];
  let bytes = 0;
  for (const fileId of idea.fileIds) {
    const size = info.find((f) => f.id === fileId)?.size;
    if (size === undefined || bytes + size > READ_MAX_BYTES) continue;
    bytes += size;
    ids.push(fileId);
  }
  const rows = ids.length ? await prisma.ideaFile.findMany({ where: { id: { in: ids } }, select: { id: true, mimeType: true, data: true } }) : [];
  try {
    const files = ids.flatMap((i) => rows.find((r) => r.id === i) ?? []);
    const found = await claudeFindBeliefs(files, `${idea.title}\n\n${words}`);
    if (!found?.length) return { error: "この資料からは、考え方を見つけられませんでした。別の資料でお試しください。" };
    return { found, byAi: true, skipped: info.length - ids.length };
  } catch (err) {
    console.error("[teach] 倉庫の資料を読めませんでした", err);
    return { error: "資料を読めませんでした。少し待って、もう一度お試しください。" };
  }
}
