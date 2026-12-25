import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { Icon } from "@/components/Icons";
import { lastSessionPlace } from "@/lib/eventData";
import { eventTime } from "@/lib/events";
import { EVENT_KINDS, fmtEventDate, seatsLeft } from "@/lib/platform";
import { daysAgo } from "@/lib/time";
import { MemoTag, SharedTag } from "./Tags";
import { MarkSeen } from "./MarkSeen";
import { NewEvent } from "./NewEvent";
import { SessionForm } from "./SessionForm";
import { cancelEvent } from "./actions";

export default async function SupporterEvents({ searchParams }: PageProps<"/s/events">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const events = await prisma.event.findMany({
    where: { salonId: me.salonId, cancelledAt: null, startsAt: { gt: daysAgo(30) } },
    include: { entries: { include: { client: true }, orderBy: { createdAt: "asc" } } },
    orderBy: { startsAt: "asc" },
  });
  const upcoming = events.filter((e) => e.startsAt > new Date());
  const past = events.filter((e) => e.startsAt <= new Date()).reverse();


  if (sp.new === "1") {
    const [clients, place] = await Promise.all([
      prisma.user.findMany({ where: { salonId: me.salonId, role: "CLIENT" }, select: { id: true, name: true, createdAt: true, messages: { select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 1 } } }),
      lastSessionPlace(me.salonId),
    ]);
    // 最近やりとりした人を上に
    const last = (c: (typeof clients)[number]) => (c.messages[0]?.createdAt ?? c.createdAt).getTime();
    const people = clients.sort((a, b) => last(b) - last(a)).map(({ id, name }) => ({ id, name }));
    return (
      <div className="max-w-xl space-y-4">
        <h1>
          <Link href="/s/events" className="inline-flex items-center gap-2 text-xl font-bold">
            <Icon name="back" />
            個別セッション
          </Link>
        </h1>
        {people.length === 0 ? <p className="card text-sm text-gray-600">まだ相談者がいません。</p> : <SessionForm people={people} place={place} />}
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-5">
      <MarkSeen />
      <h1 className="text-2xl font-bold">予定</h1>
      <Link href="/s/events?new=1" className="btn-primary h-13 w-full text-base">
        ＋ 個別セッションを入れる
      </Link>
      {sp.saved === "1" && <p className="rounded-lg bg-brand-50 p-3 text-sm font-bold text-brand-800">予定を入れました。</p>}
      {sp.saved === "notes" && <p className="rounded-lg bg-brand-50 p-3 text-sm font-bold text-brand-800">保存しました。</p>}

      {sp.new === "all" && <NewEvent />}

      <section>
        <h2 className="mb-2 font-bold">これから</h2>
        {upcoming.length === 0 ? (
          <p className="card text-sm text-gray-600">まだ予定はありません。</p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((e) => {
              if (e.kind === "SESSION") {
                return (
                  <li key={e.id}>
                    <Link href={`/s/events/${e.id}`} className="card flex items-center gap-4">
                      <DateBox date={e.startsAt} />
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-lg font-bold">{withWhom(e.entries)}</span>
                        <span className="mt-0.5 block text-sm">
                          {eventTime(e.startsAt)}から{e.durationMin}分
                        </span>
                        {!e.place && <span className="mt-0.5 block text-sm text-amber-800">URLがまだ入っていません</span>}
                      </span>
                      <Icon name="next" className="h-5 w-5 text-gray-500" />
                    </Link>
                  </li>
                );
              }
              const left = seatsLeft(e.capacity, e.entries.length);
              return (
                <li key={e.id} className="card space-y-3">
                  <div className="flex gap-4">
                    <DateBox date={e.startsAt} />
                    <div className="min-w-0">
                      <p className="break-words font-bold">{e.title}</p>
                      <p className="mt-1 text-sm">
                        {fmtEventDate(e.startsAt).slice(-5)}から{e.durationMin}分・{EVENT_KINDS[e.kind] ?? e.kind}
                      </p>
                      <p className="text-sm text-gray-600">
                        申込{e.entries.length}人{left !== null && `・残り${left}席`}
                      </p>
                    </div>
                  </div>
                  {e.entries.length > 0 && (
                    <p className="border-t border-gray-100 pt-3 text-sm">申し込んだ人：{e.entries.map((x) => `${x.client.name}さん`).join("、")}</p>
                  )}
                  {e.place && <p className="break-all text-xs text-gray-600">参加方法：{e.place}</p>}
                  {(e.note || e.bring) && (
                    <div className="space-y-1.5 border-t border-gray-100 pt-3 text-sm leading-relaxed">
                      <p className="flex items-center justify-between gap-2 font-bold">
                        当日の内容
                        <SharedTag />
                      </p>
                      {e.note && <p className="whitespace-pre-wrap break-words">{e.note}</p>}
                      {e.bring && (
                        <p className="break-words">
                          <span className="mr-2 font-bold">持ち物</span>
                          {e.bring}
                        </p>
                      )}
                    </div>
                  )}
                  {e.memo && <MemoBox memo={e.memo} />}
                  <Link href={`/s/events/${e.id}`} className="btn-soft w-full">
                    予定を直す
                  </Link>
                  {/* スマホで間違えて押しても消えないように、もう一度押してもらう */}
                  <details className="text-right text-sm">
                    <summary className="inline-block cursor-pointer list-none p-1 text-red-700 underline">取りやめる</summary>
                    <form action={cancelEvent} className="pt-2">
                      <input type="hidden" name="id" value={e.id} />
                      <button className="btn-danger">この予定を取りやめる</button>
                    </form>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section>
          <h2 className="mb-2 font-bold">終わった予定（30日以内）</h2>
          <ul className="space-y-3">
            {past.map((e) => (
              <li key={e.id} className="card space-y-2">
                <p className="break-words font-bold">{e.kind === "SESSION" ? withWhom(e.entries) : e.title}</p>
                <p className="text-xs text-gray-600">
                  {fmtEventDate(e.startsAt)}
                  {e.kind !== "SESSION" && `・参加${e.entries.length}人`}
                </p>
                {e.memo && <MemoBox memo={e.memo} />}
                <Link href={`/s/events/${e.id}`} className="inline-block py-1 text-sm font-bold text-brand-700">
                  {e.memo ? "ふりかえりを直す" : "＋ ふりかえりを書く"}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** 個別セッションの相手。前の作りで枠だけ出したものは、相手がいないことがある */
function withWhom(entries: { client: { name: string } }[]): string {
  return entries.map((x) => `${x.client.name}さん`).join("、") || "相手が決まっていません";
}

function MemoBox({ memo }: { memo: string }) {
  return (
    <div className="space-y-1.5 rounded-lg bg-gray-100 p-3 text-sm leading-relaxed">
      <p className="flex items-center justify-between gap-2 font-bold">
        自分用
        <MemoTag />
      </p>
      <p className="whitespace-pre-wrap break-words">{memo}</p>
    </div>
  );
}

function DateBox({ date }: { date: Date }) {
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", ...o }).format(date);
  return (
    <div className="h-fit w-14 shrink-0 rounded-lg bg-brand-50 py-2 text-center text-xs text-brand-700">
      <p className="font-bold">{part({ month: "long" })}</p>
      <p className="text-2xl font-bold leading-tight">{part({ day: "numeric" }).replace("日", "")}</p>
      <p>{part({ weekday: "short" })}</p>
    </div>
  );
}
