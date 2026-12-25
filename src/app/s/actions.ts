"use server";

import { revalidatePath } from "next/cache";
import { requireSalonUser } from "@/lib/auth";
import { addNote } from "@/lib/opsNotes";

/** 運営からのひとことに返事をする */
export async function replyToOps(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  await addNote(me.salonId, me.id, false, String(fd.get("body") ?? ""));
  revalidatePath("/s");
}
