import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { EVENT_KINDS, fmtEventDate, seatsLeft } from "@/lib/platform";
import { joinEvent, leaveEvent } from "../../actions";

const NOTICE: Record<string, string> = {
  ok: "申し込みました。",
  full: "満席のため申し込めませんでした。",
  gone: "この予定は終了したか、取りやめになりました。",
  left: "申し込みを取り消しました。",
};

export default async function EventsPage({ searchParams }: PageProps<"/c/events">) {
  const me = await requireSalonUser("CLIENT");
  const sp = await searchParams;
  const [salon, events] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.event.findMany({
      where: { salonId: me.salonId, cancelledAt: null, startsAt: { gt: new Date() } },
      include: { entries: { select: { clientId: true } } },
      orderBy: { startsAt: "asc" },
    }),
  ]);
  const notice = typeof sp.event === "string" ? NOTICE[sp.event] : undefined;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="headline text-3xl">{salon.supporterName}に会える</h1>
        <p className="mt-1 text-sm text-gray-600">座談会や個別セッションに申し込めます。</p>
      </div>
      {notice && <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">{notice}</p>}
      {events.length === 0 ? (
        <p className="card text-sm text-gray-500">いまは予定がありません。{salon.supporterName}が予定を出すと、ここに並びます。</p>
      ) : (
        <ul className="space-y-3">
          {events.map((e) => {
            const joined = e.entries.some((x) => x.clientId === me.id);
            const left = seatsLeft(e.capacity, e.entries.length);
            return (
              <li key={e.id} className="card space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className={`badge ${e.kind === "SESSION" ? "bg-violet-100 text-violet-800" : "bg-amber-100 text-amber-800"}`}>
                      {EVENT_KINDS[e.kind] ?? e.kind}
                    </span>
                    <p className="mt-1 font-bold">{e.title}</p>
                    <p className="mt-1 text-sm text-gray-600">
                      {fmtEventDate(e.startsAt)}〜（{e.durationMin}分）
                    </p>
                  </div>
                  <p className="shrink-0 text-xs text-gray-500">{left === null ? "定員なし" : `残り${left}席`}</p>
                </div>
                {e.note && (
                  <div className="text-sm leading-relaxed">
                    <p className="font-bold">当日の内容</p>
                    <p className="whitespace-pre-wrap break-words">{e.note}</p>
                  </div>
                )}
                {e.bring && (
                  <div className="text-sm leading-relaxed">
                    <p className="font-bold">持ち物・準備</p>
                    <p className="whitespace-pre-wrap break-words">{e.bring}</p>
                  </div>
                )}
                {joined ? (
                  <div className="space-y-2">
                    <p className="rounded-lg bg-brand-50 p-2 text-sm text-brand-900">
                      申込済みです。
                      {e.place && (
                        <>
                          <br />
                          参加方法：<span className="break-all">{e.place}</span>
                        </>
                      )}
                    </p>
                    <form action={leaveEvent}>
                      <input type="hidden" name="eventId" value={e.id} />
                      <button className="text-xs text-gray-500 underline">申し込みを取り消す</button>
                    </form>
                  </div>
                ) : left === 0 ? (
                  <p className="text-sm text-gray-500">満席です</p>
                ) : (
                  <form action={joinEvent}>
                    <input type="hidden" name="eventId" value={e.id} />
                    <button className="btn-primary w-full">参加する</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
