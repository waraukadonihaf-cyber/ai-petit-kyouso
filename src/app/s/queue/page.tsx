import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";

/** 前の「返す」のアドレス。通知や運営からの連絡のリンクが、ここを開く。返事を待っている人は「相談者」に出る */
export default async function QueuePage({ searchParams }: PageProps<"/s/queue">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await searchParams;
  const hold = typeof id === "string" ? await prisma.holdItem.findFirst({ where: { id, salonId: me.salonId }, select: { clientId: true } }) : null;
  redirect(hold ? `/s/clients/${hold.clientId}` : "/s/clients?g=wait");
}
