import Link from "next/link";
import type { HoldReason } from "@prisma/client";
import { TONE, toneOf, waitWords } from "@/lib/clientBoard";
import { ToneFace } from "./ToneFace";

/** 返事を待っている相談（「返す」の一覧）。selected は、PCで右に開いている相談 */
export function WaitingCard({
  href,
  name,
  body,
  reason,
  since,
  count = 1,
  selected,
}: {
  href: string;
  name: string;
  body: string;
  reason: HoldReason;
  since: Date;
  /** この人から続けて届いている数 */
  count?: number;
  selected?: boolean;
}) {
  const tone = toneOf(reason);
  return (
    <Link
      href={href}
      aria-current={selected ? "true" : undefined}
      className={`flex gap-3.5 rounded-xl border bg-white p-3.5 shadow-xs hover:bg-gray-50 ${tone === "caution" ? "border-red-200" : "border-gray-200"} ${selected ? "lg:border-brand-600 lg:ring-1 lg:ring-brand-600" : ""}`}
    >
      <ToneFace name={name} tone={tone} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-2">
          <span className="font-bold">
            {name}さん
            {count > 1 && <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs text-brand-700">{count}通</span>}
          </span>
          <span className={`text-xs font-bold ${TONE[tone].text}`}>{waitWords(reason, since)}</span>
        </span>
        <span className="mt-1 line-clamp-2 break-words text-[15px] leading-relaxed">{body}</span>
      </span>
    </Link>
  );
}
