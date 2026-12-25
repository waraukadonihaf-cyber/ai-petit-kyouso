import type { Choice } from "@prisma/client";
import { prisma } from "./db";
import { attachId } from "./ideaData";
import { VOICE_ONLY_TEXT, type VoiceInput } from "./voice";

/** 文の出どころ。draft：分身の下書きから、invite：セッションに誘う文から、own：先生がはじめから */
export type ReplyFrom = "draft" | "invite" | "own";
export const REPLY_FROM: ReplyFrom[] = ["draft", "invite", "own"];

/** まとめて返したとき、いちばん新しい相談のほかに残す記録の印 */
export const BUNDLED_NOTE = "ほかの相談とまとめて返信";

export type ReplyInput = {
  salonId: string;
  actorId: string;
  clientId: string;
  holdIds: string[]; // 先生が読んだうえで返す、確認待ちの相談。空なら、追加で送る1通
  text: string;
  from: ReplyFrom;
  replyDraftId?: string; // 補助の画面で頼んだ下書き。空なら、届いたときに作った下書き
  note?: string; // 直した理由を一言
  openedAt?: number; // 画面を開いた時刻（ミリ秒）
  ideaId?: string; // 返事に添える教材
  voice?: VoiceInput; // 声で送るとき。text は文字起こし
};

/** 先生の返事を1通送る。holdIds の確認待ちをまとめて閉じ、承認ログに残す */
export async function sendReply(input: ReplyInput): Promise<void> {
  const { salonId, clientId } = input;
  const client = await prisma.user.findFirst({ where: { id: clientId, salonId, role: "CLIENT" } });
  if (!client) throw new Error("見つかりません");
  const text = input.text.trim().slice(0, 4000);
  if (!text && !input.voice) throw new Error("送る文を入力してください");
  const sentText = text || VOICE_ONLY_TEXT;

  const [ideaId, helped] = await Promise.all([
    attachId(salonId, input.ideaId),
    input.from === "draft" && input.replyDraftId ? prisma.replyDraft.findFirst({ where: { id: input.replyDraftId, salonId, clientId, messageId: null } }) : null,
  ]);
  const durationSec =
    input.openedAt && input.openedAt > 0 ? Math.max(0, Math.round((Date.now() - input.openedAt) / 1000)) : null;

  await prisma.$transaction(async (tx) => {
    // 二重送信を防ぐ：PENDING のものだけ閉じる
    const closed = input.holdIds.length
      ? await tx.holdItem.updateManyAndReturn({
          where: { id: { in: input.holdIds }, salonId, clientId, status: "PENDING" },
          data: { status: "DONE", resolvedAt: new Date() },
        })
      : [];
    if (input.holdIds.length && !closed.length) throw new Error("この相談はもう対応済みです。画面を開き直してください");

    const message = await tx.message.create({
      data: { salonId, clientId, sender: "SUPPORTER", body: sentText, ideaId, aiAssisted: input.from === "draft" && !input.voice, ...(input.voice && { voice: { create: input.voice } }) },
    });
    if (helped) await tx.replyDraft.update({ where: { id: helped.id }, data: { messageId: message.id } });

    // 下書きは、いちばん新しい相談のものを画面に出している。ほかの相談は、まとめて返したことだけを残す
    const [main, ...others] = closed.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    if (!main) return;
    const draft = helped?.draft ?? main.draft;
    // 先生が足した考え方を、「使った回数」に数える
    if (helped) await tx.holdItem.update({ where: { id: main.id }, data: { beliefsUsed: helped.beliefsUsed } });
    const choice: Choice =
      input.from === "invite" ? "INVITE_SESSION" : input.from === "own" || !draft ? "OWN" : text === draft.trim() ? "SEND_AS_IS" : "EDIT_SEND";
    const log = (h: typeof main) => ({ salonId, holdItemId: h.id, actorId: input.actorId, sentText, reason: h.reason });
    await tx.approvalLog.createMany({
      data: [
        {
          ...log(main),
          choice,
          originalDraft: draft,
          note: (input.note ?? "").trim().slice(0, 500),
          level: helped?.level ?? main.level,
          beliefsUsed: helped?.beliefsUsed ?? main.beliefsUsed,
          durationSec,
        },
        // 下書きを空にして、分身の成績に数えないようにする
        ...others.map((h) => ({ ...log(h), choice: "OWN" as const, originalDraft: "", note: BUNDLED_NOTE, level: h.level, beliefsUsed: h.beliefsUsed })),
      ],
    });
  });
}
