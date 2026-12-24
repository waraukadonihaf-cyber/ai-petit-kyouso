"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { aiEnabled, generateDraft } from "@/lib/ai";
import { claudeOrganize } from "@/lib/ai/teach";
import { joinWords, roughBelief, type BeliefText } from "@/lib/beliefText";
import { findDangerKeyword, getSafety } from "@/lib/safety";

const s = (fd: FormData, k: string, max = 2000) => String(fd.get(k) ?? "").trim().slice(0, max);

function autonomyOf(value: unknown, phase1: boolean) {
  const n = Number(value ?? 2);
  const v = [1, 2, 3].includes(n) ? n : 2;
  return phase1 && v === 3 ? 2 : v; // フェーズ1中は「自動で送る」を選べない
}

const salonOf = (salonId: string) => prisma.salon.findUniqueOrThrow({ where: { id: salonId } });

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

export async function addBelief(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  const title = s(fd, "title", 100);
  if (!title) return;
  const salon = await salonOf(me.salonId);
  await prisma.belief.create({
    data: {
      salonId: me.salonId,
      title,
      summary: s(fd, "summary", 300),
      body: s(fd, "body"),
      topic: s(fd, "topic", 100),
      autonomy: autonomyOf(fd.get("autonomy"), salon.phase1HoldAll),
    },
  });
  redirect("/s/beliefs?saved=taught");
}

const Picked = z.array(z.object({ title: z.string().trim().min(1).max(100), summary: z.string().trim().max(300), body: z.string().trim().max(2000) })).min(1).max(8);

/** 資料から見つけたもののうち、先生が選んだものだけを教える */
export async function addBeliefs(picked: BeliefText[]) {
  const me = await requireSalonUser("SUPPORTER");
  const rows = Picked.parse(picked.map((b) => ({ title: b.title.slice(0, 100), summary: b.summary.slice(0, 300), body: b.body.slice(0, 2000) })));
  await prisma.belief.createMany({ data: rows.map((r) => ({ ...r, salonId: me.salonId })) });
  redirect("/s/beliefs?saved=taught");
}

export async function updateBelief(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  const title = s(fd, "title", 100);
  if (!title) return;
  const salon = await salonOf(me.salonId);
  await prisma.belief.updateMany({
    where: { id: s(fd, "id", 40), salonId: me.salonId },
    data: {
      title,
      summary: s(fd, "summary", 300),
      body: s(fd, "body"),
      autonomy: autonomyOf(fd.get("autonomy"), salon.phase1HoldAll),
      active: fd.get("active") === "on",
    },
  });
  redirect("/s/beliefs?saved=updated");
}

export async function saveStyle(input: { howToCall: string; wordsUse: string[]; wordsAvoid: string[]; sessionInviteText: string }) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.salon.update({
    where: { id: me.salonId },
    data: {
      howToCall: String(input.howToCall).trim().slice(0, 50) || "〇〇さん",
      wordsUse: joinWords(input.wordsUse.map(String)).slice(0, 500),
      wordsAvoid: joinWords(input.wordsAvoid.map(String)).slice(0, 500),
      sessionInviteText: String(input.sessionInviteText).trim().slice(0, 1000),
    },
  });
  redirect("/s/beliefs?saved=style");
}

export type TryResult = { reply: string; used: string[]; note?: string };

/** 練習の相談。どこにも保存せず、相談者にも届かない */
export async function tryConsult(message: string): Promise<TryResult> {
  const me = await requireSalonUser("SUPPORTER");
  const text = String(message).trim().slice(0, 2000);
  if (!text) return { reply: "", used: [] };
  const [salon, beliefs, safety] = await Promise.all([
    salonOf(me.salonId),
    prisma.belief.findMany({ where: { salonId: me.salonId, active: true }, orderBy: { createdAt: "asc" } }),
    getSafety(),
  ]);
  if (findDangerKeyword(text, safety.keywords)) {
    return { reply: "", used: [], note: "身の危険につながる言葉があるので、本番では先生へすぐ知らせ、相談者には専門窓口の案内を出します。分身の返事が、先生の確認なしに届くことはありません。" };
  }
  const { result, mode } = await generateDraft({
    supporterName: salon.supporterName,
    howToCall: salon.howToCall,
    wordsUse: salon.wordsUse,
    wordsAvoid: salon.wordsAvoid,
    beliefs: beliefs.map((b) => ({ title: b.title, summary: b.summary, body: b.body, autonomy: b.autonomy })),
    client: { name: "さくら", concern: "", goal: "", caution: "", worsenedBefore: false },
    history: [],
    examples: [],
    message: text,
  });
  const known = new Set(beliefs.map((b) => b.title));
  return {
    reply: result.draft,
    used: result.beliefs_used.filter((t) => known.has(t)),
    note: mode === "error" ? "AIにつながらなかったので、仮の返事です。" : mode === "mock" ? "いまは仮のAIの返事です。本物のAIをつなぐと、教えた考え方と話し方で答えます。" : undefined,
  };
}
