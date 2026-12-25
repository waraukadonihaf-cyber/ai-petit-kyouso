import Link from "next/link";
import type { ReactNode } from "react";
import { joinEvent, leaveEvent } from "@/app/c/actions";
import { Icon } from "@/components/Icons";
import { PanelButton } from "@/components/SidePanel";
import { CLIENT_BASE } from "@/lib/clientBase";
import { eventRange, placeUrl, type EventWithEntries } from "@/lib/events";
import { fmtEventDate, seatsLeft } from "@/lib/platform";
import { EventDate, KindBadge } from "./EventParts";

/** 予定を1つ開いたところ。申し込む前は内容と申し込み、申し込んだあとは自分の予約のページになる */
export function EventView({
  event: e,
  joined,
  base,
  supporterName,
  notice,
}: {
  event: EventWithEntries;
  joined: boolean;
  base: string;
  supporterName: string;
  notice?: string;
}) {
  const left = seatsLeft(e.capacity, e.entries.length);
  const url = placeUrl(e.place);
  const session = e.kind === "SESSION";
  return (
    <div>
      <Link href={`${base}/events`} className="inline-flex items-center gap-2 pb-4 text-sm font-medium">
        <Icon name="back" />
        予定の一覧
      </Link>
      <div className="flex flex-wrap items-center gap-2">
        {joined && <span className="badge bg-fill text-on-fill">予約ずみ</span>}
        {!session && <KindBadge kind={e.kind} />}
      </div>
      <h1 className="phrase headline mb-5 mt-3 break-words text-[2rem] leading-tight">{e.title}</h1>
      {notice && (
        <p role="status" className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          {notice}
        </p>
      )}

      {joined && (
        <section className="bg-mesh mb-3 rounded-card p-6">
          <h2 className="text-[13px] font-medium">参加方法</h2>
          <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed [overflow-wrap:anywhere]">
            {!e.place ? `まだ書かれていません。${supporterName}が書くと、ここに出ます。` : e.place.trim() === url ? "時間になったら、下のボタンから入れます。" : e.place}
          </p>
          {url && (
            <a href={url} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4 h-13 w-full text-base">
              ここから入る
            </a>
          )}
        </section>
      )}

      <dl className="card divide-y divide-gray-200 px-6 py-2">
        <Line label="日時">
          <span className="font-medium">{eventRange(e)}</span>
        </Line>
        {!joined && <Line label="空き">{left === null ? "定員なし" : left === 0 ? "満席" : `残り${left}席（定員${e.capacity}人）`}</Line>}
        {e.note && <Line label="当日の内容">{e.note}</Line>}
        {e.bring && <Line label="持ち物・準備">{e.bring}</Line>}
        {!joined && <Line label="参加方法">申し込むと、ここに出ます</Line>}
      </dl>

      {joined ? (
        <>
          <CalendarLink id={e.id} className="mt-4" />
          {session && e.startsAt > new Date() && (
            <p className="mt-4 text-center text-sm text-gray-600">
              都合が悪くなったら、
              <Link href={`${base}/chat`} className="inline-block py-2 underline">
                相談の画面で先生に伝える
              </Link>
            </p>
          )}
          {!session && e.startsAt > new Date() && (
            <div className="mt-4 flex justify-center">
              <PanelButton label="予約を取り消す" title="予約を取り消しますか？" buttonClass="p-2 text-sm text-gray-600 underline">
                <p className="text-[15px] leading-relaxed text-gray-700">
                  {fmtEventDate(e.startsAt)}の「{e.title}」です。空きがあれば、また申し込めます。
                </p>
                <div className="space-y-2">
                  <form method="dialog">
                    <button className="btn-primary h-13 w-full text-base">取り消さない</button>
                  </form>
                  <form action={leaveEvent}>
                    <input type="hidden" name="eventId" value={e.id} />
                    <button className="btn h-12 w-full text-red-700">取り消す</button>
                  </form>
                </div>
              </PanelButton>
            </div>
          )}
        </>
      ) : (
        left !== 0 && (
          <div className="mt-4">
            <PanelButton key={notice} label="申し込みへ進む" title="この内容で申し込みますか？" buttonClass="btn-primary h-13 w-full text-base">
              <div className="flex items-center gap-4 rounded-3xl bg-canvas p-4">
                <EventDate date={e.startsAt} className="bg-white" />
                <div className="min-w-0">
                  <p className="break-words font-medium">{e.title}</p>
                  <p className="mt-1 text-sm">{eventRange(e).slice(-11)}</p>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-gray-700">{supporterName}に、あなたの名前が伝わります。始まる前なら取り消せます。</p>
              <div className="space-y-2">
                <form action={joinEvent}>
                  <input type="hidden" name="eventId" value={e.id} />
                  <button disabled={base !== CLIENT_BASE} className="btn-primary h-13 w-full text-base">
                    申し込む
                  </button>
                </form>
                <form method="dialog">
                  <button className="btn h-12 w-full">やめておく</button>
                </form>
              </div>
            </PanelButton>
          </div>
        )
      )}
    </div>
  );
}

/** 申し込んだ直後の画面 */
export function EventDone({ event: e }: { event: EventWithEntries }) {
  return (
    <div>
      <div aria-hidden className="bg-mesh absolute inset-x-0 top-0 -z-10 h-[26rem] [mask-image:linear-gradient(#000_55%,transparent)]" />
      <span className="mt-8 flex h-14 w-14 items-center justify-center rounded-full bg-fill text-on-fill">
        <Icon name="check" className="h-7 w-7" />
      </span>
      <h1 className="headline mt-6 text-[2.2rem] leading-tight">申し込みました</h1>
      <p className="mt-3 text-[15px]">
        {fmtEventDate(e.startsAt)}に会いましょう。
      </p>
      <section className="card mt-8 space-y-4 p-6">
        <div>
          <h2 className="break-words font-medium">{e.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">参加方法と持ち物は、予約のページで見られます。予約のページは、相談の画面の上からも開けます。</p>
        </div>
        <CalendarLink id={e.id} />
      </section>
      <Link href={`${CLIENT_BASE}/events/${e.id}`} replace className="btn-primary mt-6 h-13 w-full text-base">
        自分の予約を見る
      </Link>
    </div>
  );
}

function CalendarLink({ id, className = "" }: { id: string; className?: string }) {
  return (
    <a href={`/api/event-calendar/${id}`} className={`btn-secondary h-12 w-full ${className}`}>
      <Icon name="calendar" />
      カレンダーに入れる
    </a>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 py-3.5">
      <dt className="w-20 shrink-0 text-[13px] leading-6 text-gray-600">{label}</dt>
      <dd className="min-w-0 flex-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{children}</dd>
    </div>
  );
}
