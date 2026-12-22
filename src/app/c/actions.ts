"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { hashToken, requireSalonUser, startSession } from "@/lib/auth";
import { handleClientMessage } from "@/lib/consult";
import { hashPassword, normalizeLoginId, passwordProblem } from "@/lib/password";

export async function acceptInvite(fd: FormData) {
  const token = String(fd.get("token") ?? "");
  const name = String(fd.get("name") ?? "").trim().slice(0, 30);
  if (!name || fd.get("agree") !== "on") redirect(`/c/invite/${token}?error=1`);
  const loginId = normalizeLoginId(String(fd.get("loginId") ?? ""));
  if (!loginId) redirect(`/c/invite/${token}?error=id`);
  if (passwordProblem(String(fd.get("password") ?? ""), String(fd.get("password2") ?? ""))) {
    redirect(`/c/invite/${token}?error=pw`);
  }
  if (await prisma.user.findUnique({ where: { loginId } })) redirect(`/c/invite/${token}?error=taken`);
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
  redirect("/c/start");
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
    await handleClientMessage(me.id, body);
  } catch (err) {
    console.error("[consult]", err);
    return { error: "送れませんでした。少し時間をおいてもう一度お試しください。" };
  }
  revalidatePath("/c/chat");
  return {};
}
