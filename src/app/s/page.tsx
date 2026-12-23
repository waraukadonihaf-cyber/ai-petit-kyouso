import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { daysAgo } from "@/lib/time";
import { clientStatus, statusColor } from "@/lib/clientStatus";
import { biggestLift, fmtEventDate } from "@/lib/platform";
import { MoodLine } from "@/components/MoodLine";
import { WaitingCard } from "@/components/WaitingCard";

export default async function SupporterHome() {
  const me = await requireSalonUser("SUPPORTER");
  const since = daysAgo(1);
  const [pending, handledYesterday, clients, lastMessages, newWorks, weekEvents, weekMoods] = await Promise.all([
    prisma.holdItem.findMany({
      where: { salonId: me.salonId, status: "PENDING" },
      include: { client: true, message: { select: { body: true } } },
      orderBy: [{ reason: "asc" }, { createdAt: "asc" }], // 要注意が先（HoldReason の並び順）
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
    prisma.workEntry.findMany({
      where: { salonId: me.salonId, mood: { not: null }, createdAt: { gte: daysAgo(7) } },
      select: { clientId: true, mood: true, client: { select: { name: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const lastBy = new Map(lastMessages.map((m) => [m.clientId, m._max.createdAt]));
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

  const waiting = new Set(pending.map((h) => h.clientId)).size;
  const people = new Map<string, { id: string; name: string; moods: number[] }>();
  for (const w of weekMoods) {
    const p = people.get(w.clientId) ?? { id: w.clientId, name: w.client.name, moods: [] };
    p.moods.push(w.mood!);
    people.set(w.clientId, p);
  }
  const lifted = biggestLift([...people.values()]);

  return (
    <div className="space-y-6">
      <section className="-mx-4 bg-sky-glow px-5 py-7 text-center text-white md:mx-0 md:rounded-2xl md:px-8 md:py-10">
        <p className="text-left text-xs font-bold md:text-center">
          {today}　{me.name}さん
        </p>
        <h1 className="phrase mt-7 text-3xl font-bold leading-snug md:mt-4 md:text-4xl md:leading-snug">
          {waiting > 0 ? (
            <>
              {waiting}人が、先生の
              <br />
              言葉を待っています。
            </>
          ) : (
            <>
              いま、待っている人は
              <br />
              いません。
            </>
          )}
        </h1>
        {waiting > 0 ? (
          <>
            <Link href={`/s/queue?id=${pending[0].id}`} className="btn mx-auto mt-6 h-14 w-full max-w-md bg-white text-base text-brand-700 hover:bg-brand-50">
              ひとりずつ返す
            </Link>
            <p className="mt-3 text-xs font-medium">返事の下書きは、分身が用意しています</p>
          </>
        ) : (
          <p className="mt-3 text-sm">新しい相談が届くと、ここでお知らせします。</p>
        )}
      </section>

      {pending.length > 0 && (
        <section className="space-y-2.5">
          {pending.slice(0, 5).map((h) => (
            <WaitingCard key={h.id} href={`/s/queue?id=${h.id}`} name={h.client.name} body={h.message.body} reason={h.reason} />
          ))}
          {pending.length > 5 && (
            <Link href="/s/queue" className="block text-center text-sm font-bold text-brand-700 underline">
              ほか{pending.length - 5}件を見る
            </Link>
          )}
        </section>
      )}

      {lifted && (
        <section>
          <h2 className="mb-3 text-lg font-bold">この1週間の変化</h2>
          <Link href={`/s/clients/${lifted.id}`} className="flex items-center gap-4 rounded-xl border border-brand-100 bg-brand-50 p-5">
            <span className="flex-1">
              <span className="block text-xs font-bold">{lifted.name}さん</span>
              <span className="phrase mt-1 block text-lg font-bold leading-snug">
                「{lifted.from}」から「{lifted.to}」へ
              </span>
            </span>
            <MoodLine moods={lifted.moods} />
          </Link>
        </section>
      )}

      <div className="grid grid-cols-3 gap-3">
        <Stat label="相談者" value={`${clients.length}名`} />
        <Stat label="24時間の相談" value={`${handledYesterday}件`} />
        <Stat label="離れそうな人" value={`${drifting.length}名`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">ワークの回答（まだ返していない）</h2>
            <Link href="/s/works" className="text-sm text-brand-700 underline">
              返す →
            </Link>
          </div>
          {newWorks.length === 0 ? (
            <p className="text-sm text-gray-500">新しい回答はありません。</p>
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
            <Link href="/s/events" className="text-sm text-brand-700 underline">
              予定を出す →
            </Link>
          </div>
          {weekEvents.length === 0 ? (
            <p className="text-sm text-gray-500">今週の予定はありません。</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {weekEvents.map((e) => (
                <li key={e.id}>
                  {fmtEventDate(e.startsAt)}　{e.title}
                  <span className="ml-1 text-xs text-gray-500">（申込 {e._count.entries}人）</span>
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
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-xl font-bold">{value}</p>
    </div>
  );
}
