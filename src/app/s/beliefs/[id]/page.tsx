import { notFound } from "next/navigation";
import type { Choice } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { dayLabel, daysAgo } from "@/lib/time";
import { BackHead } from "@/components/BackHead";

const RESULT: Record<Choice, string> = {
  SEND_AS_IS: "このまま送りました",
  EDIT_SEND: "直して送りました",
  OWN: "先生が自分で書いて送りました",
  INVITE_SESSION: "個別セッションに誘いました",
};
const MAX = 30;

/** この考え方が、どの返事に使われたか */
export default async function UsedPage({ params }: PageProps<"/s/beliefs/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const belief = await prisma.belief.findFirst({ where: { id, salonId: me.salonId } });
  if (!belief) notFound();
  const where = { salonId: me.salonId, createdAt: { gte: daysAgo(30) }, beliefsUsed: { has: belief.title } };
  const [count, items] = await Promise.all([
    prisma.holdItem.count({ where }),
    prisma.holdItem.findMany({ where, orderBy: { createdAt: "desc" }, take: MAX, include: { client: { select: { name: true } }, message: { select: { body: true } }, approvalLog: { select: { choice: true, sentText: true } } } }),
  ]);
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/beliefs/list" title="使われた返事" />
      <div>
        <p className="phrase break-words text-[22px] font-bold leading-snug">{belief.title}</p>
        <p className="mt-1.5 text-sm text-gray-600">
          この30日で、{count}回使いました{count > MAX && `（新しい${MAX}件を出しています）`}
        </p>
      </div>
      {items.map((h) => (
        <article key={h.id} className="border-t border-gray-200 pt-4">
          <p className="text-xs text-gray-600">
            {h.client.name}さんへの返事・{dayLabel(h.createdAt)}
          </p>
          <p className="mt-2 line-clamp-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-600">相談：{h.message.body}</p>
          <p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-brand-50 p-4 text-[15px] leading-relaxed">{h.approvalLog?.sentText ?? h.draft}</p>
          <p className="mt-2 text-xs font-bold text-brand-700">{h.approvalLog ? RESULT[h.approvalLog.choice] : h.status === "DONE" ? "分身が自動で送りました" : "まだ送っていません（下書き）"}</p>
        </article>
      ))}
    </div>
  );
}
