import type { Choice } from "@prisma/client";
import { prisma } from "./db";
import { attachId } from "./ideaData";
import { VOICE_ONLY_TEXT, type VoiceInput } from "./voice";

export type ResolveInput = {
  holdItemId: string;
  actorId: string;
  salonId: string;
  choice: Choice;
  text?: string; // 直して送る・自分で書く・セッションに誘うときの文
  note?: string; // 理由を一言
  openedAt?: number; // 確認画面を開いた時刻（ミリ秒）
  ideaId?: string; // 返事に添える考え方
  voice?: VoiceInput; // 声で返信するとき（choice は OWN）。text は文字起こし
};

/** 先生の選択を処理する：相談者へ送信 → 確認待ちを閉じる → 承認ログに残す。送った相手のIDを返す */
export async function resolveHold(input: ResolveInput): Promise<string> {
  const item = await prisma.holdItem.findUnique({ where: { id: input.holdItemId } });
  if (!item || item.salonId !== input.salonId) throw new Error("見つかりません");
  if (item.status !== "PENDING") throw new Error("この相談はもう対応済みです");

  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: item.salonId } });
  const typed = (input.text ?? "").trim();

  let sentText: string;
  switch (input.choice) {
    case "SEND_AS_IS":
      if (!item.draft) throw new Error("下書きがまだありません。自分で書いて送ってください");
      sentText = item.draft;
      break;
    case "EDIT_SEND":
    case "OWN":
      if (!typed && !input.voice) throw new Error("送る文を入力してください");
      sentText = typed || VOICE_ONLY_TEXT;
      break;
    case "INVITE_SESSION":
      sentText = typed || salon.sessionInviteText;
      break;
  }

  const ideaId = await attachId(item.salonId, input.ideaId);
  const durationSec =
    input.openedAt && input.openedAt > 0 ? Math.max(0, Math.round((Date.now() - input.openedAt) / 1000)) : null;

  await prisma.$transaction(async (tx) => {
    // 二重送信を防ぐ：PENDING のときだけ閉じる
    const closed = await tx.holdItem.updateMany({
      where: { id: item.id, status: "PENDING" },
      data: { status: "DONE", resolvedAt: new Date() },
    });
    if (closed.count !== 1) throw new Error("この相談はもう対応済みです");

    await tx.message.create({
      data: {
        salonId: item.salonId,
        clientId: item.clientId,
        sender: "SUPPORTER",
        body: sentText,
        aiAssisted: input.choice === "SEND_AS_IS" || input.choice === "EDIT_SEND",
        ideaId,
        ...(input.voice && { voice: { create: input.voice } }),
      },
    });
    await tx.approvalLog.create({
      data: {
        salonId: item.salonId,
        holdItemId: item.id,
        actorId: input.actorId,
        choice: input.choice,
        originalDraft: item.draft,
        sentText,
        note: (input.note ?? "").trim().slice(0, 500),
        reason: item.reason,
        level: item.level,
        beliefsUsed: item.beliefsUsed,
        durationSec,
      },
    });
  });
  return item.clientId;
}
