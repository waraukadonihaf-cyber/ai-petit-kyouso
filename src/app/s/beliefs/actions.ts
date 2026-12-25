"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { aiEnabled, generateDraft } from "@/lib/ai";
import { claudeOrganize } from "@/lib/ai/teach";
import { makeExample, type Example } from "@/lib/ai/example";
import { BeliefInputSchema, dropOldExamples, ownCategoryId, storeBelief, storeScene, type BeliefSave, type SceneInput } from "@/lib/beliefStore";
import { beliefFull, joinWords, roughBelief, splitBelief, type BeliefText } from "@/lib/beliefText";
import { SAMPLE_CLIENT, draftBase } from "@/lib/draftBase";
import { EMOJIS, LENGTHS, TONES, known, type StyleChoice } from "@/lib/replyStyle";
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
  revalidatePath("/s/beliefs");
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
  redirect("/s/beliefs?saved=taught");
}

/** 使うのを止める・また使う */
export async function setBeliefActive(id: string, active: boolean) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.belief.updateMany({ where: { id: String(id), salonId: me.salonId }, data: { active: active === true } });
  revalidatePath("/s/beliefs");
}

export async function removeBelief(id: string) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.belief.deleteMany({ where: { id: String(id), salonId: me.salonId } });
  revalidatePath("/s/beliefs");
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
  revalidatePath("/s/beliefs");
  return count ? {} : { error: GONE };
}

const Picked = z.array(z.object({ title: z.string().trim().min(1).max(100), summary: z.string().trim().max(300), body: z.string().trim().max(2000) })).min(1).max(8);

/** 資料から見つけたもののうち、先生が選んだものだけを教える */
export async function addBeliefs(picked: BeliefText[]) {
  const me = await requireSalonUser("SUPPORTER");
  const rows = Picked.parse(picked.map((b) => ({ title: b.title.slice(0, 100), summary: b.summary.slice(0, 300), body: b.body.slice(0, 2000) })));
  await prisma.belief.createMany({ data: rows.map((r) => ({ ...r, salonId: me.salonId })) });
  redirect("/s/beliefs?saved=taught");
}

export type StyleInput = StyleChoice & { wordsUse: string[]; wordsAvoid: string[]; sessionInviteText: string };

/** 話し方を保存する。next があれば、保存したあとその場面の画面へ進む */
export async function saveStyle(input: StyleInput, next = "") {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.salon.update({
    where: { id: me.salonId },
    data: {
      howToCall: String(input.howToCall).trim().slice(0, 50),
      tone: known(TONES, input.tone),
      replyLength: known(LENGTHS, input.replyLength),
      emoji: known(EMOJIS, input.emoji),
      wordsUse: joinWords(input.wordsUse.map(String)).slice(0, 500),
      wordsAvoid: joinWords(input.wordsAvoid.map(String)).slice(0, 500),
      sessionInviteText: String(input.sessionInviteText).trim().slice(0, 1000),
    },
  });
  await dropOldExamples(me.salonId);
  redirect(/^[\w-]+$/.test(next) ? `/s/beliefs/style/${next}` : "/s/beliefs?saved=style");
}

export async function saveScene(input: SceneInput): Promise<{ error: string }> {
  const me = await requireSalonUser("SUPPORTER");
  const ok = await storeScene(me.salonId, { key: String(input.key), title: String(input.title), choice: String(input.choice), note: String(input.note) });
  if (!ok) return { error: "保存できませんでした。足せる場面は10こまでです。" };
  redirect("/s/beliefs/style?saved=scene");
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
    note: mode === "error" ? "AIにつながらなかったので、仮の返事です。" : mode === "mock" ? "いまは仮のAIの返事です。本物のAIをつなぐと、教えた考え方と話し方で答えます。" : undefined,
  };
}
