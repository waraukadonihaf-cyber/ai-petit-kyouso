import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { EVENT_KINDS, fmtEventDate, seatsLeft } from "@/lib/platform";
import { daysAgo } from "@/lib/time";
import { MemoTag, SharedTag } from "./Tags";
import { MarkSeen } from "./MarkSeen";
import { NewEvent } from "./NewEvent";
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

  const adding = sp.new === "1";

  return (
    <div className="max-w-3xl space-y-5">
      <MarkSeen />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">予定</h1>
        {!adding && (
          <Link href="/s/events?new=1" className="btn-primary px-4">
            ＋ 予定を出す
          </Link>
        )}
      </div>
      {sp.saved === "1" && <p className="rounded-lg bg-brand-50 p-3 text-sm font-bold text-brand-800">予定を出しました。</p>}
      {sp.saved === "notes" && <p className="rounded-lg bg-brand-50 p-3 text-sm font-bold text-brand-800">保存しました。</p>}

      {adding && <NewEvent />}

      <section>
        <h2 className="mb-2 font-bold">これから</h2>
        {upcoming.length === 0 ? (
          <p className="card text-sm text-gray-600">まだ予定はありません。</p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((e) => {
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
                    {e.note || e.bring || e.memo ? "内容を直す" : "内容を書く"}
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
                <p className="break-words font-bold">{e.title}</p>
                <p className="text-xs text-gray-600">
                  {fmtEventDate(e.startsAt)}・参加{e.entries.length}人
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
