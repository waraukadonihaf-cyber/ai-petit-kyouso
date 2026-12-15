"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Choice } from "@prisma/client";
import { requireSalonActor, ViewOnlyError } from "@/lib/auth";
import { resolveHold } from "@/lib/approval";

const CHOICES: Choice[] = ["SEND_AS_IS", "EDIT_SEND", "OWN", "INVITE_SESSION"];

export async function resolveAction(_prev: { error?: string }, fd: FormData): Promise<{ error?: string }> {
  let me;
  try {
    me = await requireSalonActor("SUPPORTER");
  } catch (err) {
    if (err instanceof ViewOnlyError) return { error: err.message };
    throw err;
  }
  const choice = String(fd.get("choice")) as Choice;
  if (!CHOICES.includes(choice)) return { error: "操作を選んでください" };
  try {
    await resolveHold({
      holdItemId: String(fd.get("holdItemId")),
      actorId: me.id,
      salonId: me.salonId,
      choice,
      text: String(fd.get("text") ?? ""),
      note: String(fd.get("note") ?? ""),
      openedAt: Number(fd.get("openedAt") ?? 0),
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "送信できませんでした" };
  }
  revalidatePath("/s", "layout");
  redirect("/s/queue?done=1");
}
