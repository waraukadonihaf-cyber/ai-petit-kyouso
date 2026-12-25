"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { refreshDigestLater } from "@/lib/digest";
import { prisma } from "@/lib/db";
import { attachId } from "@/lib/ideaData";
import { requireSalonUser } from "@/lib/auth";

async function ownClient(clientId: string) {
  const me = await requireSalonUser("SUPPORTER");
  const client = await prisma.user.findFirst({ where: { id: clientId, salonId: me.salonId, role: "CLIENT" } });
  if (!client) throw new Error("見つかりません");
  return { me, client };
}

export async function saveProfile(fd: FormData) {
  const { client } = await ownClient(String(fd.get("clientId")));
  const s = (k: string) => String(fd.get(k) ?? "").trim().slice(0, 1000);
  await prisma.user.update({
    where: { id: client.id },
    data: {
      concern: s("concern"),
      goal: s("goal"),
      caution: s("caution"),
      worsenedBefore: fd.get("worsenedBefore") === "on",
    },
  });
  revalidatePath(`/s/clients/${client.id}`);
  redirect(`/s/clients/${client.id}?tab=about`);
}

export async function addNote(fd: FormData) {
  const { me, client } = await ownClient(String(fd.get("clientId")));
  const body = String(fd.get("body") ?? "").trim().slice(0, 2000);
  if (body) await prisma.supporterNote.create({ data: { clientId: client.id, authorId: me.id, body } });
  revalidatePath(`/s/clients/${client.id}`);
}

/** 確認待ちを通さずに、先生から相談者へメッセージを送る */
export async function sendDirect(fd: FormData) {
  const { me, client } = await ownClient(String(fd.get("clientId")));
  const body = String(fd.get("body") ?? "").trim().slice(0, 4000);
  if (body) {
    await prisma.message.create({ data: { salonId: me.salonId, clientId: client.id, sender: "SUPPORTER", body, ideaId: await attachId(me.salonId, String(fd.get("ideaId") ?? "")) } });
    refreshDigestLater(client.id);
  }
  revalidatePath(`/s/clients/${client.id}`);
}
