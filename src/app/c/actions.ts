"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { hashToken, requireSalonUser, startSession } from "@/lib/auth";
import { handleClientMessage } from "@/lib/consult";
import { recordView } from "@/lib/ideaStore";
import { refreshDigestLater } from "@/lib/digest";
import { notifySupportersLater } from "@/lib/push";
import { kindOf } from "@/lib/notifyRules";
import { DEFAULT_WORK, jstDay } from "@/lib/platform";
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
    const hold = await handleClientMessage(me.id, body);
    const about = String(fd.get("about") ?? "").slice(0, 40);
    // 考え方を読んで話した人として数える。数えられなくても、相談は届いている
    if (about) await recordView(me, about, true).catch((err) => console.error("[ideaView]", err));
    if (hold?.status === "DONE") refreshDigestLater(me.id); // 自動で返信が届いたとき
    if (hold?.status === "PENDING") notifySupportersLater(me.salonId, kindOf(hold.reason));
  } catch (err) {
    console.error("[consult]", err);
    return { error: "送れませんでした。少し時間をおいてもう一度お試しください。" };
  }
  revalidatePath("/c/chat");
  return {};
}

/** 考え方を開いた。先生には人数だけが見える */
export async function markIdeaSeen(ideaId: string) {
  const me = await requireSalonUser("CLIENT");
  await recordView(me, String(ideaId).slice(0, 40));
}

// ---- 今日のワーク・イベント（最終プラットフォームのかんたん版） ----

export async function submitWork(fd: FormData) {
  const me = await requireSalonUser("CLIENT");
  const body = String(fd.get("body") ?? "").trim().slice(0, 2000);
  const moodN = Number(fd.get("mood"));
  const mood = Number.isInteger(moodN) && moodN >= 1 && moodN <= 5 ? moodN : null;
  if (!body) redirect("/c?work=empty");
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } });
  const prompt = salon.dailyWork || DEFAULT_WORK;
  const day = jstDay(new Date());
  const rewriting = await prisma.workEntry.findUnique({ where: { clientId_day: { clientId: me.id, day } }, select: { id: true } });
  // 1日1回。同じ日に書き直したときは上書きする（先生のひとことは残す）
  await prisma.workEntry.upsert({
    where: { clientId_day: { clientId: me.id, day } },
    create: { salonId: me.salonId, clientId: me.id, day, prompt, body, mood },
    update: { body, mood, prompt },
  });
  if (!rewriting) notifySupportersLater(me.salonId, "work");
  revalidatePath("/c");
  revalidatePath("/c/records");
  redirect("/c?work=saved");
}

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
          where: { id: eventId, salonId: me.salonId, cancelledAt: null, startsAt: { gt: new Date() } },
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

export async function leaveEvent(fd: FormData) {
  const me = await requireSalonUser("CLIENT");
  const eventId = String(fd.get("eventId") ?? "");
  await prisma.eventEntry.deleteMany({ where: { eventId, clientId: me.id, event: { startsAt: { gt: new Date() } } } });
  revalidatePath("/c");
  revalidatePath("/c/events");
  redirect("/c/events?event=left");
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
