"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { hashToken, requireSalonUser, startSession } from "@/lib/auth";
import { draftReply, receiveMessage } from "@/lib/consult";
import { recordView } from "@/lib/ideaStore";
import { clientTalks, summarizeTalks, talkSummaries } from "@/lib/talks";
import { markSeenUpTo } from "@/lib/chatMessages";
import { notifySupportersLater } from "@/lib/push";
import { kindOf } from "@/lib/notifyRules";
import { hashPassword } from "@/lib/password";
import { LOGIN_ID_PROBLEM, LOGIN_ID_TAKEN, normalizeLoginId, passwordProblem } from "@/lib/loginId";
import type { RegisterState } from "@/lib/register";

export async function acceptInvite(_prev: RegisterState, fd: FormData): Promise<RegisterState> {
  const token = String(fd.get("token") ?? "");
  const name = String(fd.get("name") ?? "").trim().slice(0, 30);
  if (!name || fd.get("agree") !== "on") return { error: "名前を入れて、同意にチェックしてください。", at: "name" };
  const loginId = normalizeLoginId(String(fd.get("loginId") ?? ""));
  if (!loginId) return { error: LOGIN_ID_PROBLEM, at: "id" };
  const problem = passwordProblem(String(fd.get("password") ?? ""));
  if (problem) return { error: problem, at: "password" };
  if (await prisma.user.findUnique({ where: { loginId } })) return { error: LOGIN_ID_TAKEN, at: "id" };
  const passwordHash = await hashPassword(String(fd.get("password")));

  const user = await prisma.$transaction(async (tx) => {
    const row = await tx.loginToken.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!row || row.purpose !== "invite" || row.usedAt || row.revokedAt || row.expiresAt < new Date() || !row.salonId) {
      return null;
    }
    // 一度きり：使用済みにできたときだけ登録する
    const claimed = await tx.loginToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
    if (claimed.count !== 1) return null;
    const created = await tx.user.create({ data: { name, role: "CLIENT", salonId: row.salonId, loginId, passwordHash } });
    await tx.loginToken.update({ where: { id: row.id }, data: { userId: created.id } });
    return created;
  });
  if (!user) redirect(`/c/invite/${token}`);
  await startSession(user.id);
  redirect("/account?done=first");
}

const QUESTIONS = ["q1", "q2", "q3", "q4", "q5"] as const;

export async function saveDiagnosis(fd: FormData) {
  const me = await requireSalonUser("CLIENT");
  const labels: Record<string, string> = {
    q1: "いちばんの悩み",
    q2: "いつごろから",
    q3: "相手との会話",
    q4: "いまの気持ち",
    q5: "どうなりたいか",
  };
  const answers: Record<string, string> = {};
  for (const q of QUESTIONS) answers[labels[q]] = String(fd.get(q) ?? "").trim().slice(0, 300);
  await prisma.user.update({
    where: { id: me.id },
    data: {
      diagnosis: answers,
      concern: me.concern || answers["いちばんの悩み"],
      goal: me.goal || answers["どうなりたいか"],
    },
  });
  redirect("/c");
}

export async function sendConsult(_prev: { error?: string }, fd: FormData): Promise<{ error?: string }> {
  const me = await requireSalonUser("CLIENT");
  const body = String(fd.get("body") ?? "").trim();
  if (!body) return { error: "相談を書いてください" };
  try {
    const hold = await receiveMessage(me.id, body);
    const about = String(fd.get("about") ?? "").slice(0, 40);
    // 教材を読んで話した人として数える。数えられなくても、相談は届いている
    if (about) await recordView(me, about, true).catch((err) => console.error("[ideaView]", err));
    if (hold) {
      if (hold.danger) notifySupportersLater(me.salonId, "caution"); // 急ぎは、下書きを待たずに知らせる
      after(async () => {
        await finishDraft(hold, me.salonId);
        await rememberTalks(me.id);
      });
    }
  } catch (err) {
    console.error("[consult]", err);
    return { error: "送れませんでした。少し時間をおいてもう一度お試しください。" };
  }
  revalidatePath("/c/chat");
  return {};
}

/** 相談者の画面を待たせずに、下書きを書く。失敗しても相談は先生に届いている */
async function finishDraft(hold: { id: string; danger: boolean }, salonId: string) {
  let done: Awaited<ReturnType<typeof draftReply>> | null = null;
  try {
    done = await draftReply(hold.id);
  } catch (err) {
    console.error("[consult] 下書きを作れませんでした", err);
  }
  if (!hold.danger && done?.status !== "DONE") notifySupportersLater(salonId, done ? kindOf(done.reason) : "consult");
}

/** 前の日までの話を要約しておく。次の下書きで、分身が前の話を思い出すのに使う */
async function rememberTalks(clientId: string) {
  try {
    const [talks, saved] = await Promise.all([clientTalks(clientId), talkSummaries(clientId)]);
    await summarizeTalks(clientId, talks, saved);
  } catch (err) {
    console.error("[consult] 話の要約を作れませんでした", err);
  }
}

/** 教材を開いた。先生には人数だけが見える */
export async function markIdeaSeen(ideaId: string) {
  const me = await requireSalonUser("CLIENT");
  await recordView(me, String(ideaId).slice(0, 40));
}

/** 「相談」の画面で、ここまでの返事を見た */
export async function markChatSeen(lastId: string) {
  const me = await requireSalonUser("CLIENT");
  await markSeenUpTo(me.id, String(lastId).slice(0, 40));
  revalidatePath("/c");
}

// ---- イベント（最終プラットフォームのかんたん版） ----

export async function joinEvent(fd: FormData) {
  const me = await requireSalonUser("CLIENT");
  const eventId = String(fd.get("eventId") ?? "");
  let result: "ok" | "full" | "gone" = "ok";
  let joined = false;
  try {
    result = await prisma.$transaction(
      async (tx) => {
        joined = false;
        const ev = await tx.event.findFirst({
          where: { id: eventId, salonId: me.salonId, kind: { not: "SESSION" }, cancelledAt: null, startsAt: { gt: new Date() } },
          include: { _count: { select: { entries: true } } },
        });
        if (!ev) return "gone" as const;
        const already = await tx.eventEntry.findUnique({ where: { eventId_clientId: { eventId, clientId: me.id } } });
        if (already) return "ok" as const;
        if (ev.capacity > 0 && ev._count.entries >= ev.capacity) return "full" as const;
        await tx.eventEntry.create({ data: { eventId, clientId: me.id } });
        joined = true;
        return "ok" as const;
      },
      { isolationLevel: "Serializable" },
    );
  } catch (err) {
    console.error("[joinEvent]", err);
    result = "full";
    joined = false;
  }
  if (joined) notifySupportersLater(me.salonId, "event");
  revalidatePath("/c");
  revalidatePath("/c/events");
  if (result === "gone") redirect("/c/events?event=gone");
  redirect(`/c/events/${eventId}?${result === "ok" ? "done=1" : "event=full"}`);
}

/** 座談会の予約を取り消す。個別セッションは、チャットで先生に伝えてもらう */
export async function leaveEvent(fd: FormData) {
  const me = await requireSalonUser("CLIENT");
  const eventId = String(fd.get("eventId") ?? "");
  await prisma.eventEntry.deleteMany({ where: { eventId, clientId: me.id, event: { kind: { not: "SESSION" }, startsAt: { gt: new Date() } } } });
  revalidatePath("/c");
  revalidatePath("/c/events");
  redirect("/c/events?event=left");
}

/** 日時が変わった知らせを読んだ。読んだあとにまた変わっていたら、消さない */
export async function ackMoved(fd: FormData) {
  const me = await requireSalonUser("CLIENT");
  const startsAt = new Date(Number(fd.get("startsAt")));
  if (Number.isNaN(startsAt.getTime())) return;
  await prisma.eventEntry.updateMany({
    where: { eventId: String(fd.get("eventId") ?? ""), clientId: me.id, event: { startsAt } },
    data: { movedFrom: null },
  });
  revalidatePath("/c");
  revalidatePath("/c/events");
}

/** 先生が取りやめた予定の知らせを読んだ。もう出さない */
export async function ackCancelled(fd: FormData) {
  const me = await requireSalonUser("CLIENT");
  const eventId = String(fd.get("eventId") ?? "");
  await prisma.eventEntry.updateMany({
    where: { eventId, clientId: me.id, cancelSeenAt: null, event: { cancelledAt: { not: null } } },
    data: { cancelSeenAt: new Date() },
  });
  revalidatePath("/c");
  revalidatePath("/c/events");
}
