"use server";

import type { Role } from "@prisma/client";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser, endSession, homeFor, loginPathFor, startSession } from "@/lib/auth";
import { normalizeLoginId } from "@/lib/loginId";
import { verifyPassword } from "@/lib/password";
import { ROLE_LABEL } from "@/lib/roles";

export async function logout() {
  const me = await currentUser();
  await endSession();
  redirect(me ? loginPathFor(me.role) : "/login");
}

/** entrance は、合っていたのに入口だけ違ったときの、正しい入口 */
export type LoginState = { error?: string; entrance?: { href: string; label: string } };

/** 決まったURLからIDとパスワードで入る。入口の役割と、その人の役割が合うときだけ入れる */
export async function loginWithPassword(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const role = String(fd.get("role")) as Role;
  if (!["OPS", "SUPPORTER", "CLIENT"].includes(role)) return { error: "入れませんでした。" };
  const loginId = normalizeLoginId(String(fd.get("loginId") ?? ""));
  const password = String(fd.get("password") ?? "");
  const user = loginId ? await prisma.user.findUnique({ where: { loginId } }) : null;
  const ok = user && (await verifyPassword(password, user.passwordHash));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 1500)); // 何度も試されにくくする
    return { error: "IDかパスワードが違います。パスワードは「見る」を押すと、確かめられます。" };
  }
  if (user.role !== role) {
    return { error: `このIDは、${ROLE_LABEL[user.role]}のIDです。`, entrance: { href: loginPathFor(user.role), label: `${ROLE_LABEL[user.role]}のログイン画面へ` } };
  }
  await startSession(user.id);
  redirect(homeFor(user.role));
}
