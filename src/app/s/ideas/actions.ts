"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { youtubeId } from "@/lib/ideas";

const s = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);

export type IdeaFormState = { error?: string };

/** 新しく載せる・書き直す（id があれば書き直し） */
export async function saveIdea(_prev: IdeaFormState, fd: FormData): Promise<IdeaFormState> {
  const me = await requireSalonUser("SUPPORTER");
  const id = s(fd, "id", 40);
  const existing = id ? await prisma.idea.findFirst({ where: { id, salonId: me.salonId } }) : null;
  if (id && !existing) return { error: "見つかりませんでした。一覧からもう一度開いてください。" };

  const kind = existing?.kind ?? (s(fd, "kind", 10) === "VIDEO" ? "VIDEO" : "TEXT");
  const title = s(fd, "title", 100);
  const body = s(fd, "body", 10000);
  const videoId = kind === "VIDEO" ? youtubeId(s(fd, "link", 500)) : "";
  if (videoId === null) return { error: "YouTubeの動画のリンクを貼ってください。YouTubeの「共有」からコピーできます。" };
  if (!title) return { error: "タイトルを入れてください。" };
  if (kind === "TEXT" && !body) return { error: "相談者に見せる文章を書いてください。" };

  const publish = fd.get("publish") === "1";
  const data = {
    title,
    body,
    videoId,
    point: kind === "VIDEO" ? s(fd, "point", 300) : "",
    publishedAt: publish ? (existing?.publishedAt ?? new Date()) : null,
  };
  if (existing) {
    await prisma.idea.update({ where: { id: existing.id }, data });
  } else {
    const beliefId = s(fd, "beliefId", 40);
    const belief = beliefId ? await prisma.belief.findFirst({ where: { id: beliefId, salonId: me.salonId }, select: { id: true } }) : null;
    await prisma.idea.create({ data: { ...data, kind, salonId: me.salonId, beliefId: belief?.id } });
  }
  revalidatePath("/s/ideas");
  redirect(`/s/ideas?saved=${publish ? "public" : "draft"}`);
}

export async function deleteIdea(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.idea.deleteMany({ where: { id: s(fd, "id", 40), salonId: me.salonId } });
  revalidatePath("/s/ideas");
  redirect("/s/ideas?saved=deleted");
}
