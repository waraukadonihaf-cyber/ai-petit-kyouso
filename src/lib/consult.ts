import { prisma } from "./db";
import { generateDraft } from "./ai";
import { draftBase } from "./draftBase";
import type { DraftContext } from "./ai/types";
import { decideHold } from "./holdRules";
import { findDangerKeyword, getSafety } from "./safety";
import { notifyOperators } from "./notify";

/** 相談者が相談を送ったときの流れ：保存 → 危険判定 → AI下書き → 判断軸 → 先生へ（または送信） */
export async function handleClientMessage(clientId: string, rawBody: string) {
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

  // 2) AIの下書き
  const [base, history, examples] = await Promise.all([
    draftBase(salon.id),
    prisma.message.findMany({
      where: { clientId, id: { not: message.id } },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    // お手本は、この相談者への返事だけ。ほかの相談者の相談や返事は、AIに渡さない
    prisma.approvalLog.findMany({
      where: { salonId: salon.id, choice: "EDIT_SEND", holdItem: { clientId } },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { holdItem: { include: { message: true } } },
    }),
  ]);

  const ctx: DraftContext = {
    ...base,
    client: {
      name: client.name,
      concern: client.concern,
      goal: client.goal,
      caution: client.caution,
      worsenedBefore: client.worsenedBefore,
    },
    history: history
      .reverse()
      .map((m) => ({ sender: m.sender === "CLIENT" ? "相談者" : m.sender === "SYSTEM" ? "案内" : "先生", body: m.body })),
    examples: examples.map((e) => ({
      client: e.holdItem.message.body,
      original: e.originalDraft,
      corrected: e.sentText,
    })),
    message: body,
  };

  const { result, mode } = await generateDraft(ctx);
  const decision = decideHold({
    ai: result,
    keywordHit: Boolean(keyword),
    knownBeliefs: base.beliefs,
    knownScenes: base.scenes.map((s) => s.title),
    worsenedBefore: client.worsenedBefore,
    phase1HoldAll: salon.phase1HoldAll,
  });

  // AIだけが危険と判断した場合も、窓口を表示する
  if (decision.danger && !keyword) {
    await showHelp(salon.id, clientId, safety.helpMessage);
  }

  const autoSend = decision.autoSend && mode === "claude";
  const hold = await prisma.holdItem.create({
    data: {
      salonId: salon.id,
      clientId,
      messageId: message.id,
      reason: decision.reason,
      aiReason: decision.reason,
      level: Math.max(0, Math.min(4, Math.round(result.level))),
      draft: result.draft,
      rationale: keyword ? `要注意キーワード「${keyword}」を検出しました。${result.rationale}` : result.rationale,
      beliefsUsed: decision.beliefsUsed,
      topic: result.topic.slice(0, 60),
      danger: decision.danger,
      aiMode: keyword && mode === "mock" ? "keyword" : mode,
      status: autoSend ? "DONE" : "PENDING",
      resolvedAt: autoSend ? new Date() : null,
    },
  });

  if (autoSend) {
    await prisma.message.create({ data: { salonId: salon.id, clientId, sender: "AI", body: result.draft } });
  }

  if (decision.danger) {
    await prisma.notification.create({
      data: {
        salonId: salon.id,
        clientId,
        holdItemId: hold.id,
        kind: "danger",
        summary: `${client.name}さんの相談で危険な兆候を検出しました${keyword ? `（キーワード：${keyword}）` : ""}`,
      },
    });
    await notifyOperators(`【要注意】${salon.name}：${client.name}さんの相談で危険な兆候を検出しました。運営画面を確認してください。`);
  }

  return hold;
}

async function showHelp(salonId: string, clientId: string, helpMessage: string) {
  // 同じ相談で二重に出さない
  const last = await prisma.message.findFirst({ where: { clientId }, orderBy: { createdAt: "desc" } });
  if (last?.sender === "SYSTEM" && last.body === helpMessage) return;
  await prisma.message.create({ data: { salonId, clientId, sender: "SYSTEM", body: helpMessage } });
}
