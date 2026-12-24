import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { DAY_MS, agoLabel, daysAgo, daysSince, now } from "@/lib/time";
import { clientStatus } from "@/lib/clientStatus";
import { biggestLift, fmtEventDate, jstDay } from "@/lib/platform";
import { waitLabel } from "@/lib/salonStatus";
import { newEntries } from "@/lib/news";
import { Icon } from "@/components/Icons";
import { InitialFace } from "@/components/InitialFace";
import { MoodLine } from "@/components/MoodLine";
import { Row, RowList, RowMark } from "@/components/RowList";

const URGENT_MAX = 3;
const DRIFT_MAX = 3;

export default async function SupporterHome() {
  const me = await requireSalonUser("SUPPORTER");
  const [pending, clients, lastMessages, works, weekEvents, weekMoods, entries] = await Promise.all([
    prisma.holdItem.findMany({
      where: { salonId: me.salonId, status: "PENDING" },
      include: { client: { select: { name: true } } },
      orderBy: [{ reason: "asc" }, { createdAt: "asc" }], // 要注意が先（HoldReason の並び順）
    }),
    prisma.user.findMany({ where: { salonId: me.salonId, role: "CLIENT" } }),
    prisma.message.groupBy({
      by: ["clientId"],
      where: { salonId: me.salonId, sender: "CLIENT" },
      _max: { createdAt: true },
    }),
    prisma.workEntry.findMany({
      where: { salonId: me.salonId, reply: "" },
      select: { client: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.event.findMany({
      where: { salonId: me.salonId, cancelledAt: null, startsAt: { gt: new Date(), lt: daysAgo(-7) } },
      include: { _count: { select: { entries: true } } },
      orderBy: { startsAt: "asc" },
      take: 2,
    }),
    prisma.workEntry.findMany({
      where: { salonId: me.salonId, mood: { not: null }, createdAt: { gte: daysAgo(7) } },
      select: { clientId: true, mood: true, client: { select: { name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    newEntries(me.salonId, me.id),
  ]);

  const lastBy = new Map(lastMessages.map((m) => [m.clientId, m._max.createdAt]));
  const drifting = clients
    .filter((c) => {
      const last = lastBy.get(c.id);
      const p = pending.filter((h) => h.clientId === c.id);
      return clientStatus(c, p, last ? { createdAt: last } : null) === "離れそう";
    })
    .map((c) => ({ id: c.id, name: c.name, days: daysSince(lastBy.get(c.id) ?? c.createdAt) }))
    .sort((a, b) => b.days - a.days);

  const today = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(new Date());

  const waiting = new Set(pending.map((h) => h.clientId)).size;
  const urgent = pending.filter((h) => h.reason === "CAUTION").slice(0, URGENT_MAX);
  const others = pending.filter((h) => !urgent.includes(h));
  const longest = others.length ? now() - Math.min(...others.map((h) => h.createdAt.getTime())) : 0;
  const workNames = [...new Set(works.map((w) => `${w.client.name}さん`))];
  const news = pending.length + works.length + entries.length;
  const nothingToDo = pending.length + works.length + weekEvents.length === 0;

  const people = new Map<string, { id: string; name: string; moods: number[] }>();
  for (const w of weekMoods) {
    const p = people.get(w.clientId) ?? { id: w.clientId, name: w.client.name, moods: [] };
    p.moods.push(w.mood!);
    people.set(w.clientId, p);
  }
  const lifted = biggestLift([...people.values()]);

  return (
    <div className="space-y-5">
      <section className="-mx-4 -mt-4 bg-sky-glow px-5 pb-5 pt-3 text-white md:mx-0 md:mt-0 md:rounded-2xl md:p-8">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-bold">
            {today}　{me.name}さん
          </p>
          <Link
            href="/s/news"
            aria-label={`お知らせ${news > 0 ? ` ${news}件` : ""}`}
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20 hover:bg-white/30"
          >
            <Icon name="bell" />
            {news > 0 && (
              <span className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-red-600 px-1 text-center text-[11px] font-bold leading-5">
                {news > 99 ? "99+" : news}
              </span>
            )}
          </Link>
        </div>
        <h1 className="mt-3 text-[27px] font-bold leading-snug md:text-4xl md:leading-snug">
          {waiting > 0 ? (
            <>
              {waiting}人が、先生の
              <br className="md:hidden" />
              言葉を待っています。
            </>
          ) : (
            <>
              いま、待っている人は
              <br className="md:hidden" />
              いません。
            </>
          )}
        </h1>
        {waiting > 0 ? (
          <Link href={`/s/queue?id=${pending[0].id}`} className="btn mt-4 h-13 w-full bg-white text-base text-brand-700 hover:bg-brand-50 md:w-80">
            ひとりずつ返す
          </Link>
        ) : (
          <p className="mt-3 text-sm">新しい相談が届くと、ここでお知らせします。</p>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr] lg:items-start">
        <section className="min-w-0">
          <h2 className="mb-2 font-bold">今日やること</h2>
          {nothingToDo ? (
            <p className="card text-sm text-gray-600">いまは、やることはありません。</p>
          ) : (
            <RowList>
              {urgent.map((h) => (
                <Row
                  key={h.id}
                  urgent
                  href={`/s/queue?id=${h.id}`}
                  mark={<RowMark icon="bell" urgent />}
                  title={`${h.client.name}さんに、先に返す`}
                  note={
                    <>
                      <span className="font-bold text-red-800">要注意</span>・{agoLabel(h.createdAt)}
                    </>
                  }
                />
              ))}
              {others.length > 0 && (
                <Row
                  href="/s/queue"
                  mark={<RowMark icon="chat" />}
                  title={`相談に返す　${others.length}件`}
                  note={`いちばん長い人で、${longest >= DAY_MS ? `${Math.floor(longest / DAY_MS)}日` : waitLabel(longest)}待っています`}
                />
              )}
              {works.length > 0 && (
                <Row href="/s/works" mark={<RowMark icon="book" />} title={`ワークにひとこと　${works.length}件`} note={workNames.join("、")} />
              )}
              {weekEvents.map((e) => (
                <Row
                  key={e.id}
                  href="/s/events"
                  mark={<RowMark icon="calendar" />}
                  title={e.title}
                  note={`${soonLabel(e.startsAt)}${fmtEventDate(e.startsAt)}・申込${e._count.entries}人`}
                />
              ))}
            </RowList>
          )}
        </section>

        {(drifting.length > 0 || lifted) && (
          <section className="min-w-0">
            <h2 className="mb-2 font-bold">気にかけたい人</h2>
            <RowList>
              {drifting.slice(0, DRIFT_MAX).map((c) => (
                <Row
                  key={c.id}
                  href={`/s/clients/${c.id}`}
                  mark={<InitialFace name={c.name} big />}
                  title={`${c.name}さん`}
                  note={`${c.days}日やりとりなし`}
                  side={
                    <Link href={`/s/clients/${c.id}#voice`} className="btn-soft px-4">
                      <Icon name="mic" className="h-4 w-4" />
                      声を送る
                    </Link>
                  }
                />
              ))}
              {drifting.length > DRIFT_MAX && (
                <Row href={`/s/clients?f=${encodeURIComponent("離れそう")}`} title={`ほか${drifting.length - DRIFT_MAX}人を見る`} />
              )}
              {lifted && (
                <Row
                  href={`/s/clients/${lifted.id}`}
                  mark={<InitialFace name={lifted.name} big />}
                  title={`${lifted.name}さん`}
                  note={`「${lifted.from}」から「${lifted.to}」へ`}
                  end={<MoodLine moods={lifted.moods} className="h-8 w-16" />}
                />
              )}
            </RowList>
          </section>
        )}
      </div>
    </div>
  );
}

/** 予定の日付の前に付ける言葉。3日以上先なら付けない */
function soonLabel(d: Date): string {
  const days = (Date.parse(jstDay(d)) - Date.parse(jstDay(now()))) / DAY_MS;
  return ["今日 ", "あした ", "あさって "][days] ?? "";
}
