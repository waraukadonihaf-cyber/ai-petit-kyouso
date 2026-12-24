import Link from "next/link";
import type { HoldReason } from "@prisma/client";
import { reasonColor, reasonLabel } from "@/lib/labels";
import { InitialFace } from "./InitialFace";

/** 返事を待っている相談（「返す」の一覧）。急ぎの理由だけ、色の札を付ける */
export function WaitingCard({
  href,
  name,
  body,
  reason,
  ago,
  selected,
}: {
  href: string;
  name: string;
  body: string;
  reason: HoldReason;
  ago: string;
  selected?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={selected ? "true" : undefined}
      className={`flex items-center gap-3 rounded-xl border bg-white p-4 shadow-xs ${selected ? "border-gray-200 lg:border-brand-600 lg:ring-1 lg:ring-brand-600" : "border-gray-200 hover:bg-gray-50"}`}
    >
      <InitialFace name={name} big />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-xs font-bold">
          <span className="truncate">{name}さん</span>
          {(reason === "CAUTION" || reason === "DIRECT") && (
            <span className={`badge py-0 text-[11px] leading-5 ${reasonColor[reason]}`}>{reasonLabel[reason]}</span>
          )}
          <span className="ml-auto shrink-0 font-normal text-gray-600">{ago}</span>
        </span>
        <span className="mt-1 line-clamp-2 text-[15px] font-bold leading-relaxed">{body}</span>
      </span>
    </Link>
  );
}
