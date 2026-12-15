"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSalonActor, ViewOnlyError } from "@/lib/auth";
import { issueInviteLink } from "@/lib/tokens";
import type { LinkResult } from "@/components/LinkForm";

export async function createInvite(_prev: LinkResult, fd: FormData): Promise<LinkResult> {
  let me;
  try {
    me = await requireSalonActor("SUPPORTER");
  } catch (err) {
    if (err instanceof ViewOnlyError) return { error: err.message };
    throw err;
  }
  const label = String(fd.get("label") ?? "").trim().slice(0, 60);
  const link = await issueInviteLink(me.salonId, me.id, label);
  revalidatePath("/s/invites");
  return { link, note: "この相談者さん専用のリンクです。一度だけ使えて、14日で期限が切れます。" };
}

export async function revokeInvite(fd: FormData) {
  const me = await requireSalonActor("SUPPORTER");
  await prisma.loginToken.updateMany({
    where: { id: String(fd.get("id")), salonId: me.salonId, purpose: "invite" },
    data: { revokedAt: new Date() },
  });
  revalidatePath("/s/invites");
}
