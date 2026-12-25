"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import type { DraftChange } from "@/lib/ai/types";
import { REPLY_FROM, sendReply, type ReplyFrom } from "@/lib/approval";
import { helpDraft } from "@/lib/consult";
import { beliefLinks, type HelperDraft } from "@/lib/helperDraft";

const CHANGES: DraftChange[] = ["short", "soft", "other"];
const cut = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** 補助の画面から、分身に下書きを頼む。相談者には送らない */
export async function askDraft(q: { clientId: string; wish: string; change?: DraftChange; current: string }): Promise<{ draft?: HelperDraft; error?: string }> {
  const me = await requireSalonUser("SUPPORTER");
  try {
    const change = CHANGES.find((c) => c === q.change);
    const { saved, rationale, heavy } = await helpDraft(me.salonId, String(q.clientId), { wish: cut(q.wish, 500), change, current: cut(q.current, 4000) });
    return {
      draft: {
        id: saved.id,
        text: saved.draft,
        beliefs: await beliefLinks(me.salonId, saved.beliefsUsed),
        level: saved.level,
        rationale,
        heavy,
        mode: saved.aiMode,
      },
    };
  } catch (err) {
    console.error("[helper]", err);
    return { error: "下書きを作れませんでした。もう一度お試しください。" };
  }
}

/** チャットから返事を送る */
export async function sendChat(q: {
  clientId: string;
  holdIds: string[];
  text: string;
  from: ReplyFrom;
  replyDraftId?: string;
  note?: string;
  openedAt?: number;
  ideaId?: string;
  keepInvite?: boolean;
}): Promise<{ error?: string }> {
  const me = await requireSalonUser("SUPPORTER");
  const from = REPLY_FROM.find((f) => f === q.from) ?? "own";
  const text = cut(q.text, 4000);
  try {
    await sendReply({
      salonId: me.salonId,
      actorId: me.id,
      clientId: String(q.clientId),
      holdIds: Array.isArray(q.holdIds) ? q.holdIds.map(String) : [],
      text,
      from,
      replyDraftId: cut(q.replyDraftId, 100),
      note: cut(q.note, 500),
      openedAt: Number(q.openedAt ?? 0),
      ideaId: cut(q.ideaId, 100),
    });
    if (from === "invite" && q.keepInvite && text) {
      await prisma.salon.update({ where: { id: me.salonId }, data: { sessionInviteText: text.slice(0, 1000) } });
    }
  } catch (err) {
    return { error: err instanceof Error ? err.message : "送信できませんでした" };
  }
  revalidatePath("/s", "layout");
  return {};
}
