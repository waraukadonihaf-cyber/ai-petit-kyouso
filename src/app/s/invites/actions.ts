"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { LABEL_MAX, MEMO_MAX } from "@/lib/invites";
import { fmtDay } from "@/lib/labels";
import { issueInviteLink, issueStaffLink, reissueInviteLink } from "@/lib/tokens";
import type { LinkResult } from "@/components/LinkForm";

export type InviteResult = { link: string; until: string } | { error: string };

function fields(fd: FormData) {
  return {
    label: String(fd.get("label") ?? "").trim().slice(0, LABEL_MAX),
    memo: String(fd.get("memo") ?? "").trim().slice(0, MEMO_MAX),
  };
}

export async function createInvite(fd: FormData): Promise<InviteResult> {
  const me = await requireSalonUser("SUPPORTER");
  const { label, memo } = fields(fd);
  const { link, expiresAt } = await issueInviteLink(me.salonId, me.id, label, memo);
  revalidatePath("/s/invites");
  return { link, until: fmtDay(expiresAt) };
}

export async function reissueInvite(id: string): Promise<InviteResult> {
  const me = await requireSalonUser("SUPPORTER");
  const made = await reissueInviteLink(String(id), me.salonId, me.id);
  revalidatePath("/s/invites");
  if (!made) return { error: "この人は、もう登録がすんでいます。画面を開き直してください。" };
  return { link: made.link, until: fmtDay(made.expiresAt) };
}

export async function saveInvite(id: string, fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.loginToken.updateMany({ where: { id: String(id), salonId: me.salonId, purpose: "invite" }, data: fields(fd) });
  revalidatePath("/s/invites");
}

export async function revokeInvite(id: string) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.loginToken.updateMany({
    where: { id: String(id), salonId: me.salonId, purpose: "invite", usedAt: null },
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
