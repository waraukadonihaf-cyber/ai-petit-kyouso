import Link from "next/link";
import type { Event } from "@prisma/client";
import { Icon } from "@/components/Icons";
import { untilLabel } from "@/lib/events";
import { fmtEventDate } from "@/lib/platform";

/** 相談の画面の上に出す、予定の1行。知らせること（取りやめ・日時の変更）があれば、次の予定より先に出す */
export function ChatTopRow({ base, next, moved, cancelled }: { base: string; next?: Event; moved?: Event; cancelled?: Event }) {
  const event = cancelled ?? moved ?? next;
  if (!event) return null;
  const news = Boolean(cancelled ?? moved);
  const what = event.kind === "SESSION" ? "セッション" : "予定";
  const label = cancelled ? `${what}が取りやめになりました` : moved ? `${what}の日時が変わりました` : `次の${what}・${untilLabel(event.startsAt, new Date())}`;
  return (
    <Link href={news ? `${base}/events` : `${base}/events/${event.id}`} className={`-mx-5 flex items-center gap-3 border-b border-gray-200 px-5 py-2.5 ${news ? "bg-brand-100" : "bg-white"}`}>
      <Icon name="calendar" />
      <span className="min-w-0 flex-1">
        <span className={`block text-xs ${news ? "font-bold text-brand-800" : "text-gray-600"}`}>{label}</span>
        <span className="block text-[15px] font-medium">{cancelled ? <s>{fmtEventDate(event.startsAt)}</s> : `${fmtEventDate(event.startsAt)}から`}</span>
      </span>
      <Icon name="next" className="h-4.5 w-4.5 shrink-0 text-gray-500" />
    </Link>
  );
}
