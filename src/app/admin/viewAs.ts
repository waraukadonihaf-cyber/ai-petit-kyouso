"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { clearViewCookie, homeFor, makeViewValue, realUser, requireActor, setViewCookie, viewAsState } from "@/lib/auth";

/** 運営だけ：先生・相談者の画面を「見るだけ」で開く。記録を残す */
export async function startViewAs(fd: FormData) {
  const ops = await requireActor("OPS");
  const target = await prisma.user.findUnique({ where: { id: String(fd.get("userId") ?? "") } });
  if (!target || target.role === "OPS") redirect("/admin");
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 200);
  const log = await prisma.viewAsLog.create({ data: { opsId: ops.id, targetId: target.id, reason } });
  await setViewCookie(makeViewValue(ops.id, target.id, log.id));
  redirect(homeFor(target.role));
}

/** 表示をやめて運営の画面にもどる */
export async function stopViewAs() {
  const view = await viewAsState();
  if (view) {
    await prisma.viewAsLog.updateMany({ where: { id: view.logId, endedAt: null }, data: { endedAt: new Date() } });
  }
  await clearViewCookie();
  const real = await realUser();
  redirect(real?.role === "OPS" ? "/admin" : "/login");
}
