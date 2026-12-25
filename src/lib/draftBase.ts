import type { DraftContext } from "./ai/types";
import { prisma } from "./db";
import { personaOf } from "./persona";

export type DraftBase = Pick<DraftContext, "supporterName" | "persona" | "beliefs">;

/** 分身が返事を書くときの、もと。先生が決めた人格と、使っている考え方 */
export async function draftBase(salonId: string): Promise<DraftBase> {
  const [salon, beliefs, scenes] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: salonId } }),
    prisma.belief.findMany({ where: { salonId, active: true }, orderBy: { createdAt: "asc" }, include: { category: { select: { name: true } } } }),
    prisma.replyScene.findMany({ where: { salonId }, orderBy: { createdAt: "asc" } }),
  ]);
  return {
    supporterName: salon.supporterName,
    persona: personaOf(salon, scenes),
    beliefs: beliefs.map((b) => ({
      title: b.title,
      summary: b.summary,
      body: b.body,
      autonomy: b.autonomy,
      category: b.category?.name ?? "",
      model: b.exampleModel && b.exampleReply ? { ask: b.exampleAsk, reply: b.exampleReply } : null,
    })),
  };
}

/** 練習や返事の例で使う、見本の相談者 */
export const SAMPLE_CLIENT: DraftContext["client"] = { name: "さくら", concern: "", goal: "", caution: "", worsenedBefore: false };
