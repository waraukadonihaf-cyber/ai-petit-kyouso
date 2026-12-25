import Link from "next/link";
import type { Event } from "@prisma/client";
import { ackCancelled, ackMoved } from "@/app/c/actions";
import { Icon } from "@/components/Icons";
import { eventTime, placeUrl, untilLabel, type EventWithEntries } from "@/lib/events";
import { EVENT_KINDS, fmtEventDate, seatsLeft } from "@/lib/platform";

export function KindBadge({ kind }: { kind: string }) {
  return <span className={`badge ${kind === "SESSION" ? "bg-violet-100 text-violet-800" : "bg-amber-100 text-amber-800"}`}>{EVENT_KINDS[kind] ?? kind}</span>;
}

export function EventDate({ date, className = "bg-canvas" }: { date: Date; className?: string }) {
  const { month, day, weekday } = dateParts(date);
  return (
    <span className={`flex h-[4.75rem] w-16 shrink-0 flex-col items-center justify-center rounded-2xl ${className}`}>
      <span className="text-[11px]">{month}</span>
      <span className="headline text-[1.7rem] leading-none">{day}</span>
      <span className="mt-1 text-[11px]">{weekday}</span>
    </span>
  );
}

export function dateParts(date: Date) {
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", ...o }).format(date);
  return { month: part({ month: "long" }), day: part({ day: "numeric" }).replace("日", ""), weekday: part({ weekday: "short" }) };
}

/** まだ申し込んでいない予定の1行。押すと、くわしく見られる */
export function EventRow({ event: e, base }: { event: EventWithEntries; base: string }) {
  const left = seatsLeft(e.capacity, e.entries.length);
  return (
    <li>
      <Link href={`${base}/events/${e.id}`} className="card flex items-center gap-4 p-5">
        <EventDate date={e.startsAt} />
        <span className="min-w-0 flex-1">
          <KindBadge kind={e.kind} />
          <span className="mt-1.5 block break-words font-medium">{e.title}</span>
          <span className="mt-0.5 block text-[13px] text-gray-600">
            {eventTime(e.startsAt)}〜（{e.durationMin}分）
          </span>
          <span className="mt-0.5 block text-[13px] text-gray-600">{left === null ? "定員なし" : left === 0 ? "満席" : `残り${left}席`}</span>
        </span>
        <Icon name="next" />
      </Link>
    </li>
  );
}

/** 自分の予約。当日は、ここから参加できる */
export function NextMeeting({ event: e, base, label }: { event: Event; base: string; label: string }) {
  const until = untilLabel(e.startsAt, new Date());
  const url = until === "今日" || until === "いま開催中" ? placeUrl(e.place) : null;
  return (
    <section className="bg-mesh rounded-card p-6">
      <Link href={`${base}/events/${e.id}`} className="block">
        <span className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-medium">{label}</span>
          <span className="shrink-0 rounded-full bg-fill px-3 py-1 text-xs font-medium text-on-fill">{until}</span>
        </span>
        <span className="mt-4 flex items-center gap-4">
          <EventDate date={e.startsAt} className="bg-white/80" />
          <span className="min-w-0 flex-1">
            <span className="headline block text-[1.6rem] leading-tight">{eventTime(e.startsAt)}から</span>
            <span className="mt-1 block break-words text-sm">{e.kind === "SESSION" ? `${e.durationMin}分` : `${e.title}（${e.durationMin}分）`}</span>
          </span>
        </span>
        <span className="mt-5 flex items-center justify-between border-t border-black/15 pt-4 text-sm font-medium">
          {url ? "くわしく見る" : "参加方法と持ち物を見る"}
          <Icon name="next" />
        </span>
      </Link>
      {url && (
        <a href={url} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4 h-13 w-full text-base">
          ここから入る
        </a>
      )}
    </section>
  );
}

/** 申し込んだ予定を、先生が取りやめたことの知らせ */
export function CancelledNotice({ event: e, supporterName }: { event: Event; supporterName: string }) {
  return (
    <section className="card space-y-3 p-6">
      <span className="badge bg-red-50 text-red-700">取りやめになりました</span>
      <p className="break-words text-lg font-medium">{e.title}</p>
      <p className="text-sm text-gray-600">{fmtEventDate(e.startsAt)}の予定でした</p>
      <p className="border-t border-gray-200 pt-3 text-sm leading-relaxed">{supporterName}が、この予定を取りやめました。</p>
      <form action={ackCancelled}>
        <input type="hidden" name="eventId" value={e.id} />
        <button className="btn-secondary h-11 w-full">わかりました</button>
      </form>
    </section>
  );
}

/** 申し込んだ予定の日時を、先生が変えたことの知らせ */
export function MovedNotice({ event: e, from, base }: { event: Event; from: Date; base: string }) {
  return (
    <section className="card space-y-3 p-6">
      <p className="text-[13px] font-medium text-brand-700">日時が変わりました</p>
      <p className="break-words font-medium">{e.title}</p>
      <p>
        <s className="block text-[15px] text-gray-600">{fmtEventDate(from)}</s>
        <span className="block text-lg font-medium">{fmtEventDate(e.startsAt)}</span>
      </p>
      <form action={ackMoved} className="grid grid-cols-2 gap-2">
        <input type="hidden" name="eventId" value={e.id} />
        <input type="hidden" name="startsAt" value={e.startsAt.getTime()} />
        <button className="btn-primary h-12 px-2">わかりました</button>
        <Link href={`${base}/events/${e.id}`} className="btn-secondary h-12 px-2">
          予定を見る
        </Link>
      </form>
    </section>
  );
}
