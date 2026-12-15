"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSalonActor } from "@/lib/auth";

const s = (fd: FormData, k: string, max = 2000) => String(fd.get(k) ?? "").trim().slice(0, max);

function autonomyFrom(fd: FormData, phase1: boolean) {
  const n = Number(fd.get("autonomy") ?? 2);
  const v = [1, 2, 3].includes(n) ? n : 2;
  return phase1 && v === 3 ? 2 : v; // フェーズ1中は「自動で送る」を選べない
}

export async function addBelief(fd: FormData) {
  const me = await requireSalonActor("SUPPORTER");
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } });
  const title = s(fd, "title", 100);
  if (!title) return;
  await prisma.belief.create({
    data: {
      salonId: me.salonId,
      title,
      summary: s(fd, "summary", 300),
      body: s(fd, "body"),
      autonomy: autonomyFrom(fd, salon.phase1HoldAll),
    },
  });
  revalidatePath("/s/beliefs");
}

export async function updateBelief(fd: FormData) {
  const me = await requireSalonActor("SUPPORTER");
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } });
  const id = s(fd, "id", 40);
  const title = s(fd, "title", 100);
  if (!title) return;
  await prisma.belief.updateMany({
    where: { id, salonId: me.salonId },
    data: {
      title,
      summary: s(fd, "summary", 300),
      body: s(fd, "body"),
      autonomy: autonomyFrom(fd, salon.phase1HoldAll),
      active: fd.get("active") === "on",
    },
  });
  revalidatePath("/s/beliefs");
}

export async function saveStyle(fd: FormData) {
  const me = await requireSalonActor("SUPPORTER");
  await prisma.salon.update({
    where: { id: me.salonId },
    data: {
      wordsUse: s(fd, "wordsUse", 500),
      wordsAvoid: s(fd, "wordsAvoid", 500),
      howToCall: s(fd, "howToCall", 50) || "〇〇さん",
      dailyWord: s(fd, "dailyWord", 300),
      dailyWork: s(fd, "dailyWork", 500),
      sessionInviteText: s(fd, "sessionInviteText", 1000),
    },
  });
  revalidatePath("/s/beliefs");
}
