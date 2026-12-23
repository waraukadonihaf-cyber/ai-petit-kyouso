"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { startSession } from "@/lib/auth";

function secretOk(given: string): boolean {
  const expected = process.env.SETUP_SECRET ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return !!expected && a.length === b.length && timingSafeEqual(a, b);
}

/** 合言葉を何度も試されにくくするため、まちがえたときは少し待たせる */
const slowDown = () => new Promise((r) => setTimeout(r, 2000));

export async function setupFirstOperator(formData: FormData) {
  const given = String(formData.get("secret") ?? "");
  const name = String(formData.get("name") ?? "").trim().slice(0, 50);
  if (!name || !secretOk(given)) {
    await slowDown();
    redirect("/setup?error=1");
  }

  const user = await prisma.$transaction(async (tx) => {
    if ((await tx.user.count({ where: { role: "OPS" } })) > 0) return null;
    return tx.user.create({ data: { name, role: "OPS" } });
  });
  if (!user) redirect("/setup");
  await startSession(user.id);
  redirect("/account?first=1");
}

/**
 * 運営の入り直し：ログインリンクをなくした運営が、
 * サーバーの合言葉（SETUP_SECRET）と自分の運営名で入り直す。
 * 運営アカウントにしか入れない（先生・相談者には入れない）。
 */
export async function recoverOperator(formData: FormData) {
  const given = String(formData.get("secret") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!name || !secretOk(given)) {
    await slowDown();
    redirect("/setup?error=1");
  }
  const ops = await prisma.user.findMany({ where: { role: "OPS", name }, orderBy: { createdAt: "asc" }, take: 1 });
  if (ops.length === 0) {
    await slowDown();
    redirect("/setup?error=1");
  }
  await startSession(ops[0].id);
  redirect(ops[0].passwordHash ? "/account?reset=1" : "/account?first=1");
}
