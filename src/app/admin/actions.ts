"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { DEFAULT_CATEGORIES } from "@/lib/ideaStore";
import { requireRole } from "@/lib/auth";
import { addNote } from "@/lib/opsNotes";
import { STAFF_LINK_DAYS, issueStaffLink } from "@/lib/tokens";
import { fmtDay } from "@/lib/labels";
import type { LinkResult } from "@/components/LinkForm";

function str(fd: FormData, key: string, max = 200) {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}

/** サロンと先生を作り、先生のログインリンクを返す */
export async function createSalon(_prev: LinkResult, fd: FormData): Promise<LinkResult> {
  const ops = await requireRole("OPS");
  const salonName = str(fd, "salonName", 80);
  const supporterName = str(fd, "supporterName", 40);
  const personName = str(fd, "personName", 40) || supporterName;
  if (!salonName || !supporterName) return { error: "サロン名と表示名を入れてください" };

  const supporter = await prisma.$transaction(async (tx) => {
    const salon = await tx.salon.create({
      data: { name: salonName, supporterName, ideaCategories: { create: DEFAULT_CATEGORIES.map((name, order) => ({ name, order })) } },
    });
    return tx.user.create({ data: { name: personName, role: "SUPPORTER", salonId: salon.id } });
  });
  const link = await issueStaffLink(supporter.id, ops.id, "サロン作成時");
  revalidatePath("/admin", "layout");
  return { link, note: `${personName}さん（先生）用のログインリンクです。30日間、何度でも使えます。` };
}

/** 運営・先生・相談者のだれにでも、ログインリンクを出し直す */
export async function issueLinkFor(_prev: LinkResult, fd: FormData): Promise<LinkResult> {
  const ops = await requireRole("OPS");
  const userId = str(fd, "userId", 40);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { error: "相手を選んでください" };
  const link = await issueStaffLink(user.id, ops.id, "運営画面から発行");
  revalidatePath("/admin", "layout");
  return { link, until: fmtDay(new Date(Date.now() + STAFF_LINK_DAYS * 24 * 60 * 60 * 1000)) };
}

export async function addOperator(_prev: LinkResult, fd: FormData): Promise<LinkResult> {
  const ops = await requireRole("OPS");
  const name = str(fd, "name", 40);
  if (!name) return { error: "名前を入れてください" };
  const user = await prisma.user.create({ data: { name, role: "OPS" } });
  const link = await issueStaffLink(user.id, ops.id, "運営の追加");
  revalidatePath("/admin", "layout");
  return { link, note: `${name}さん（運営）用のログインリンクです。` };
}

export async function revokeToken(fd: FormData) {
  await requireRole("OPS");
  await prisma.loginToken.update({ where: { id: str(fd, "id", 40) }, data: { revokedAt: new Date() } });
  revalidatePath("/admin", "layout");
}

export async function updateSalonFlags(fd: FormData) {
  await requireRole("OPS");
  await prisma.salon.update({
    where: { id: str(fd, "salonId", 40) },
    data: {
      name: str(fd, "name", 80) || undefined,
      supporterName: str(fd, "supporterName", 40) || undefined,
      phase1HoldAll: fd.get("phase1HoldAll") === "on",
      showAiNote: fd.get("showAiNote") === "on",
    },
  });
  revalidatePath("/admin", "layout");
}

/** 先生のホームに出る、運営からのひとこと */
export async function sendOpsNote(fd: FormData) {
  const ops = await requireRole("OPS");
  await addNote(str(fd, "salonId", 40), ops.id, true, str(fd, "body", 1000));
  revalidatePath("/admin", "layout");
}

/** 先生からの返事を読んだ */
export async function markOpsNotesRead(fd: FormData) {
  await requireRole("OPS");
  await prisma.opsNote.updateMany({ where: { salonId: str(fd, "salonId", 40), fromOps: false, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/admin", "layout");
}

export async function saveSafety(fd: FormData) {
  await requireRole("OPS");
  const keywords = str(fd, "keywords", 5000);
  const helpMessage = str(fd, "helpMessage", 2000);
  await prisma.safetySetting.upsert({
    where: { id: "default" },
    create: { id: "default", keywords, helpMessage },
    update: { keywords, helpMessage },
  });
  revalidatePath("/admin", "layout");
}

export async function markNotificationsRead() {
  await requireRole("OPS");
  await prisma.notification.updateMany({ where: { readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/admin", "layout");
}
