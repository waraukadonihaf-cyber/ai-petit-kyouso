import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { reasonColor, reasonLabel } from "@/lib/labels";
import { daysAgo } from "@/lib/time";
import { clientStatus, statusColor } from "@/lib/clientStatus";
import { fmtEventDate } from "@/lib/platform";


export default async function SupporterHome() {
  const me = await requireSalonUser("SUPPORTER");
  const since = daysAgo(1);
  const [pending, handledYesterday, clients, lastMessages, newWorks, weekEvents] = await Promise.all([
    prisma.holdItem.findMany({
      where: { salonId: me.salonId, status: "PENDING" },
      include: { client: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.holdItem.count({ where: { salonId: me.salonId, createdAt: { gte: since } } }),
    prisma.user.findMany({ where: { salonId: me.salonId, role: "CLIENT" } }),
    prisma.message.groupBy({
      by: ["clientId"],
      where: { salonId: me.salonId, sender: "CLIENT" },
      _max: { createdAt: true },
    }),
    prisma.workEntry.findMany({
      where: { salonId: me.salonId, reply: "" },
      include: { client: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.event.findMany({
      where: { salonId: me.salonId, cancelledAt: null, startsAt: { gt: new Date(), lt: daysAgo(-7) } },
      include: { _count: { select: { entries: true } } },
      orderBy: { startsAt: "asc" },
    }),
  ]);

  const lastBy = new Map(lastMessages.map((m) => [m.clientId, m._max.createdAt]));
  const order = { CAUTION: 0, DIRECT: 1, NEW_BELIEF: 2, REVIEW: 3, NONE: 4 } as const;
  const sorted = [...pending].sort((a, b) => order[a.reason] - order[b.reason]);
  const drifting = clients.filter((c) => {
    const last = lastBy.get(c.id);
    const p = pending.filter((h) => h.clientId === c.id);
    return clientStatus(c, p, last ? { createdAt: last } : null) === "離れそう";
  });

  const today = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(new Date());

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-stone-500">{today}　おはようございます、{me.name}さん</p>
        <h1 className="text-2xl font-bold">今日あなたが判断すること：{pending.length}件</h1>
        <p className="text-sm text-stone-600">この24時間で分身が下書きした相談 {handledYesterday}件</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="相談者" value={`${clients.length}名`} />
        <Stat label="確認待ち" value={`${pending.length}件`} />
        <Stat label="離れそうな人" value={`${drifting.length}名`} />
      </div>

      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">確認待ち</h2>
          <Link href="/s/queue" className="text-sm text-teal-700 underline">
            すべて見る →
          </Link>
        </div>
        {sorted.length === 0 ? (
          <p className="text-sm text-stone-500">いまは確認待ちはありません。</p>
        ) : (
          <ul className="space-y-2">
            {sorted.slice(0, 5).map((h) => (
              <li key={h.id}>
                <Link href={`/s/queue?id=${h.id}`} className="block rounded-lg border border-stone-200 p-3 hover:bg-stone-50">
                  <span className={`badge ${reasonColor[h.reason]}`}>{reasonLabel[h.reason]}</span>
                  <span className="ml-2 font-medium">
                    {h.client.name}さん：{h.topic}
                  </span>
                  <p className="mt-1 line-clamp-1 text-sm text-stone-600">{h.rationale}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">ワークの回答（まだ返していない）</h2>
            <Link href="/s/works" className="text-sm text-teal-700 underline">
              返す →
            </Link>
          </div>
          {newWorks.length === 0 ? (
            <p className="text-sm text-stone-500">新しい回答はありません。</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {newWorks.map((w) => (
                <li key={w.id} className="line-clamp-1">
                  <span className="font-medium">{w.client.name}さん</span>：{w.body}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">今週の生身の接点</h2>
            <Link href="/s/events" className="text-sm text-teal-700 underline">
              予定を出す →
            </Link>
          </div>
          {weekEvents.length === 0 ? (
            <p className="text-sm text-stone-500">今週の予定はありません。</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {weekEvents.map((e) => (
                <li key={e.id}>
                  {fmtEventDate(e.startsAt)}　{e.title}
                  <span className="ml-1 text-xs text-stone-500">（申込 {e._count.entries}人）</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {drifting.length > 0 && (
        <section className="card space-y-2">
          <h2 className="font-bold">離れそうな人</h2>
          <ul className="text-sm">
            {drifting.map((c) => (
              <li key={c.id} className="py-1">
                <Link href={`/s/clients/${c.id}`} className="underline">
                  {c.name}さん
                </Link>
                <span className={`badge ml-2 ${statusColor["離れそう"]}`}>10日以上やりとりなし</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="text-xl font-bold">{value}</p>
    </div>
  );
}
