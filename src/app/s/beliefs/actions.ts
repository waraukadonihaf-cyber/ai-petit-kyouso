"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { aiEnabled, generateDraft } from "@/lib/ai";
import { claudeOrganize } from "@/lib/ai/teach";
import { makeExample, type Example } from "@/lib/ai/example";
import { BeliefInputSchema, ownCategoryId, storeBelief, storePersona, teachPicked, type BeliefSave } from "@/lib/beliefStore";
import { beliefFull, roughBelief, splitBelief, type BeliefText } from "@/lib/beliefText";
import { findBeliefsInIdea, type FoundInIdea } from "@/lib/teachIdea";
import { SAMPLE_CLIENT, draftBase } from "@/lib/draftBase";
import { PERSONA_MAX, SAMPLE_ASK } from "@/lib/persona";
import { findDangerKeyword, getSafety } from "@/lib/safety";

const s = (fd: FormData, k: string, max = 2000) => String(fd.get(k) ?? "").trim().slice(0, max);

/** 先生の答えを整理する。AIが使えないときは、話した言葉をそのまま入れて返す（保存はしない） */
export async function organizeAnswer(answer: string, topic: string): Promise<BeliefText & { byAi: boolean }> {
  await requireSalonUser("SUPPORTER");
  const text = String(answer).trim().slice(0, 4000);
  const about = String(topic).slice(0, 100);
  if (aiEnabled()) {
    try {
      const made = await claudeOrganize(text, about);
      if (made?.title.trim()) return { ...made, byAi: true };
    } catch (err) {
      console.error("[teach] 答えを整理できませんでした", err);
    }
  }
  return { ...roughBelief(text, about), byAi: false };
}

const GONE = "見つかりませんでした。画面を開き直してください。";

/** 書いた考え方を保存する（新しく足す・直す）。うまくいかなければ error を返す */
export async function saveBelief(input: BeliefSave): Promise<{ error?: string }> {
  const me = await requireSalonUser("SUPPORTER");
  const v = BeliefInputSchema.safeParse(input);
  if (!v.success) return { error: "考え方を、短く書いてください。" };
  if (!(await storeBelief(me.salonId, v.data))) return { error: GONE };
  revalidatePath("/s/beliefs", "layout");
  return {};
}

/** 話したり資料を使ったりして、まとめたものを教える */
export async function addBelief(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  const title = s(fd, "title", 100);
  if (!title) return;
  await storeBelief(me.salonId, {
    title,
    text: beliefFull({ summary: s(fd, "summary", 300).replace(/\s*\n\s*/g, " "), body: s(fd, "body") }),
    categoryId: s(fd, "categoryId", 40) || null,
    autonomy: Number(fd.get("autonomy")) || 2,
    topic: s(fd, "topic", 100),
  });
  redirect("/s/beliefs/list?saved=taught");
}

/** 使うのを止める・また使う */
export async function setBeliefActive(id: string, active: boolean) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.belief.updateMany({ where: { id: String(id), salonId: me.salonId }, data: { active: active === true } });
  revalidatePath("/s/beliefs", "layout");
}

export async function removeBelief(id: string) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.belief.deleteMany({ where: { id: String(id), salonId: me.salonId } });
  revalidatePath("/s/beliefs", "layout");
}

export type ExampleResult = { example: Example; byAi: boolean; error?: undefined } | { example?: undefined; error: string };
const NO_EXAMPLE = "例を作れませんでした。少し待って、もう一度お試しください。";

/** 書いているとちゅうの考え方で、返事の例を作る。保存はしない */
export async function previewExample(input: { id: string; title: string; text: string; categoryId: string | null }, before = ""): Promise<ExampleResult> {
  const me = await requireSalonUser("SUPPORTER");
  const v = BeliefInputSchema.safeParse(input);
  if (!v.success) return { error: "先に、考え方を短く書いてください。" };
  const [base, old, categoryId] = await Promise.all([
    draftBase(me.salonId),
    v.data.id ? prisma.belief.findFirst({ where: { id: v.data.id, salonId: me.salonId }, select: { title: true } }) : null,
    ownCategoryId(me.salonId, v.data.categoryId),
  ]);
  const category = categoryId ? await prisma.ideaCategory.findUnique({ where: { id: categoryId }, select: { name: true } }) : null;
  const { title } = v.data;
  const others = base.beliefs.filter((b) => b.title !== title && b.title !== old?.title);
  const draft = { title, ...splitBelief(v.data.text), autonomy: 2, category: category?.name ?? "", model: null };
  try {
    const example = await makeExample({ ...base, beliefs: [...others, draft] }, title, String(before).slice(0, 500));
    return example ? { example, byAi: aiEnabled() } : { error: NO_EXAMPLE };
  } catch (err) {
    console.error("[example] 返事の例を作れませんでした", err);
    return { error: NO_EXAMPLE };
  }
}

/** 一覧の考え方の、返事の例を作る。本物のAIの例だけを残し、先生のお手本は書きかえない */
export async function beliefExample(id: string, before = ""): Promise<ExampleResult> {
  const me = await requireSalonUser("SUPPORTER");
  const b = await prisma.belief.findFirst({ where: { id: String(id), salonId: me.salonId } });
  if (!b) return { error: GONE };
  const made = await previewExample({ id: b.id, title: b.title, text: beliefFull(b), categoryId: b.categoryId }, before);
  if (made.example && made.byAi) {
    await prisma.belief.updateMany({
      where: { id: b.id, exampleModel: false, title: b.title, summary: b.summary, body: b.body },
      data: { exampleAsk: made.example.ask.slice(0, 500), exampleReply: made.example.reply.slice(0, 2000) },
    });
  }
  return made;
}

/** 先生が直した例を、お手本にする */
export async function saveModel(id: string, example: Example): Promise<{ error?: string }> {
  const me = await requireSalonUser("SUPPORTER");
  const ask = String(example.ask).trim().slice(0, 500);
  const reply = String(example.reply).trim().slice(0, 2000);
  if (!reply) return { error: "先生なら何と返すかを、書いてください。" };
  const { count } = await prisma.belief.updateMany({ where: { id: String(id), salonId: me.salonId }, data: { exampleAsk: ask, exampleReply: reply, exampleModel: true } });
  revalidatePath("/s/beliefs", "layout");
  return count ? {} : { error: GONE };
}

/** 倉庫の資料から、考え方の候補を見つける。保存はしない */
export async function findInIdea(id: string): Promise<FoundInIdea> {
  const me = await requireSalonUser("SUPPORTER");
  return findBeliefsInIdea(me.salonId, String(id));
}

/** 資料から見つけたもののうち、先生が選んだものだけを教える。倉庫の資料なら、教えた印と分類を付ける */
export async function addBeliefs(picked: BeliefText[], ideaId = "") {
  const me = await requireSalonUser("SUPPORTER");
  await teachPicked(me.salonId, picked, String(ideaId));
  redirect("/s/beliefs/list?saved=taught");
}

export async function savePersona(text: string) {
  const me = await requireSalonUser("SUPPORTER");
  await storePersona(me.salonId, String(text));
  redirect("/s/beliefs/inside?saved=persona");
}

/** 書いているとちゅうの人格で、見本の相談に返してみる。保存はしない。本物のAIが使えないときは null */
export async function personaExample(text: string): Promise<string | null> {
  const me = await requireSalonUser("SUPPORTER");
  const base = await draftBase(me.salonId);
  const { result, mode } = await generateDraft({ ...base, persona: String(text).slice(0, PERSONA_MAX), client: SAMPLE_CLIENT, history: [], examples: [], message: SAMPLE_ASK });
  return mode === "claude" ? result.draft : null;
}

export type TryResult = { reply: string; used: string[]; note?: string };

/** 練習の相談。どこにも保存せず、相談者にも届かない */
export async function tryConsult(message: string): Promise<TryResult> {
  const me = await requireSalonUser("SUPPORTER");
  const text = String(message).trim().slice(0, 2000);
  if (!text) return { reply: "", used: [] };
  const [base, safety] = await Promise.all([draftBase(me.salonId), getSafety()]);
  if (findDangerKeyword(text, safety.keywords)) {
    return { reply: "", used: [], note: "身の危険につながる言葉があるので、本番では先生へすぐ知らせ、相談者には専門窓口の案内を出します。分身の返事が、先生の確認なしに届くことはありません。" };
  }
  const { result, mode } = await generateDraft({
    ...base,
    client: SAMPLE_CLIENT,
    history: [],
    examples: [],
    message: text,
  });
  const known = new Set(base.beliefs.map((b) => b.title));
  return {
    reply: result.draft,
    used: result.beliefs_used.filter((t) => known.has(t)),
    note: mode === "error" ? "AIにつながらなかったので、仮の返事です。" : mode === "mock" ? "いまは仮のAIの返事です。本物のAIをつなぐと、教えた考え方と人格で答えます。" : undefined,
  };
}
