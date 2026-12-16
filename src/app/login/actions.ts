"use server";

import type { Role } from "@prisma/client";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser, endSession, homeFor, loginPathFor, startSession } from "@/lib/auth";
import { normalizeLoginId, verifyPassword } from "@/lib/password";

export async function logout() {
  const me = await currentUser();
  await endSession();
  redirect(me ? loginPathFor(me.role) : "/login");
}

export type LoginState = { error?: string; loginId?: string };

/** 決まったURLからIDとパスワードで入る。入口の役割と、その人の役割が合うときだけ入れる */
export async function loginWithPassword(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const role = String(fd.get("role")) as Role;
  if (!["OPS", "SUPPORTER", "CLIENT"].includes(role)) return { error: "入れませんでした。" };
  const loginId = normalizeLoginId(String(fd.get("loginId") ?? ""));
  const password = String(fd.get("password") ?? "");
  const user = loginId ? await prisma.user.findUnique({ where: { loginId } }) : null;
  const ok = user && user.role === role && (await verifyPassword(password, user.passwordHash));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 1500)); // 何度も試されにくくする
    return { error: "IDかパスワードが違います。", loginId: String(fd.get("loginId") ?? "").slice(0, 60) };
  }
  await startSession(user.id);
  redirect(homeFor(user.role));
}
