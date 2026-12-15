"use server";

import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { homeFor, makeSessionValue, startSession } from "@/lib/auth";
import { DEV_UNLOCK_COOKIE, devSwitchEnabled, isUnlocked } from "@/lib/devSwitch";


/** テスト環境の合言葉（SETUP_SECRET）を一度入れると、このブラウザで切り替えが使えるようになる */
export async function unlockSwitcher(fd: FormData) {
  if (!devSwitchEnabled()) notFound();
  const expected = process.env.SETUP_SECRET ?? "";
  const given = String(fd.get("secret") ?? "");
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (!expected || a.length !== b.length || !timingSafeEqual(a, b)) redirect("/dev/switch?error=1");
  const jar = await cookies();
  jar.set(DEV_UNLOCK_COOKIE, makeSessionValue("dev-unlock"), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  redirect("/dev/switch");
}

export async function switchTo(fd: FormData) {
  if (!devSwitchEnabled() || !(await isUnlocked())) notFound();
  const user = await prisma.user.findUnique({ where: { id: String(fd.get("userId")) } });
  if (!user) redirect("/dev/switch");
  await startSession(user.id);
  redirect(homeFor(user.role));
}
