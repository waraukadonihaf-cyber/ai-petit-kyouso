"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CATEGORY_NAME_MAX, addCategory, discardPending, moveCategoryUp, publishIdeaContent, saveIdeaContent, unpublishIdea, type IdeaInput, type StoreResult } from "@/lib/ideaStore";

const s = (fd: FormData, k: string, max = 40) => String(fd.get(k) ?? "").trim().slice(0, max);

/** 書いている途中の自動保存。相談者の画面は変わらない */
export async function autosaveIdea(input: IdeaInput): Promise<StoreResult> {
  const me = await requireSalonUser("SUPPORTER");
  return saveIdeaContent(me.salonId, input);
}

/** 相談者に見せる・直したものに入れかえる。足りないものがあれば error を返す */
export async function publishIdea(input: IdeaInput): Promise<{ error: string }> {
  const me = await requireSalonUser("SUPPORTER");
  const before = input.id ? await prisma.idea.findFirst({ where: { id: String(input.id), salonId: me.salonId }, select: { publishedAt: true } }) : null;
  const r = await publishIdeaContent(me.salonId, input);
  if (r.error !== undefined) return { error: r.error };
  redirect(`/s/ideas?saved=${before?.publishedAt ? "replaced" : "public"}`);
}

export async function discardEdit(id: string) {
  const me = await requireSalonUser("SUPPORTER");
  await discardPending(me.salonId, String(id));
  redirect(`/s/ideas/${encodeURIComponent(String(id))}`);
}

export async function hideIdea(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  await unpublishIdea(me.salonId, s(fd, "id"));
  redirect("/s/ideas?tab=draft&saved=hidden");
}

export async function deleteIdea(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.idea.deleteMany({ where: { id: s(fd, "id"), salonId: me.salonId } });
  redirect("/s/ideas?saved=deleted");
}

export async function pinIdea(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  const id = s(fd, "id");
  const pinnedAt = fd.get("pin") === "1" ? new Date() : null;
  await prisma.idea.updateMany({ where: { id, salonId: me.salonId, publishedAt: { not: null } }, data: { pinnedAt } });
  redirect(`/s/ideas/${encodeURIComponent(id)}?saved=${pinnedAt ? "pinned" : "unpinned"}`);
}

export async function saveToday(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.salon.update({ where: { id: me.salonId }, data: { dailyWord: s(fd, "dailyWord", 300), dailyWork: s(fd, "dailyWork", 500) } });
  redirect("/s/ideas?saved=today");
}

export async function createCategory(name: string): Promise<{ id: string; name: string } | null> {
  const me = await requireSalonUser("SUPPORTER");
  const c = await addCategory(me.salonId, String(name));
  return c && { id: c.id, name: c.name };
}

/** カテゴリーの画面のボタンはすべてここへ来る。どれを押しても、書きかえた名前は残す */
export async function saveCategories(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  const all = await prisma.ideaCategory.findMany({ where: { salonId: me.salonId } });
  const names = new Map(all.map((c) => [c.id, c.name]));
  let same = false;
  for (const c of all) {
    const name = s(fd, `name:${c.id}`, CATEGORY_NAME_MAX);
    if (!name || name === c.name) continue;
    if ([...names].some(([id, n]) => id !== c.id && n === name)) {
      same = true;
      continue;
    }
    await prisma.ideaCategory.update({ where: { id: c.id }, data: { name } });
    names.set(c.id, name);
  }
  if (s(fd, "newName")) await addCategory(me.salonId, s(fd, "newName"));
  const [op, id = ""] = s(fd, "op", 60).split(":");
  if (op === "up") await moveCategoryUp(me.salonId, id);
  if (op === "remove") await prisma.ideaCategory.deleteMany({ where: { id, salonId: me.salonId } });
  redirect(`/s/ideas/categories?saved=${same ? "same" : op === "remove" ? "removed" : "ok"}${s(fd, "from") === "beliefs" ? "&from=beliefs" : ""}`);
}
