import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { chatStamp } from "@/lib/chatStamp";
import { ChatWatch } from "@/components/ChatWatch";
import { WaitingList, filterOf } from "./WaitingList";

export default async function QueuePage({ searchParams }: PageProps<"/s/queue">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  // お知らせなどから1件を開くときは、その人とのチャットへ
  if (typeof sp.id === "string") {
    const hold = await prisma.holdItem.findFirst({ where: { id: sp.id, salonId: me.salonId }, select: { clientId: true } });
    redirect(hold ? `/s/clients/${hold.clientId}?from=queue` : "/s/queue");
  }

  const stamp = await chatStamp(me); // 中身より先に取る。あとから届いた分は、次の確認で出る

  // スマホでは一覧だけ。返しているうちに相手が入れかわらないように、チャットは人を選んでから開く
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[360px_minmax(0,1fr)]">
      <ChatWatch stamp={stamp} />
      <WaitingList salonId={me.salonId} filter={filterOf(sp.reason)} />
      <p className="hidden pt-14 text-sm text-gray-600 lg:block">人を選ぶと、ここにチャットが出ます。</p>
    </div>
  );
}
