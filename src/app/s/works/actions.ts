"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";

export async function replyWork(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  const id = String(fd.get("id") ?? "");
  const reply = String(fd.get("reply") ?? "").trim().slice(0, 1000);
  if (!reply) return;
  await prisma.workEntry.updateMany({ where: { id, salonId: me.salonId }, data: { reply, repliedAt: new Date() } });
  revalidatePath("/s/works");
  revalidatePath("/s");
}
