import Link from "next/link";
import { SalonFace } from "@/components/SalonFace";
import { fmtTime, jstDay } from "@/lib/platform";
import { dayLabel, type WordMessage } from "@/lib/talkText";
import { VOICE_ONLY_TEXT } from "@/lib/voice";

/** 先生から届いた、まだ読んでいない返事。LINEのお知らせのように、顔と名前と書き出しを見せる。押すと相談の画面へ */
export function ReplyCard({
  href,
  salon,
  unread,
}: {
  href: string;
  salon: { id: string; supporterName: string; photo: { updatedAt: Date } | null };
  /** 1通以上 */
  unread: WordMessage[];
}) {
  const newest = unread.reduce((a, b) => (b.createdAt > a.createdAt ? b : a));
  const day = jstDay(newest.createdAt);
  const today = jstDay(new Date());
  return (
    <Link href={href} className="card flex items-start gap-3.5 p-5">
      <SalonFace salon={salon} className="h-14 w-14 rounded-full" textClass="text-xl" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate font-bold">{salon.supporterName}</span>
          <span className="shrink-0 text-xs text-gray-500">{day === today ? fmtTime(newest.createdAt) : dayLabel(day, today)}</span>
        </span>
        <span className="mt-1 flex items-end gap-3">
          <span className="line-clamp-3 min-w-0 flex-1 break-words text-[15px] leading-relaxed">
            {newest.body === VOICE_ONLY_TEXT ? "声のメッセージが届いています" : newest.body}
          </span>
          <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">
            {unread.length}
            <span className="sr-only">通</span>
          </span>
        </span>
      </span>
    </Link>
  );
}
