import { z } from "zod";
import { splitBelief, type BeliefText } from "./beliefText";
import { prisma } from "./db";
import { PERSONA_MAX } from "./persona";

const ExampleText = z.object({ ask: z.string().trim().max(500), reply: z.string().trim().min(1).max(2000), model: z.boolean() });

export const BeliefInputSchema = z.object({
  id: z.string().max(40).default(""),
  title: z.string().trim().min(1).max(100),
  text: z.string().trim().max(2300),
  categoryId: z.string().max(40).nullable().default(null),
  autonomy: z.number().int().min(1).max(3).default(2),
  topic: z.string().max(100).default(""),
  example: ExampleText.nullable().default(null),
});
export type BeliefSave = z.input<typeof BeliefInputSchema>;

/** このサロンの分類だけを使う。消されていれば「どの相談にも」 */
export async function ownCategoryId(salonId: string, id: string | null): Promise<string | null> {
  if (!id) return null;
  return (await prisma.ideaCategory.findFirst({ where: { id, salonId }, select: { id: true } }))?.id ?? null;
}

export const salonCategories = (salonId: string) => prisma.ideaCategory.findMany({ where: { salonId }, orderBy: [{ order: "asc" }, { id: "asc" }], select: { id: true, name: true } });

/** 書いた考え方を保存する。見つからなければ false */
export async function storeBelief(salonId: string, input: BeliefSave): Promise<boolean> {
  const v = BeliefInputSchema.parse(input);
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: salonId }, select: { phase1HoldAll: true } });
  const data = {
    title: v.title,
    ...splitBelief(v.text),
    categoryId: await ownCategoryId(salonId, v.categoryId),
    autonomy: salon.phase1HoldAll && v.autonomy === 3 ? 2 : v.autonomy, // 全件確認の期間は「自動で送る」を選べない
    ...(v.example && { exampleAsk: v.example.ask, exampleReply: v.example.reply, exampleModel: v.example.model }),
  };
  if (!v.id) {
    await prisma.belief.create({ data: { ...data, topic: v.topic, salonId } });
    return true;
  }
  const old = await prisma.belief.findFirst({ where: { id: v.id, salonId } });
  if (!old) return false;
  const changed = old.title !== data.title || old.summary !== data.summary || old.body !== data.body;
  // 中身が変わったら、前の中身で作った例は消す（先生のお手本は残す）
  const drop = changed && !v.example && !old.exampleModel ? { exampleAsk: "", exampleReply: "" } : {};
  await prisma.belief.update({ where: { id: old.id }, data: { ...data, ...drop } });
  if (old.title !== data.title && !(await prisma.belief.findFirst({ where: { salonId, title: old.title }, select: { id: true } }))) {
    // 名前を変えても、使った回数と使われた返事がつながるようにする
    await prisma.$executeRaw`UPDATE "HoldItem" SET "beliefsUsed" = array_replace("beliefsUsed", ${old.title}, ${data.title}) WHERE "salonId" = ${salonId} AND ${old.title} = ANY("beliefsUsed")`;
    await prisma.$executeRaw`UPDATE "HoldItem" SET "beliefsFit" = array_replace("beliefsFit", ${old.title}, ${data.title}) WHERE "salonId" = ${salonId} AND ${old.title} = ANY("beliefsFit")`;
  }
  return true;
}

const Picked = z.array(z.object({ title: z.string().trim().min(1).max(100), summary: z.string().trim().max(300), body: z.string().trim().max(2000) })).min(1).max(8);

/** 資料から見つけて先生が選んだものを、まとめて足す。教材（ideaId）なら、教えた印と分類も付ける */
export async function teachPicked(salonId: string, picked: BeliefText[], ideaId = "") {
  const rows = Picked.parse(picked.map((b) => ({ title: b.title.slice(0, 100), summary: b.summary.slice(0, 300), body: b.body.slice(0, 2000) })));
  const idea = ideaId ? await prisma.idea.findFirst({ where: { id: ideaId, salonId }, select: { id: true, categoryId: true } }) : null;
  await prisma.belief.createMany({ data: rows.map((r) => ({ ...r, salonId, sourceIdeaId: idea?.id, categoryId: idea?.categoryId })) });
}

/** 人格が変わったら、作ってある例は古くなるので消す（先生のお手本は残す） */
export async function dropOldExamples(salonId: string) {
  await prisma.belief.updateMany({ where: { salonId, exampleModel: false, exampleReply: { not: "" } }, data: { exampleAsk: "", exampleReply: "" } });
}

/** 分身の人格を保存する。空でもよい（先生が直した返事に合わせる） */
export async function storePersona(salonId: string, text: string) {
  const persona = text.replace(/\r\n?/g, "\n").trim().slice(0, PERSONA_MAX);
  await prisma.salon.update({ where: { id: salonId }, data: { persona } });
  await dropOldExamples(salonId);
}
