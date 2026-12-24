"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { accountPathFor, currentUser } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { LOGIN_ID_PROBLEM, LOGIN_ID_TAKEN, normalizeLoginId, passwordProblem } from "@/lib/loginId";
import type { RegisterState } from "@/lib/register";

const SIGNED_OUT = "ログインが切れています。もう一度ログインしてください。";

/** ほかの人が使っているログインIDなら false */
async function saveUser(id: string, data: { loginId?: string; passwordHash?: string }): Promise<boolean> {
  try {
    await prisma.user.update({ where: { id }, data });
    return true;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return false;
    throw e;
  }
}

/** はじめての登録：ログインIDとパスワードを決める（先生・運営） */
export async function registerLogin(_prev: RegisterState, fd: FormData): Promise<RegisterState> {
  const me = await currentUser();
  if (!me) return { error: SIGNED_OUT };
  const loginId = normalizeLoginId(String(fd.get("loginId") ?? ""));
  if (!loginId) return { error: LOGIN_ID_PROBLEM, at: "id" };
  const password = String(fd.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem, at: "password" };
  if (!(await saveUser(me.id, { loginId, passwordHash: await hashPassword(password) }))) return { error: LOGIN_ID_TAKEN, at: "id" };
  redirect("/account?done=first");
}

export type ChangeState = { error?: string; done?: string };

/** パスワードだけを決め直す（ログインリンクから入ったとき） */
export async function resetPassword(_prev: ChangeState, fd: FormData): Promise<ChangeState> {
  const result = await changePassword(_prev, fd);
  if (result.error) return result;
  redirect("/account?done=reset");
}

export async function changePassword(_prev: ChangeState, fd: FormData): Promise<ChangeState> {
  const me = await currentUser();
  if (!me) return { error: SIGNED_OUT };
  const password = String(fd.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  await saveUser(me.id, { passwordHash: await hashPassword(password) });
  return { done: "パスワードを変えました。つぎのログインから使います。" };
}

export async function changeLoginId(_prev: ChangeState, fd: FormData): Promise<ChangeState> {
  const me = await currentUser();
  if (!me) return { error: SIGNED_OUT };
  const loginId = normalizeLoginId(String(fd.get("loginId") ?? ""));
  if (!loginId) return { error: LOGIN_ID_PROBLEM };
  if (!(await saveUser(me.id, { loginId }))) return { error: LOGIN_ID_TAKEN };
  revalidatePath(accountPathFor(me.role));
  return { done: `ログインIDを「${loginId}」に変えました。つぎのログインから使います。` };
}
