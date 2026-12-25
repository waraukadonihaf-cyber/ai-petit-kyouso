import type { Event } from "@prisma/client";
import type { ClientEvents, MovedEvent } from "@/lib/events";
import { CancelledNotice, MovedNotice, EventRow, NextMeeting } from "./EventParts";

/** 相談者の「セッション」。自分の予約を上に、ほかの予定をその下に出す */
export function EventsView({
  base,
  salon,
  events,
  cancelled = [],
  moved = [],
  notice,
}: {
  base: string;
  salon: { supporterName: string };
  events: ClientEvents;
  cancelled?: Event[];
  moved?: MovedEvent[];
  notice?: string;
}) {
  const { mine, others } = events;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="headline text-3xl leading-tight">
          <span className="block">{salon.supporterName}の</span>個別セッション
        </h1>
      </div>
      {notice && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          {notice}
        </p>
      )}
      {moved.map((m) => (
        <MovedNotice key={m.event.id} event={m.event} from={m.from} base={base} />
      ))}
      {cancelled.map((e) => (
        <CancelledNotice key={e.id} event={e} supporterName={salon.supporterName} />
      ))}
      {mine.map((e) => (
        <NextMeeting key={e.id} event={e} base={base} label={e.kind === "SESSION" ? `${salon.supporterName}と1対1` : "あなたの予約"} />
      ))}
      {mine.length > 0 && others.length > 0 && <h2 className="headline pt-3 text-xl">ほかの予定</h2>}
      {others.length > 0 && (
        <ul className="space-y-3">
          {others.map((e) => (
            <EventRow key={e.id} event={e} base={base} />
          ))}
        </ul>
      )}
      {mine.length + others.length === 0 && (
        <p className="card p-5 text-[15px] leading-relaxed text-gray-600">いまは予定がありません。日時が決まると、ここに出ます。</p>
      )}
    </div>
  );
}
