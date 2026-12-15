"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { startSession } from "@/lib/auth";

export async function setupFirstOperator(formData: FormData) {
  const expected = process.env.SETUP_SECRET ?? "";
  const given = String(formData.get("secret") ?? "");
  const name = String(formData.get("name") ?? "").trim().slice(0, 50);
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (!expected || !name || a.length !== b.length || !timingSafeEqual(a, b)) redirect("/setup?error=1");

  const user = await prisma.$transaction(async (tx) => {
    if ((await tx.user.count({ where: { role: "OPS" } })) > 0) return null;
    return tx.user.create({ data: { name, role: "OPS" } });
  });
  if (!user) redirect("/login");
  await startSession(user.id);
  redirect("/admin");
}
