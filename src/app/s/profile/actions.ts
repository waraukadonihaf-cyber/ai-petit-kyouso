"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/platform";

export async function saveSalonProfile(fd: FormData) {
  const me = await requireSalonUser("SUPPORTER");
  const s = (k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);
  const category = CATEGORIES.some((c) => c.name === s("category", 50)) ? s("category", 50) : "";
  await prisma.salon.update({
    where: { id: me.salonId },
    data: {
      category,
      catchphrase: s("catchphrase", 80),
      intro: s("intro", 2000),
      isPublic: fd.get("isPublic") === "on",
    },
  });
  revalidatePath("/s/profile");
  revalidatePath("/");
  redirect("/s/profile?saved=1");
}
