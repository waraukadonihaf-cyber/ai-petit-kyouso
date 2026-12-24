import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icons";

/** 横長の行をまとめる枠（先生の画面のホーム・お知らせ・相談者など） */
export function RowList({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">{children}</ul>;
}

/** 1行。href があれば、行のどこを押しても開く。side は行とは別に押せるもの（ボタンなど） */
export function Row({
  href,
  mark,
  title,
  note,
  end,
  side,
  urgent = false,
  selected = false,
}: {
  href?: string;
  mark?: ReactNode;
  title: ReactNode;
  note?: ReactNode;
  end?: ReactNode;
  side?: ReactNode;
  urgent?: boolean;
  selected?: boolean;
}) {
  const inner = (
    <>
      {mark}
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[15px] font-bold leading-snug">{title}</span>
        {note && <span className="mt-0.5 block truncate text-xs leading-relaxed text-gray-600">{note}</span>}
      </span>
      {end ?? (href && !side && <Icon name="next" className="h-4 w-4 text-gray-400" />)}
    </>
  );
  const box = "flex min-h-16 min-w-0 flex-1 items-center gap-3 px-3.5 py-2.5";
  return (
    <li className={`flex items-center ${urgent ? "bg-red-50" : selected ? "bg-brand-50" : ""}`}>
      {href ? (
        <Link href={href} aria-current={selected ? "true" : undefined} className={`${box} ${urgent ? "hover:bg-red-100/60" : "hover:bg-gray-50"}`}>
          {inner}
        </Link>
      ) : (
        <div className={box}>{inner}</div>
      )}
      {side && <div className="pr-3.5">{side}</div>}
    </li>
  );
}

/** 行の左に出す、丸いマーク */
export function RowMark({ icon, urgent = false }: { icon: IconName; urgent?: boolean }) {
  return (
    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${urgent ? "bg-red-100 text-red-700" : "bg-brand-100 text-brand-700"}`}>
      <Icon name={icon} />
    </span>
  );
}
