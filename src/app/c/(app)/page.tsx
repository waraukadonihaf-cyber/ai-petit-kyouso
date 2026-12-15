import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";

export default async function ClientHome() {
  const me = await requireSalonUser("CLIENT");
  const [salon, pending, lastReply] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.holdItem.count({ where: { clientId: me.id, status: "PENDING" } }),
    prisma.message.findFirst({
      where: { clientId: me.id, sender: { in: ["SUPPORTER", "AI"] } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-stone-600">こんにちは、{me.name}さん</p>

      <section className="card space-y-1">
        <p className="text-xs text-stone-500">今日のことば</p>
        <p className="text-lg font-medium leading-relaxed">{salon.dailyWord || "ひとりで抱えなくて大丈夫。"}</p>
        <p className="text-right text-xs text-stone-500">— {salon.supporterName}</p>
      </section>

      <section className="card space-y-1">
        <p className="text-xs text-stone-500">今日のワーク</p>
        <p className="text-sm leading-relaxed">{salon.dailyWork || "いま感じていることを、三行だけ書き出してみましょう。"}</p>
      </section>

      {pending > 0 ? (
        <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-900">{salon.supporterName}が、あなたの相談を確認中です。</p>
      ) : (
        lastReply && (
          <Link href="/c/chat" className="block rounded-lg bg-teal-50 p-3 text-sm text-teal-900">
            {salon.supporterName}から返信が届いています →
          </Link>
        )
      )}

      <Link href="/c/chat" className="btn-primary w-full py-3 text-base">
        相談する
      </Link>
      {!me.diagnosis && (
        <Link href="/c/start" className="block text-center text-sm text-teal-700 underline">
          かんたん悩み診断に答える
        </Link>
      )}
    </div>
  );
}
