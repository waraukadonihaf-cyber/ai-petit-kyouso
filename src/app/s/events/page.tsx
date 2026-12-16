import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { EVENT_KINDS, fmtEventDate, seatsLeft } from "@/lib/platform";
import { daysAgo } from "@/lib/time";
import { cancelEvent, createEvent } from "./actions";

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">セッション・イベント</h1>
        <p className="text-sm text-stone-600">座談会や個別セッションの枠を出すと、相談者が「会える」画面から申し込めます。</p>
      </div>

      <section className="card space-y-3">
        <h2 className="font-bold">予定を出す</h2>
        {sp.error === "date" && <p className="text-sm text-red-700">日時を、これから先の日時で入れてください。</p>}
        {sp.saved === "1" && <p className="text-sm text-teal-800">予定を出しました。</p>}
        <form action={createEvent} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">種類</label>
            <select name="kind" className="input" defaultValue="ROUNDTABLE">
              {Object.entries(EVENT_KINDS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">タイトル</label>
            <input name="title" className="input" placeholder="例：オンライン座談会" />
          </div>
          <div>
            <label className="label">日時（日本時間）</label>
            <input type="datetime-local" name="startsAt" required className="input" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label">時間（分）</label>
              <input type="number" name="durationMin" defaultValue={60} min={10} max={600} className="input" />
            </div>
            <div>
              <label className="label">定員（0は上限なし）</label>
              <input type="number" name="capacity" defaultValue={0} min={0} max={1000} className="input" />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="label">参加方法（申し込んだ人だけに見えます。ZoomのURLや場所など）</label>
            <input name="place" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">ひとこと（だれでも見えます）</label>
            <textarea name="note" rows={2} className="input" />
          </div>
          <p className="text-xs text-stone-500 sm:col-span-2">個別セッションは定員を1にすると、1人が申し込んだ時点で埋まります。</p>
          <div className="sm:col-span-2">
            <button className="btn-primary">出す</button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="font-bold">これからの予定</h2>
        {upcoming.length === 0 ? (
          <p className="card text-sm text-stone-500">まだ予定はありません。</p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((e) => {
              const left = seatsLeft(e.capacity, e.entries.length);
              return (
                <li key={e.id} className="card space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="badge bg-stone-100 text-stone-700">{EVENT_KINDS[e.kind] ?? e.kind}</span>
                      <p className="mt-1 font-bold">
                        {fmtEventDate(e.startsAt)}　{e.title}
                      </p>
                      <p className="text-xs text-stone-500">
                        {e.durationMin}分・申込 {e.entries.length}人{left !== null && `（残り${left}席）`}
                      </p>
                    </div>
                    <form action={cancelEvent}>
                      <input type="hidden" name="id" value={e.id} />
                      <button className="btn-danger">取りやめる</button>
                    </form>
                  </div>
                  {e.entries.length > 0 && (
                    <p className="text-sm">申し込んだ人：{e.entries.map((x) => `${x.client.name}さん`).join("、")}</p>
                  )}
                  {e.place && <p className="break-all text-xs text-stone-500">参加方法：{e.place}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-bold text-stone-600">終わった予定（30日以内）</h2>
          <ul className="space-y-1 text-sm text-stone-600">
            {past.map((e) => (
              <li key={e.id}>
                {fmtEventDate(e.startsAt)}　{e.title}（参加 {e.entries.length}人）
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
