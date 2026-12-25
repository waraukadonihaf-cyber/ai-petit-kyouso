import type { DraftContext } from "./ai/types";
import { prisma } from "./db";
import { sceneRules } from "./replyStyle";

export type DraftBase = Pick<DraftContext, "supporterName" | "howToCall" | "tone" | "replyLength" | "emoji" | "wordsUse" | "wordsAvoid" | "beliefs" | "scenes">;

/** 分身が返事を書くときの、もと。先生が決めた話し方・場面ごとの返し方・使っている考え方 */
export async function draftBase(salonId: string): Promise<DraftBase> {
  const [salon, beliefs, scenes] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: salonId } }),
    prisma.belief.findMany({ where: { salonId, active: true }, orderBy: { createdAt: "asc" }, include: { category: { select: { name: true } } } }),
    prisma.replyScene.findMany({ where: { salonId }, orderBy: { createdAt: "asc" } }),
  ]);
  const { supporterName, howToCall, tone, replyLength, emoji, wordsUse, wordsAvoid } = salon;
  return {
    ...{ supporterName, howToCall, tone, replyLength, emoji, wordsUse, wordsAvoid },
    beliefs: beliefs.map((b) => ({
      title: b.title,
      summary: b.summary,
      body: b.body,
      autonomy: b.autonomy,
      category: b.category?.name ?? "",
      model: b.exampleModel && b.exampleReply ? { ask: b.exampleAsk, reply: b.exampleReply } : null,
    })),
    scenes: sceneRules(scenes),
  };
}

/** 練習や返事の例で使う、見本の相談者 */
export const SAMPLE_CLIENT: DraftContext["client"] = { name: "さくら", concern: "", goal: "", caution: "", worsenedBefore: false };
