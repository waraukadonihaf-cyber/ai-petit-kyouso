import Link from "next/link";
import type { HoldReason } from "@prisma/client";
import { reasonColor, reasonLabel } from "@/lib/labels";
import { Icon } from "./Icons";

/** 返事を待っている相談（先生のホームと「返す」の一覧） */
export function WaitingCard({
  href,
  name,
  body,
  reason,
  selected,
}: {
  href: string;
  name: string;
  body: string;
  reason: HoldReason;
  selected?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={selected ? "true" : undefined}
      className={`flex items-center gap-3 rounded-xl border bg-white p-4 shadow-xs ${selected ? "border-brand-600 ring-1 ring-brand-600" : "border-gray-200 hover:bg-gray-50"}`}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">{name.slice(0, 1)}</span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 text-xs font-bold">
          {name}さん
          <span className={`badge py-0 text-[11px] leading-5 ${reasonColor[reason]}`}>{reasonLabel[reason]}</span>
        </span>
        <span className="mt-1 line-clamp-2 text-[15px] font-bold leading-relaxed">{body}</span>
      </span>
      <Icon name="next" className="h-4 w-4 text-gray-400" />
    </Link>
  );
}
