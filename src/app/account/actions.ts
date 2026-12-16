"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { baseUrl, currentUser, loginPathFor } from "@/lib/auth";
import { hashPassword, normalizeLoginId, passwordProblem } from "@/lib/password";

export type AccountState = { error?: string; done?: string };

/** ログインIDとパスワードを決める・変える */
export async function saveLogin(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const me = await currentUser();
  if (!me) return { error: "ログインし直してください。" };
  const loginId = normalizeLoginId(String(fd.get("loginId") ?? ""));
  if (!loginId) return { error: "ログインIDは、半角の英数字（と . _ -）で3〜30文字にしてください。" };
  const pw = String(fd.get("password") ?? "");
  const problem = passwordProblem(pw, String(fd.get("password2") ?? ""));
  if (problem) return { error: problem };
  try {
    await prisma.user.update({ where: { id: me.id }, data: { loginId, passwordHash: await hashPassword(pw) } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { error: "このログインIDはほかの人が使っています。別のIDにしてください。" };
    }
    throw e;
  }
  return { done: `保存しました。次からは ${baseUrl()}${loginPathFor(me.role)} から、ID「${loginId}」とパスワードで入れます。` };
}
