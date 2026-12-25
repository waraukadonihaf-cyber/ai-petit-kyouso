"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Choice } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { resolveHold } from "@/lib/approval";
import { refreshDigestLater } from "@/lib/digest";

const CHOICES: Choice[] = ["SEND_AS_IS", "EDIT_SEND", "OWN", "INVITE_SESSION"];

export async function resolveAction(_prev: { error?: string }, fd: FormData): Promise<{ error?: string }> {
  const me = await requireSalonUser("SUPPORTER");
  const choice = String(fd.get("choice")) as Choice;
  if (!CHOICES.includes(choice)) return { error: "操作を選んでください" };
  try {
    const clientId = await resolveHold({
      holdItemId: String(fd.get("holdItemId")),
      actorId: me.id,
      salonId: me.salonId,
      choice,
      text: String(fd.get("text") ?? ""),
      ideaId: String(fd.get("ideaId") ?? ""),
      note: String(fd.get("note") ?? ""),
      openedAt: Number(fd.get("openedAt") ?? 0),
    });
    const text = String(fd.get("text") ?? "").trim().slice(0, 1000);
    if (choice === "INVITE_SESSION" && fd.get("keepInvite") && text) {
      await prisma.salon.update({ where: { id: me.salonId }, data: { sessionInviteText: text } });
    }
    refreshDigestLater(clientId);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "送信できませんでした" };
  }
  revalidatePath("/s", "layout");
  redirect("/s/queue?done=1");
}
