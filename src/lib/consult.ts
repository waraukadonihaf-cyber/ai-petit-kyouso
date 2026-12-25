import type { Prisma, User } from "@prisma/client";
import { prisma } from "./db";
import { generateDraft } from "./ai";
import { BUNDLED_NOTE } from "./approval";
import { clientRecord, fullDay } from "./clientRecord";
import { draftBase } from "./draftBase";
import type { DraftContext, HelpAsk } from "./ai/types";
import { decideHold } from "./holdRules";
import { findDangerKeyword, getSafety } from "./safety";
import { notifyOperators } from "./notify";
import { VOICE_ONLY_TEXT } from "./voice";

/** 下書きを書いている間の HoldItem.aiMode。先生は、下書きを待たずに自分で返せる */
export const DRAFTING = "drafting";
/** これより長く下書き中のままなら、途中で止まったとみなす */
export const DRAFT_MAX_MS = 3 * 60 * 1000;

/** 相談者が相談を送ったときの流れ：保存 → 危険判定 → 先生へ → AI下書き → 判断軸（または送信） */
export async function handleClientMessage(clientId: string, rawBody: string) {
  const hold = await receiveMessage(clientId, rawBody);
  return hold && draftReply(hold.id);
}

/**
 * 相談を受け付ける。AIを待たないので、相談者の画面にすぐ出る。
 * 先に確認待ちを作っておき、このあとの下書きが途中で止まっても、相談は必ず先生に届くようにする
 */
export async function receiveMessage(clientId: string, rawBody: string) {
  const body = rawBody.trim().slice(0, 4000);
  if (!body) return;

  const client = await prisma.user.findUniqueOrThrow({ where: { id: clientId }, include: { salon: true } });
  if (client.role !== "CLIENT" || !client.salon) throw new Error("相談者ではありません");
  const salon = client.salon;

  const message = await prisma.message.create({
    data: { salonId: salon.id, clientId, sender: "CLIENT", body },
  });

  // 1) 運営のキーワードで先に判定（AIが失敗しても必ず動く）
  const safety = await getSafety();
  const keyword = findDangerKeyword(body, safety.keywords);
  if (keyword) {
    await showHelp(salon.id, clientId, safety.helpMessage);
  }

  const reason = keyword ? "CAUTION" : "REVIEW";
  const hold = await prisma.holdItem.create({
    data: {
      salonId: salon.id,
      clientId,
      messageId: message.id,
      reason,
      aiReason: reason,
      level: 0,
      draft: "",
      rationale: keyword ? keywordNote(keyword) : "",
      danger: Boolean(keyword),
      aiMode: DRAFTING,
    },
  });
  if (keyword) await reportDanger(hold.id, client, salon, keyword);
  return hold;
}

/** 受け付けた相談に、AIの下書きと判断を付ける。先に先生が返していたら、何も変えない */
export async function draftReply(holdId: string) {
  const received = await prisma.holdItem.findUniqueOrThrow({
    where: { id: holdId },
    include: { message: true, salon: true, client: true },
  });
  const { message, salon, client } = received;
  const clientId = client.id;
  const body = message.body;
  const safety = await getSafety();
  const keyword = findDangerKeyword(body, safety.keywords);

  const ctx: DraftContext = {
    ...(await replyContext(client, salon.id, { createdAt: { lt: message.createdAt } }, { at: message.createdAt, withNotes: salon.phase1HoldAll })),
    message: body,
    today: fullDay(message.createdAt),
    // 先生が確かめる設定なら、話の流れだけで書き、考え方は先生が足す。自動で送ることがある設定では、登録された考え方だけを元にする
    add: salon.phase1HoldAll ? "" : undefined,
  };

  const { result, mode } = await generateDraft(ctx);
  const byFlow = ctx.add !== undefined;
  const decision = decideHold({
    // 考え方を入れていない下書きでは、合いそうな考え方があるかで、足りているかを決める
    ai: byFlow ? { ...result, beliefs_used: result.beliefs_fit } : result,
    keywordHit: received.danger,
    knownBeliefs: ctx.beliefs,
    worsenedBefore: client.worsenedBefore,
    phase1HoldAll: salon.phase1HoldAll,
  });

  const autoSend = decision.autoSend && mode === "claude";
  const { count } = await prisma.holdItem.updateMany({
    where: { id: holdId, status: "PENDING" },
    data: {
      reason: decision.reason,
      aiReason: decision.reason,
      level: Math.max(0, Math.min(4, Math.round(result.level))),
      draft: result.draft,
      rationale: keyword ? `${keywordNote(keyword)}${result.rationale}` : result.rationale,
      beliefsUsed: byFlow ? [] : decision.beliefsUsed,
      beliefsFit: knownTitles(ctx, result.beliefs_fit),
      topic: result.topic.slice(0, 60),
      danger: decision.danger,
      aiMode: keyword && mode === "mock" ? "keyword" : mode,
      status: autoSend ? "DONE" : "PENDING",
      resolvedAt: autoSend ? new Date() : null,
    },
  });

  if (autoSend && count === 1) {
    await prisma.message.create({ data: { salonId: salon.id, clientId, sender: "AI", body: result.draft, aiAssisted: true } });
  }

  // AIだけが危険と判断した場合も、窓口を表示して運営に知らせる（先生が先に返していても）
  if (decision.danger && !received.danger) {
    await showHelp(salon.id, clientId, safety.helpMessage);
    await reportDanger(holdId, client, salon);
  }

  return prisma.holdItem.findUniqueOrThrow({ where: { id: holdId } });
}

/** 返事を書くときにAIへ渡す、この相談者のこと。history は、やりとりのうち渡すもの。until は、それより前の記録をどう渡すか（clientRecord.ts） */
async function replyContext(client: User, salonId: string, history: Prisma.MessageWhereInput, until: { at: Date; withNotes: boolean }): Promise<Omit<DraftContext, "message">> {
  const [base, messages, examples] = await Promise.all([
    draftBase(salonId),
    prisma.message.findMany({ where: { ...history, clientId: client.id }, orderBy: { createdAt: "desc" }, take: 12 }),
    // お手本は、この相談者への返事だけ。ほかの相談者の相談や返事は、AIに渡さない
    prisma.approvalLog.findMany({
      where: { salonId, choice: { in: ["EDIT_SEND", "OWN"] }, sentText: { not: VOICE_ONLY_TEXT }, note: { not: BUNDLED_NOTE }, holdItem: { clientId: client.id } },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { holdItem: { include: { message: true } } },
    }),
  ]);
  const record = await clientRecord(client.id, { ...until, historyFrom: messages.at(-1)?.createdAt ?? null });
  return {
    ...base,
    record,
    client: {
      name: client.name,
      concern: client.concern,
      goal: client.goal,
      caution: client.caution,
      worsenedBefore: client.worsenedBefore,
    },
    history: messages
      .reverse()
      .map((m) => ({ sender: m.sender === "CLIENT" ? "相談者" : m.sender === "SYSTEM" ? "案内" : "先生", body: m.body, day: fullDay(m.createdAt) })),
    examples: examples.map((e) => ({
      client: e.holdItem.message.body,
      original: e.originalDraft,
      corrected: e.sentText,
    })),
  };
}

const knownTitles = (ctx: Pick<DraftContext, "beliefs">, titles: string[]) => titles.filter((t) => ctx.beliefs.some((b) => b.title === t)).slice(0, 2);

/** 先生が補助の画面から頼んだ下書きを作る。add は、入れる考え方（空なら入れない）。相談者には送らない。返していない相談が無ければ、追加で送る1通になる */
export async function helpDraft(salonId: string, clientId: string, ask: Omit<HelpAsk, "extra"> & { add: string }) {
  const client = await prisma.user.findFirstOrThrow({ where: { id: clientId, salonId, role: "CLIENT" } });
  const waiting = await prisma.holdItem.findMany({
    where: { clientId, status: "PENDING" },
    include: { message: true },
    orderBy: { createdAt: "asc" },
  });
  // 先生が必ず確かめてから送るので、メモも渡す
  const now = new Date();
  const ctx = await replyContext(client, salonId, { id: { notIn: waiting.map((h) => h.messageId) } }, { at: waiting[0]?.message.createdAt ?? now, withNotes: true });
  const add = ctx.beliefs.some((b) => b.title === ask.add) ? ask.add : "";
  const { result, mode } = await generateDraft({
    ...ctx,
    message: waiting.map((h) => h.message.body).join("\n"),
    today: fullDay(now),
    help: { change: ask.change, current: ask.current, extra: waiting.length === 0 },
    add,
  });
  const saved = await prisma.replyDraft.create({
    data: {
      salonId,
      clientId,
      draft: result.draft,
      level: Math.max(0, Math.min(4, Math.round(result.level))),
      beliefsUsed: add ? [add] : [],
      aiMode: mode,
    },
  });
  return { saved, fit: knownTitles(ctx, result.beliefs_fit), rationale: result.rationale, heavy: result.danger || result.medical_or_legal || saved.level >= 3 };
}

const keywordNote = (keyword: string) => `要注意キーワード「${keyword}」を検出しました。`;

/** 危険な相談を、運営の画面に残して知らせる */
async function reportDanger(holdItemId: string, client: { id: string; name: string }, salon: { id: string; name: string }, keyword?: string) {
  await prisma.notification.create({
    data: {
      salonId: salon.id,
      clientId: client.id,
      holdItemId,
      kind: "danger",
      summary: `${client.name}さんの相談で危険な兆候を検出しました${keyword ? `（キーワード：${keyword}）` : ""}`,
    },
  });
  await notifyOperators(`【要注意】${salon.name}：${client.name}さんの相談で危険な兆候を検出しました。運営画面を確認してください。`);
}

async function showHelp(salonId: string, clientId: string, helpMessage: string) {
  // 同じ相談で二重に出さない
  const last = await prisma.message.findFirst({ where: { clientId }, orderBy: { createdAt: "desc" } });
  if (last?.sender === "SYSTEM" && last.body === helpMessage) return;
  await prisma.message.create({ data: { salonId, clientId, sender: "SYSTEM", body: helpMessage } });
}
