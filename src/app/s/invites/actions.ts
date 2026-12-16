"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { issueInviteLink, issueStaffLink } from "@/lib/tokens";
import type { LinkResult } from "@/components/LinkForm";

export async function createInvite(_prev: LinkResult, fd: FormData): Promise<LinkResult> {
  const me = await requireSalonUser("SUPPORTER");
  const label = String(fd.get("label") ?? "").trim().slice(0, 60);
  const link = await issueInviteLink(me.salonId, me.id, label);
  revalidatePath("/s/invites");
  return { link, note: "この相談者さん専用のリンクです。一度だけ使えて、14日で期限が切れます。登録のときに、ログインIDとパスワードを決めてもらいます。" };
}

export async function revokeInvite(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.loginToken.updateMany({
    where: { id: String(fd.get("id")), salonId: me.salonId, purpose: "invite" },
    data: { revokedAt: new Date() },
  });
  revalidatePath("/s/invites");
}

/** パスワードを忘れた相談者に、ログインリンクを出し直す（開くとパスワードを決め直せる） */
export async function reissueClientLink(_prev: LinkResult, fd: FormData): Promise<LinkResult> {
  const me = await requireSalonUser("SUPPORTER");
  const client = await prisma.user.findFirst({ where: { id: String(fd.get("clientId")), salonId: me.salonId, role: "CLIENT" } });
  if (!client) return { error: "相談者が見つかりません" };
  const link = await issueStaffLink(client.id, me.id, `${client.name}さん（出し直し）`);
  return { link, note: `${client.name}さん専用のログインリンクです。30日間使えます。開いたあと、パスワードを決め直してもらってください。` };
}
